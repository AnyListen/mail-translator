/**
 * @file dom-environment.js
 * @description 跨环境 DOM 抽象层：浏览器使用原生 DOMParser，Node.js 使用 jsdom。
 *              替代 html-translator 中的 linkedom，使用更通用的 WHATWG DOM 标准。
 */

import { NODE_CATEGORIES } from './types.js';

/** DOM 节点类型常量 */
export const ELEMENT_NODE = 1;
export const TEXT_NODE = 3;

/**
 * Node.js 端的 jsdom 模块（按需加载并缓存）。
 *
 * 加载策略（按优先级）：
 *   1. 浏览器环境：跳过（typeof window !== 'undefined'）
 *   2. Node.js CJS / Jest：使用 require('jsdom') 同步加载
 *   3. Node.js ESM：用户需调用 init({ jsdom }) 手动注入，否则降级到桩实现
 */
let _jsdomModule = null;
let _jsdomInitialized = false;

function ensureJSDOM() {
  if (_jsdomInitialized) return _jsdomModule;
  _jsdomInitialized = true;

  // 浏览器环境跳过
  if (typeof window !== 'undefined') {
    return null;
  }

  // Node.js CJS / Jest：尝试 require
  try {
    if (typeof require === 'function') {
      _jsdomModule = require('jsdom');
      return _jsdomModule;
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
    _jsdomModule = options.jsdom;
    _jsdomInitialized = true;
  } else {
    ensureJSDOM();
  }
}

/**
 * 检测 HTML 是否为片段（不含 <html>/<body> 标签）
 */
export function isFragmentHTML(html) {
  const lower = html.toLowerCase();
  return !lower.includes('<html') && !lower.includes('<body');
}

/**
 * 检测字符串是否包含 HTML 元素标签
 */
export function containsHTMLElements(html) {
  return /<[a-zA-Z][a-zA-Z0-9]*[\s/>]/.test(html);
}

/**
 * 将 HTML 字符串解析为 Document 对象
 * - 浏览器：原生 DOMParser
 * - Node.js：jsdom
 *
 * 注意：对片段 HTML 自动包裹完整 <html><body>，避免 jsdom/DOMParser 将首个元素当作根元素。
 *
 * @param {string} html
 * @returns {Document}
 */
export function parseToDocument(html) {
  if (!html || typeof html !== 'string') {
    return createEmptyDocument();
  }

  let input = html;
  if (isFragmentHTML(html)) {
    if (!containsHTMLElements(html)) {
      input = '<div>' + html + '</div>';
    }
    input = '<html><body>' + input + '</body></html>';
  }

  // 浏览器环境
  if (typeof window !== 'undefined' && typeof window.DOMParser === 'function') {
    const parser = new DOMParser();
    return parser.parseFromString(input, 'text/html');
  }

  // Node.js 环境：惰性加载 jsdom
  const jsdom = ensureJSDOM();
  if (jsdom && jsdom.JSDOM) {
    const dom = new jsdom.JSDOM(input);
    return dom.window.document;
  }

  // 兜底：返回空文档
  return createEmptyDocument();
}

/**
 * 创建空 Document 对象（兜底场景）
 */
function createEmptyDocument() {
  if (typeof document !== 'undefined' && typeof document.implementation !== 'undefined') {
    return document.implementation.createHTMLDocument('');
  }
  const jsdom = ensureJSDOM();
  if (jsdom && jsdom.JSDOM) {
    return new jsdom.JSDOM('<!DOCTYPE html><html><body></body></html>').window.document;
  }
  // 极端兜底：返回一个最小化的桩对象
  return {
    body: { childNodes: [], innerHTML: '' },
    documentElement: { childNodes: [], innerHTML: '' },
    createElement: () => ({ childNodes: [], appendChild: () => {}, insertBefore: () => {} }),
    createDocumentFragment: () => ({ childNodes: [], appendChild: () => {} })
  };
}

/**
 * 获取文档的有效根节点
 */
export function getEffectiveRoot(document) {
  if (!document) return null;
  const body = document.body;
  if (body && body.childNodes && body.childNodes.length > 0) {
    return body;
  }

  const docEl = document.documentElement;
  if (!docEl) {
    return document;
  }

  const docElTag = (docEl.tagName || '').toLowerCase();
  if (docElTag !== 'html') {
    return docEl;
  }

  const children = docEl.childNodes;
  if (children) {
    for (let i = 0; i < children.length; i++) {
      const child = children[i];
      const childTag = (child.tagName || '').toLowerCase();
      if ((childTag === 'head' || childTag === 'body') && child.childNodes.length === 0) {
        continue;
      }
      return child;
    }
  }
  return docEl;
}

/**
 * 创建元素
 */
export function createElement(document, tagName) {
  try {
    return document.createElement(tagName);
  } catch (_err) {
    return null;
  }
}

/**
 * 序列化 Document 回 HTML 字符串
 */
export function serializeDocument(document) {
  if (!document) return '';

  if (document.body && document.body.childNodes && document.body.childNodes.length > 0) {
    return document.body.innerHTML;
  }

  if (document.documentElement) {
    const tagName = (document.documentElement.tagName || '').toLowerCase();
    if (tagName !== 'html') {
      return document.documentElement.outerHTML || document.documentElement.innerHTML || '';
    }
    let result = '';
    const children = document.documentElement.childNodes;
    for (let i = 0; i < children.length; i++) {
      const child = children[i];
      const childTag = (child.tagName || '').toLowerCase();
      if ((childTag === 'head' || childTag === 'body') && child.childNodes.length === 0) {
        continue;
      }
      result += child.outerHTML || child.textContent || '';
    }
    return result;
  }
  return '';
}

export { NODE_CATEGORIES };
