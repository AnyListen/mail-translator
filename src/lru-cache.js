/**
 * @file lru-cache.js
 * @description 原生 JS 实现的 LRU (Least Recently Used) 缓存。
 *              利用 Map 维护插入顺序的特性，在访问/写入时删除并重新插入以更新顺序。
 *              无外部依赖。
 */

/**
 * LRU 缓存实现
 * @template K, V
 */
export class LRUCache {
  /**
   * @param {Object} [options]
   * @param {number} [options.max=1000] 最大条目数
   * @param {number} [options.ttl=0] 过期时间（毫秒），0 表示不过期
   */
  constructor(options = {}) {
    const { max = 1000, ttl = 0 } = options;
    this.max = max;
    this.ttl = ttl;
    /** @type {Map<K, {value: V, expire: number}>} */
    this._map = new Map();
  }

  /**
   * 读取缓存
   * @param {K} key
   * @returns {V | undefined}
   */
  get(key) {
    const entry = this._map.get(key);
    if (entry === undefined) {
      return undefined;
    }
    // TTL 检查
    if (this.ttl > 0 && Date.now() > entry.expire) {
      this._map.delete(key);
      return undefined;
    }
    // 命中后重新插入到 Map 末尾（最近使用）
    this._map.delete(key);
    this._map.set(key, entry);
    return entry.value;
  }

  /**
   * 写入缓存
   * @param {K} key
   * @param {V} value
   */
  set(key, value) {
    // 已存在则先删除，保证顺序
    if (this._map.has(key)) {
      this._map.delete(key);
    } else if (this._map.size >= this.max) {
      // 超过容量，淘汰 Map 中最先插入的 key（最久未使用）
      const oldestKey = this._map.keys().next().value;
      this._map.delete(oldestKey);
    }
    const expire = this.ttl > 0 ? Date.now() + this.ttl : 0;
    this._map.set(key, { value, expire });
  }

  /**
   * @param {K} key
   * @returns {boolean}
   */
  has(key) {
    const entry = this._map.get(key);
    if (entry === undefined) return false;
    if (this.ttl > 0 && Date.now() > entry.expire) {
      this._map.delete(key);
      return false;
    }
    return true;
  }

  /**
   * @param {K} key
   */
  delete(key) {
    return this._map.delete(key);
  }

  clear() {
    this._map.clear();
  }

  /** @returns {number} */
  get size() {
    return this._map.size;
  }
}
