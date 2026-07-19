/**
 * @file sanitizer.js
 * @description 基于 DOMPurify 的 HTML 净化模块。
 *
 * 与 html-translator 的差异：
 *   - 直接依赖 dompurify (17.2k stars) 而非 isomorphic-dompurify (2k stars) 包装层
 *   - Node.js 环境下显式使用 jsdom (21.6k stars) 提供 window，浏览器环境直接使用原生 DOM
 */

import DOMPurify from 'dompurify';

/**
 * 严格模式清洗配置（第一重：移除所有潜在危险内容）
 */
const SANITIZE_STRICT_CONFIG = {
  ALLOWED_TAGS: [
    'p', 'div', 'span', 'a', 'b', 'i', 'em', 'strong', 'u',
    'br', 'hr', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'ul', 'ol', 'li', 'blockquote', 'code', 'pre',
    'img', 'table', 'tr', 'td', 'th', 'thead', 'tbody', 'tfoot',
    'dl', 'dt', 'dd', 'section', 'article', 'header', 'footer',
    'nav', 'aside', 'main', 'figure', 'figcaption', 'details', 'summary'
  ],
  ALLOWED_ATTR: [
    'href', 'title', 'alt', 'src', 'class', 'id', 'style', 'target', 'rel',
    'width', 'height', 'align', 'valign', 'colspan', 'rowspan', 'bgcolor',
    'cellpadding', 'cellspacing', 'border', 'dir', 'lang', 'spellcheck'
  ],
  FORBID_TAGS: ['script', 'style', 'noscript', 'iframe', 'object', 'embed', 'form'],
  FORBID_ATTR: ['onerror', 'onclick', 'onload', 'onmouseover'],
  KEEP_CONTENT: true
};

/**
 * 白名单模式清洗配置（第二重）
 */
const SANITIZE_WHITELIST_CONFIG = {
  ...SANITIZE_STRICT_CONFIG,
  ADD_TAGS: [],
  ADD_ATTR: []
};

/**
 * 检测 HTML 是否为完整文档结构
 */
function isFullDocument(html) {
  const lower = html.toLowerCase();
  return lower.includes('<html') || (lower.includes('<head') && lower.includes('<body'));
}

/**
 * Node.js 端的 jsdom window 实例（按需加载并缓存）。
 *
 * 加载策略：
 *   1. 浏览器环境：跳过（使用全局 window）
 *   2. Node.js CJS / Jest：使用 require('jsdom') 同步加载
 *   3. Node.js ESM：用户需调用 init({ jsdom }) 手动注入
 */
let _nodeWindow = null;
let _nodeWindowInitialized = false;

function ensureNodeWindow() {
  if (_nodeWindowInitialized) return _nodeWindow;
  _nodeWindowInitialized = true;

  // 浏览器环境跳过
  if (typeof window !== 'undefined') {
    return null;
  }

  // Node.js CJS / Jest：尝试 require
  try {
    if (typeof require === 'function') {
      const { JSDOM } = require('jsdom');
      _nodeWindow = new JSDOM('<!DOCTYPE html><html><body></body></html>').window;
      return _nodeWindow;
    }
  } catch (_err) {
    // require 不可用或 jsdom 未安装
  }

  return null;
}

/**
 * 手动初始化 Node.js ESM 环境下的 jsdom。
 *
 * Node.js ESM 模式下 `require` 不可用，用户需在首次调用 translate() 之前执行：
 *
 * ```js
 * import { init } from 'mail-translator';
 * import * as jsdom from 'jsdom';
 * init({ jsdom });
 * ```
 *
 * 浏览器、Node.js CJS、Jest 环境下无需调用此函数。
 *
 * @param {Object} [options]
 * @param {Object} [options.jsdom] - jsdom 模块对象（需包含 JSDOM 类）
 */
export function init(options = {}) {
  if (options.jsdom) {
    const JSDOM = options.jsdom.JSDOM || (options.jsdom.default && options.jsdom.default.JSDOM);
    if (JSDOM) {
      _nodeWindow = new JSDOM('<!DOCTYPE html><html><body></body></html>').window;
      _nodeWindowInitialized = true;
    }
  } else {
    ensureNodeWindow();
  }
}

/**
 * 获取一个已初始化的 DOMPurify 实例
 * @returns {{sanitize: Function} | null}
 */
function getPurify() {
  // 浏览器环境，DOMPurify 默认已可用（已绑定到全局 window）
  if (typeof window !== 'undefined' && window.document) {
    // dompurify 在浏览器中默认导出是已初始化的实例
    if (DOMPurify && typeof DOMPurify.sanitize === 'function') {
      return DOMPurify;
    }
    // 某些打包场景下默认导出是 createDOMPurify 函数
    if (DOMPurify && typeof DOMPurify === 'function') {
      return DOMPurify(window);
    }
    if (DOMPurify && typeof DOMPurify.createDOMPurify === 'function') {
      return DOMPurify.createDOMPurify(window);
    }
    return null;
  }
  // Node.js 环境，使用 jsdom window 创建独立实例
  const nodeWindow = ensureNodeWindow();
  if (!nodeWindow) {
    return null;
  }
  // 默认导出可能是 createDOMPurify 函数（Node.js 无 window 时）
  if (DOMPurify && typeof DOMPurify === 'function') {
    return DOMPurify(nodeWindow);
  }
  if (DOMPurify && typeof DOMPurify.createDOMPurify === 'function') {
    return DOMPurify.createDOMPurify(nodeWindow);
  }
  // 默认导出已经是实例（绑定了 jsdom window 的少见场景）
  if (DOMPurify && typeof DOMPurify.sanitize === 'function') {
    return DOMPurify;
  }
  return null;
}

/**
 * 第一重清洗：严格模式
 * @param {string} html
 * @returns {string}
 */
export function sanitizeInput(html) {
  if (!html || typeof html !== 'string') {
    return '';
  }
  const purify = getPurify();
  if (!purify) {
    return html;
  }
  const config = { ...SANITIZE_STRICT_CONFIG };
  if (isFullDocument(html)) {
    config.WHOLE_DOCUMENT = true;
  }
  return purify.sanitize(html, config);
}

/**
 * 第二重清洗：白名单模式
 * @param {string} html
 * @returns {string}
 */
export function sanitizeOutput(html) {
  if (!html || typeof html !== 'string') {
    return '';
  }
  const purify = getPurify();
  if (!purify) {
    return html;
  }
  return purify.sanitize(html, SANITIZE_WHITELIST_CONFIG);
}

/**
 * 第三重清洗：返回安全的 DocumentFragment
 * @param {string} html
 * @returns {DocumentFragment | null}
 */
export function sanitizeForDOM(html) {
  if (!html || typeof html !== 'string') {
    return null;
  }
  const purify = getPurify();
  if (!purify) {
    return null;
  }
  return purify.sanitize(html, {
    ...SANITIZE_WHITELIST_CONFIG,
    RETURN_DOM_FRAGMENT: true
  });
}
