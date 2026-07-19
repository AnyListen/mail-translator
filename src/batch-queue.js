/**
 * @file batch-queue.js
 * @description 自定义批量翻译队列：并发控制 + LRU 缓存 + 贪心分批。
 *              不依赖 p-queue，使用原生 Promise + 简单的运行计数实现并发限制。
 */

import { LRUCache } from './lru-cache.js';

/**
 * 翻译批量请求队列管理器
 */
export class TranslationBatchQueue {
  /**
   * @param {Object} [options]
   * @param {number} [options.concurrency=3] 最大并发数
   * @param {number} [options.batchSize=10] 每批最大文本数量
   * @param {number} [options.batchLength=10000] 每批最大字符长度
   * @param {number} [options.cacheMax=1000] 缓存最大条目数
   * @param {number} [options.cacheTTL=3600000] 缓存过期时间（毫秒），默认 1 小时
   */
  constructor(options = {}) {
    const {
      concurrency = 3,
      batchSize = 10,
      batchLength = 10000,
      cacheMax = 1000,
      cacheTTL = 3600000
    } = options;

    this.concurrency = concurrency;
    this.batchSize = batchSize;
    this.batchLength = batchLength;

    /** @type {Array<() => Promise<void>>} */
    this._pending = [];
    this._running = 0;

    this.cache = new LRUCache({ max: cacheMax, ttl: cacheTTL });

    this.stats = {
      totalRequests: 0,
      cacheHits: 0,
      cacheMisses: 0
    };
  }

  /**
   * 更新批量配置（运行时动态调整）
   * @param {Object} options
   * @param {number} [options.batchSize] 每批最大文本数量
   * @param {number} [options.batchLength] 每批最大字符长度
   * @param {number} [options.concurrency] 最大并发数
   */
  setBatchOptions(options = {}) {
    if (options.batchSize !== undefined) this.batchSize = options.batchSize;
    if (options.batchLength !== undefined) this.batchLength = options.batchLength;
    if (options.concurrency !== undefined) this.concurrency = options.concurrency;
  }

  /**
   * 获取当前批量配置
   * @returns {{batchSize: number, batchLength: number, concurrency: number}}
   */
  getBatchOptions() {
    return {
      batchSize: this.batchSize,
      batchLength: this.batchLength,
      concurrency: this.concurrency
    };
  }

  /**
   * 将翻译任务加入队列
   * @param {string[]} texts - 待翻译的文本数组
   * @param {(texts: string[], options: Object) => Promise<string[]>} transApi - 翻译 API 函数
   * @param {Object} options - 翻译选项
   * @param {Object} [batchOptions] - 本次调用的批量配置覆盖
   * @param {number} [batchOptions.batchSize] 本次每批最大文本数量
   * @param {number} [batchOptions.batchLength] 本次每批最大字符长度
   * @returns {Promise<string[]>}
   */
  async enqueue(texts, transApi, options, batchOptions) {
    if (!texts || texts.length === 0) {
      return [];
    }

    this.stats.totalRequests += texts.length;

    // 步骤1: 检查缓存，分离命中与未命中
    const cachedResults = new Array(texts.length);
    const uncachedTexts = [];
    const uncachedIndices = [];

    for (let i = 0; i < texts.length; i++) {
      const text = texts[i];
      const cacheKey = this.generateCacheKey(text, options);
      const cached = this.cache.get(cacheKey);

      if (cached !== undefined) {
        this.stats.cacheHits++;
        cachedResults[i] = cached;
      } else {
        this.stats.cacheMisses++;
        uncachedTexts.push(text);
        uncachedIndices.push(i);
      }
    }

    // 全部命中缓存，直接返回
    if (uncachedTexts.length === 0) {
      return cachedResults;
    }

    // 步骤2: 分批处理未命中的文本（支持 per-call 覆盖）
    const batches = this.createBatches(uncachedTexts, batchOptions);

    // 步骤3: 通过并发限制器提交各批次
    const batchPromises = batches.map((batch) => {
      return this._runWithConcurrency(async () => {
        try {
          const translatedBatch = await transApi(batch, options);
          // 写入缓存
          for (let i = 0; i < batch.length; i++) {
            const cacheKey = this.generateCacheKey(batch[i], options);
            this.cache.set(cacheKey, translatedBatch[i]);
          }
          return translatedBatch;
        } catch (error) {
          console.error('Translation batch failed:', error);
          // 降级：返回原文
          return batch;
        }
      });
    });

    const batchResults = await Promise.all(batchPromises);
    const flatResults = batchResults.flat();

    // 步骤4: 合并结果到正确位置
    const finalResults = cachedResults.slice();
    let flatIndex = 0;
    for (let i = 0; i < uncachedIndices.length; i++) {
      finalResults[uncachedIndices[i]] = flatResults[flatIndex++];
    }

    return finalResults;
  }

