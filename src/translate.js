/**
 * @file translate.js
 * @description 核心翻译入口函数 translate(html, transApi, options)。
 *              采用 DOM patching 方式：在原始 DOM 上替换文本后序列化整个 DOM，
 *              构建原文/双语/译文三种模式的 HTML。
 *              API 与 html-translator 完全一致。
 */

import { sanitizeInput, sanitizeOutput } from './sanitizer.js';
import { parseToDocument, extractTranslatableElements } from './parser-walker.js';
import { restoreTranslation } from './deserializer.js';
import { TranslationBatchQueue } from './batch-queue.js';
import { serializeDocument } from './dom-environment.js';
import {
  TranslationResult,
  buildBilingualHTML,
  buildElementBilingualHTML
} from './mode-manager.js';

// 全局批量翻译队列实例（单例）
// 用户可通过 translate() 的 options.batch 传入配置，或直接调用 globalBatchQueue.setBatchOptions()
export const globalBatchQueue = new TranslationBatchQueue();

/**
 * 核心翻译入口函数
 *
 * @param {string} html - 待翻译的原始 HTML 字符串
 * @param {import('./types.js').TransApi} transApi - 翻译 API 适配器对象
 * @param {import('./types.js').TranslateOptions} [options] - 翻译选项
 * @returns {Promise<TranslationResult>}
 */
export async function translate(html, transApi, options = {}) {
  const startTime = Date.now();

  if (!html || typeof html !== 'string') {
    return new TranslationResult('', '', '', {
      unitCount: 0,
      charCount: 0,
      apiCallCount: 0,
      duration: Date.now() - startTime,
      cacheHitRate: 0
    }, options.style);
  }

  if (!transApi || typeof transApi.translate !== 'function') {
    throw new Error('Invalid transApi: must be an object with a translate(texts, options) method');
  }

  try {
    // 步骤1: 清洗输入 HTML
    const cleanedHTML = sanitizeInput(html);

    // 步骤2: 解析为 DOM 文档
    const document = parseToDocument(cleanedHTML);

    // 步骤3: 提取可翻译的叶子块元素
    const translatableElements = extractTranslatableElements(document);

    // 没有可翻译内容，直接返回原文
    if (!translatableElements || translatableElements.length === 0) {
      const sanitizedOriginal = sanitizeOutput(cleanedHTML);
      return createFallbackResult(sanitizedOriginal, startTime, 0);
    }

    // 步骤4: 收集待翻译文本和占位符映射
    const textsToTranslate = [];
    const elementPlaceholderMaps = [];

    for (const item of translatableElements) {
      textsToTranslate.push(item.serialized);
      elementPlaceholderMaps.push(item.placeholderMap);
    }

    if (textsToTranslate.length === 0) {
      const sanitizedOriginal = sanitizeOutput(cleanedHTML);
      return createFallbackResult(sanitizedOriginal, startTime, translatableElements.length);
    }

    // 步骤5: 批量翻译
    const translateOptions = {
      targetLang: options.targetLang || 'en',
      sourceLang: options.sourceLang || 'auto',
      context: options.context,
      glossary: options.glossary
    };

    let translatedTexts;
    try {
      // 支持用户通过 options.batch 配置批量翻译参数（batchSize / batchLength）
      translatedTexts = await globalBatchQueue.enqueue(
        textsToTranslate,
        (texts, opts) => transApi.translate(texts, opts),
        translateOptions,
        options.batch
      );
    } catch (apiError) {
      console.error('Translation API call failed, falling back to original:', apiError);
      const sanitizedOriginal = sanitizeOutput(cleanedHTML);
      return createFallbackResult(sanitizedOriginal, startTime, translatableElements.length);
    }

    // 步骤6: DOM patching - 构建三种模式的 HTML
    const sanitizedOriginalHTML = sanitizeOutput(serializeDocument(document));

    // 保存每个元素的原始 innerHTML，用于双语模式重建
    const savedOriginalInnerHTMLs = translatableElements.map(item => item.element.innerHTML);

    // 步骤7: 构建译文模式 HTML
    for (let i = 0; i < translatableElements.length; i++) {
      const element = translatableElements[i].element;
      const translatedText = translatedTexts[i];
      const placeholderMap = elementPlaceholderMaps[i];

      const restoredHTML = restoreTranslation(translatedText, placeholderMap);
      try {
        element.innerHTML = restoredHTML;
      } catch (err) {
        console.warn('[mail-translator] Failed to patch element innerHTML:', err && err.message);
      }
    }

    const sanitizedTranslatedHTML = sanitizeOutput(serializeDocument(document));

    // 步骤8: 重新 patching 为双语模式
    for (let i = 0; i < translatableElements.length; i++) {
      const element = translatableElements[i].element;
      const translatedText = translatedTexts[i];
      const placeholderMap = elementPlaceholderMaps[i];

      const restoredHTML = restoreTranslation(translatedText, placeholderMap);
      const originalInnerHTML = savedOriginalInnerHTMLs[i];

      const bilingualContent = buildElementBilingualHTML(
        originalInnerHTML,
        restoredHTML,
        element.tagName
      );
      try {
        element.innerHTML = bilingualContent;
      } catch (err) {
        console.warn('[mail-translator] Failed to patch bilingual innerHTML:', err && err.message);
      }
    }

    const bilingualHTML = sanitizeOutput(serializeDocument(document));

    // 步骤9: 构建元数据
    const duration = Date.now() - startTime;
    const cacheStats = globalBatchQueue.getCacheStats();

    const metadata = {
      unitCount: translatableElements.length,
      charCount: textsToTranslate.reduce((sum, text) => sum + text.length, 0),
      apiCallCount: Math.ceil(textsToTranslate.length / globalBatchQueue.batchSize),
      duration,
      cacheHitRate: cacheStats.hitRate
    };

    return new TranslationResult(
      sanitizedOriginalHTML,
      sanitizedTranslatedHTML,
      bilingualHTML,
      metadata,
      options.style
    );
  } catch (error) {
    console.error('Translation failed:', error);
    const sanitizedHTML = sanitizeOutput(html);
    return createFallbackResult(sanitizedHTML, startTime, 0, error.message, options.style);
  }
}

/**
 * 创建降级/兜底的翻译结果
 */
function createFallbackResult(html, startTime, unitCount, errorMessage, styleConfig) {
  const duration = Date.now() - startTime;

  const metadata = {
    unitCount,
    charCount: html.length,
    apiCallCount: 0,
    duration,
    cacheHitRate: 0
  };

  if (errorMessage) {
    metadata.error = errorMessage;
  }

  return new TranslationResult(
    html,
    html,
    buildBilingualHTML(html, html),
    metadata,
    styleConfig
  );
}