  /**
   * 通过并发限制器执行任务
   * @param {() => Promise<*>} task
   * @returns {Promise<*>}
   * @private
   */
  _runWithConcurrency(task) {
    return new Promise((resolve, reject) => {
      const run = async () => {
        this._running++;
        try {
          const result = await task();
          resolve(result);
        } catch (err) {
          reject(err);
        } finally {
          this._running--;
          this._drain();
        }
      };

      if (this._running < this.concurrency) {
        run();
      } else {
        this._pending.push(run);
      }
    });
  }

  /**
   * 排空等待队列
   * @private
   */
  _drain() {
    while (this._pending.length > 0 && this._running < this.concurrency) {
      const next = this._pending.shift();
      next();
    }
  }

  /**
   * 生成缓存键
   * @param {string} text
   * @param {Object} options
   * @returns {string}
   */
  generateCacheKey(text, options) {
    const parts = [text];
    if (options && options.targetLang) parts.push(options.targetLang);
    if (options && options.sourceLang) parts.push(options.sourceLang);
    return parts.join('|');
  }

  /**
   * 贪心策略分批
   * @param {string[]} texts
   * @param {Object} [overrides] - 可选的批量配置覆盖
   * @param {number} [overrides.batchSize] 每批最大文本数量
   * @param {number} [overrides.batchLength] 每批最大字符长度
   * @returns {string[][]}
   */
  createBatches(texts, overrides) {
    const batchSize = (overrides && overrides.batchSize) || this.batchSize;
    const batchLength = (overrides && overrides.batchLength) || this.batchLength;
    const batches = [];
    let currentBatch = [];
    let currentLength = 0;

    for (const text of texts) {
      const textLength = text.length;
      if (
        currentBatch.length >= batchSize ||
        (currentLength + textLength > batchLength && currentBatch.length > 0)
      ) {
        batches.push(currentBatch);
        currentBatch = [];
        currentLength = 0;
      }
      currentBatch.push(text);
      currentLength += textLength;
    }

    if (currentBatch.length > 0) {
      batches.push(currentBatch);
    }

    return batches;
  }

  /**
   * 获取缓存统计信息
   * @returns {{size: number, hitRate: number}}
   */
  getCacheStats() {
    const total = this.stats.cacheHits + this.stats.cacheMisses;
    const hitRate = total > 0 ? this.stats.cacheHits / total : 0;
    return {
      size: this.cache.size,
      hitRate: Math.round(hitRate * 100) / 100
    };
  }

  /**
   * 清空缓存
   */
  clearCache() {
    this.cache.clear();
    this.stats.cacheHits = 0;
    this.stats.cacheMisses = 0;
  }

  /**
   * 销毁队列和缓存
   */
  destroy() {
    this._pending = [];
    this._running = 0;
    this.cache.clear();
    this.stats = {
      totalRequests: 0,
      cacheHits: 0,
      cacheMisses: 0
    };
  }
}
