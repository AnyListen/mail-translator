'use strict';

var DOMPurify = require('dompurify');

/**
 * @file sanitizer.js
 * @description 基于 DOMPurify 的 HTML 净化模块。
 *
 * 与 html-translator 的差异：
 *   - 直接依赖 dompurify (17.2k stars) 而非 isomorphic-dompurify (2k stars) 包装层
 *   - Node.js 环境下显式使用 jsdom (21.6k stars) 提供 window，浏览器环境直接使用原生 DOM
 */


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
function init$2(options = {}) {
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
function sanitizeInput(html) {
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
function sanitizeOutput(html) {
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
function sanitizeForDOM(html) {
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

/**
 * @file types.js
 * @description 节点分类常量与占位符前缀定义。无外部依赖。
 */

/**
 * @typedef {'original' | 'bilingual' | 'translated'} TranslationMode
 */

/**
 * @typedef {Object} BatchOptions
 * @property {number} [batchSize=10] 每批最大文本数量
 * @property {number} [batchLength=10000] 每批最大字符长度
 */

/**
 * @typedef {Object} TranslateOptions
 * @property {string} sourceLang
 * @property {string} targetLang
 * @property {string} [context]
 * @property {Map<string, string>} [glossary]
 * @property {BatchOptions} [batch] 批量翻译配置
 * @property {import('./style-injector.js').StyleConfig} [style] 样式配置
 */

/**
 * @typedef {Object} TransApi
 * @property {(texts: string[], options: TranslateOptions) => Promise<string[]>} translate
 * @property {boolean} [supportsStream]
 */

/**
 * @typedef {Object} TranslationMetadata
 * @property {number} unitCount
 * @property {number} charCount
 * @property {number} apiCallCount
 * @property {number} duration
 * @property {number} cacheHitRate
 */

/**
 * 节点分类常量
 * @type {{BLOCK: Set<string>, INLINE: Set<string>, SKIP: Set<string>, ATOMIC: Set<string>}}
 */
const NODE_CATEGORIES = {
  /** 块级元素，作为翻译单元的边界 */
  BLOCK: new Set([
    'html', 'body',
    'p', 'div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'ul', 'ol', 'li', 'blockquote', 'pre', 'table',
    'tr', 'td', 'th', 'thead', 'tbody', 'tfoot', 'hr',
    'dl', 'dt', 'dd', 'section', 'article', 'header', 'footer',
    'nav', 'aside', 'main', 'figure', 'figcaption', 'details', 'summary'
  ]),

  /** 行内元素，合并到当前翻译单元 */
  INLINE: new Set([
    'span', 'a', 'b', 'i', 'em', 'strong', 'u',
    'code', 'small', 'sub', 'sup', 'mark', 'abbr',
    'cite', 'dfn', 'kbd', 'samp', 'var', 'br'
  ]),

  /** 跳过不翻译的元素 */
  SKIP: new Set([
    'script', 'style', 'noscript', 'iframe', 'object',
    'embed', 'form', 'button', 'input', 'textarea',
    'select', 'option', 'canvas', 'svg', 'math'
  ]),

  /** 原子元素，整体替换为占位符 */
  ATOMIC: new Set([
    'img', 'video', 'audio', 'source', 'track', 'picture'
  ])
};

/**
 * 占位符前缀常量
 * @type {{TAG: string, ATOM: string, ENT: string, TERM: string}}
 */
const PLACEHOLDER_PREFIXES = {
  /** 标签占位符前缀 */
  TAG: '__T',
  /** 原子元素占位符前缀 */
  ATOM: '__A',
  /** HTML 实体占位符前缀 */
  ENT: '__E',
  /** 术语占位符前缀 */
  TERM: '__R'
};

/**
 * @file dom-environment.js
 * @description 跨环境 DOM 抽象层：浏览器使用原生 DOMParser，Node.js 使用 jsdom。
 *              替代 html-translator 中的 linkedom，使用更通用的 WHATWG DOM 标准。
 */


/** DOM 节点类型常量 */
const ELEMENT_NODE = 1;
const TEXT_NODE = 3;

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
function init$1(options = {}) {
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
function isFragmentHTML(html) {
  const lower = html.toLowerCase();
  return !lower.includes('<html') && !lower.includes('<body');
}

/**
 * 检测字符串是否包含 HTML 元素标签
 */
function containsHTMLElements(html) {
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
function parseToDocument(html) {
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
function getEffectiveRoot(document) {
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
function createElement(document, tagName) {
  try {
    return document.createElement(tagName);
  } catch (_err) {
    return null;
  }
}

/**
 * 序列化 Document 回 HTML 字符串
 */
function serializeDocument(document) {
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

/**
 * @file serializer.js
 * @description 占位符管理器：将 DOM 节点序列化为带占位符的纯文本。
 *              与 html-translator API 一致：占位符格式 {{__A1}}、<__T1>content</__T1>
 */


/**
 * 占位符管理器
 * 负责生成唯一占位符 ID 并维护占位符到原始内容的映射
 */
class PlaceholderManager {
  constructor() {
    /** @type {number} */
    this.counter = 0;
    /** @type {Map<string, any>} */
    this.map = new Map();
  }

  /**
   * 生成唯一的占位符 ID
   * @param {string} prefix - 占位符前缀（如 '__T', '__A', '__E'）
   * @returns {string}
   */
  generateId(prefix) {
    return `${prefix}${++this.counter}`;
  }

  /**
   * 序列化单个节点为文本和占位符
   * @param {Node} node
   * @returns {string}
   */
  serializeNode(node) {
    if (!node) return '';

    // 处理元素节点
    if (node.nodeType === ELEMENT_NODE) {
      const tagName = (node.tagName || '').toLowerCase();

      // ATOMIC 节点：生成原子占位符 {{__A{n}}}
      if (this.isAtomicNode(tagName)) {
        const atomId = this.generateId(PLACEHOLDER_PREFIXES.ATOM);
        const placeholder = `{{${atomId}}}`;
        this.map.set(placeholder, node.outerHTML || node.toString());
        return placeholder;
      }

      // BR 节点：作为原子占位符（避免被翻译 API 在标签两侧插入空格）
      if (tagName === 'br') {
        const brId = this.generateId(PLACEHOLDER_PREFIXES.ATOM);
        const placeholder = `{{${brId}}}`;
        this.map.set(placeholder, '<br>');
        return placeholder;
      }

      // INLINE 节点：生成标签占位符 <__T{n}>content</__T{n}>
      if (this.isInlineNode(tagName)) {
        const tagId = this.generateId(PLACEHOLDER_PREFIXES.TAG);
        const openTag = `<${tagId}>`;
        const closeTag = `</${tagId}>`;

        this.map.set(tagId, {
          tag: tagName,
          attrs: this.extractAttributes(node)
        });

        // 递归序列化子节点
        let innerContent = '';
        const children = node.childNodes || [];
        for (let i = 0; i < children.length; i++) {
          innerContent += this.serializeNode(children[i]);
        }

        return `${openTag}${innerContent}${closeTag}`;
      }

      // 其他元素节点：递归序列化子节点
      let content = '';
      const children = node.childNodes || [];
      for (let i = 0; i < children.length; i++) {
        content += this.serializeNode(children[i]);
      }
      return content;
    }

    // 处理文本节点
    if (node.nodeType === TEXT_NODE) {
      return this.serializeTextContent(node.textContent);
    }

    return '';
  }

  /**
   * 序列化翻译单元
   * @param {import('./types.js').TranslationUnit} unit
   * @returns {{text: string, placeholderMap: Map<string, any>}}
   */
  serializeUnit(unit) {
    let text = '';
    const nodes = unit.nodes || [];
    for (let i = 0; i < nodes.length; i++) {
      text += this.serializeNode(nodes[i]);
    }
    return {
      text,
      placeholderMap: new Map(this.map)
    };
  }

  /**
   * 获取当前占位符映射表
   * @returns {Map<string, any>}
   */
  getPlaceholderMap() {
    return new Map(this.map);
  }

  /**
   * 重置管理器
   */
  reset() {
    this.counter = 0;
    this.map.clear();
  }

  /**
   * @param {string} tagName
   * @returns {boolean}
   * @private
   */
  isAtomicNode(tagName) {
    const atomicTags = ['img', 'video', 'audio', 'source', 'track', 'picture'];
    return atomicTags.includes(tagName);
  }

  /**
   * @param {string} tagName
   * @returns {boolean}
   * @private
   */
  isInlineNode(tagName) {
    const inlineTags = [
      'span', 'a', 'b', 'i', 'em', 'strong', 'u',
      'code', 'small', 'sub', 'sup', 'mark', 'abbr',
      'cite', 'dfn', 'kbd', 'samp', 'var', 'br'
    ];
    return inlineTags.includes(tagName);
  }

  /**
   * 提取节点属性
   * @param {Node} node
   * @returns {Object}
   * @private
   */
  extractAttributes(node) {
    const attrs = {};
    if (node.attributes) {
      for (let i = 0; i < node.attributes.length; i++) {
        const attr = node.attributes[i];
        attrs[attr.name] = attr.value;
      }
    }
    return attrs;
  }

  /**
   * 序列化文本内容
   * HTML 实体由 jsdom/原生 DOM 自动处理，无需手动占位符化
   * @param {string} text
   * @returns {string}
   * @private
   */
  serializeTextContent(text) {
    if (!text) return '';
    return text;
  }
}

/**
 * @file parser-walker.js
 * @description HTML 解析与可翻译叶子块元素提取。
 *              逻辑与 html-translator 保持一致，DOM 操作通过 dom-environment.js 抽象层，
 *              浏览器使用原生 DOMParser，Node.js 使用 jsdom。
 */


/**
 * 提取可翻译的叶子块元素列表
 * 每个元素代表一个独立的翻译单元
 *
 * @param {Document} document
 * @returns {{element: Element, text: string, serialized: string, placeholderMap: Map}[]}
 */
function extractTranslatableElements(document) {
  const elements = [];
  // 共享 PlaceholderManager，保证所有单元的占位符 ID 全局唯一
  const sharedManager = new PlaceholderManager();

  function walk(node) {
    if (!node) return;

    if (node.nodeType === ELEMENT_NODE) {
      const tagName = (node.tagName || '').toLowerCase();

      // SKIP 类别：整棵子树跳过
      if (NODE_CATEGORIES.SKIP.has(tagName)) {
        return;
      }

      // BLOCK 元素：检查是否为叶子块
      if (NODE_CATEGORIES.BLOCK.has(tagName)) {
        if (isLeafBlock(node)) {
          const text = getDirectTextContent(node);
          if (text.trim().length > 0) {
            const serialized = sharedManager.serializeNode(node);
            elements.push({
              element: node,
              text,
              serialized: serialized && serialized.trim().length > 0 ? serialized : text,
              placeholderMap: new Map(sharedManager.map)
            });
          }
        } else {
          // 非叶子块：先提取混合内容（直接文本 + 行内元素），再递归子块
          const mixedWrapper = extractMixedContent(node, elements, sharedManager);
          const children = node.childNodes;
          if (children) {
            for (let i = 0; i < children.length; i++) {
              // 跳过 extractMixedContent 创建的 wrapper，避免重复生成翻译单元
              if (mixedWrapper && children[i] === mixedWrapper) continue;
              walk(children[i]);
            }
          }
          return;
        }
      }
    }

    // 递归遍历子节点
    const children = node.childNodes;
    if (children) {
      for (let i = 0; i < children.length; i++) {
        walk(children[i]);
      }
    }
  }

  const root = getEffectiveRoot(document);
  if (root) {
    walk(root);
  }

  // 用完整的 sharedManager map 回填每个单元，保证 LLM 跨单元混用占位符时仍能正确解析
  const completeMap = new Map(sharedManager.map);
  for (const elem of elements) {
    elem.placeholderMap = new Map(completeMap);
  }

  return elements;
}

/**
 * 判断是否为叶子块元素（不包含其他块级子元素）
 */
function isLeafBlock(element) {
  const children = element.childNodes;
  if (!children) return true;

  for (let i = 0; i < children.length; i++) {
    const child = children[i];
    if (child.nodeType === ELEMENT_NODE) {
      const tagName = (child.tagName || '').toLowerCase();
      if (tagName === 'br') continue;
      if (NODE_CATEGORIES.BLOCK.has(tagName)) {
        return false;
      }
    }
  }
  return true;
}

/**
 * 获取元素的直接文本内容（包含内联标签的文本）
 */
function getDirectTextContent(element) {
  let text = '';
  const children = element.childNodes;
  if (!children) return text;

  for (let i = 0; i < children.length; i++) {
    const child = children[i];
    if (child.nodeType === TEXT_NODE) {
      text += child.textContent;
    } else if (child.nodeType === ELEMENT_NODE) {
      const tagName = (child.tagName || '').toLowerCase();
      if (NODE_CATEGORIES.INLINE.has(tagName)) {
        text += child.textContent;
      }
    }
  }
  return text;
}

/**
 * 从非叶子块元素中提取混合内容（直接文本节点和行内元素）
 * 当一个块级元素同时包含文本和子块级元素时，
 * 将非块级子节点包裹到一个 <span> 中作为独立的翻译单元
 */
function extractMixedContent(element, elements, sharedManager) {
  const children = element.childNodes;
  if (!children) return null;

  const nonBlockNodes = [];
  let hasNonBlockText = false;

  for (let i = 0; i < children.length; i++) {
    const child = children[i];
    if (child.nodeType === TEXT_NODE) {
      nonBlockNodes.push(child);
      if (child.textContent.trim().length > 0) hasNonBlockText = true;
    } else if (child.nodeType === ELEMENT_NODE) {
      const tag = (child.tagName || '').toLowerCase();
      if (!NODE_CATEGORIES.BLOCK.has(tag) && !NODE_CATEGORIES.SKIP.has(tag)) {
        nonBlockNodes.push(child);
        if (child.textContent.trim().length > 0) hasNonBlockText = true;
      }
    }
  }

  if (!hasNonBlockText || nonBlockNodes.length === 0) return null;

  // 创建包裹 span，将非块级节点移入其中
  const ownerDoc = element.ownerDocument || element;
  const wrapper = createElement(ownerDoc, 'span');
  if (!wrapper) return null;

  const insertBefore = nonBlockNodes[0];
  try {
    element.insertBefore(wrapper, insertBefore);
  } catch (_err) {
    return null;
  }

  for (const n of nonBlockNodes) {
    try {
      wrapper.appendChild(n);
    } catch (_err) {
      // 忽略个别节点迁移失败
    }
  }

  const text = getDirectTextContent(wrapper);
  if (text.trim().length > 0) {
    const manager = sharedManager || new PlaceholderManager();
    const serialized = manager.serializeNode(wrapper);
    elements.push({
      element: wrapper,
      text,
      serialized: serialized && serialized.trim().length > 0 ? serialized : text,
      placeholderMap: new Map(manager.map)
    });
  }

  return wrapper;
}

/**
 * 兼容旧 API
 * @param {Document} document
 */
function extractTranslationUnits(document) {
  const elements = extractTranslatableElements(document);
  return elements.map((item, index) => ({
    id: `unit_${index + 1}`,
    text: item.text,
    placeholderMap: new Map(),
    nodes: [item.element],
    element: item.element
  }));
}

/**
 * @file deserializer.js
 * @description 将译文 + 占位符映射还原为原始 DOM 结构。
 *              采用自底向上策略，从最深层嵌套开始逐层恢复原始标签。
 *              API 与 html-translator 完全一致：restoreTranslation(translatedText, placeholderMap)
 */


/**
 * 将译文和占位符映射还原为原始 DOM 结构
 *
 * @param {string} translatedText - 翻译后的文本（含占位符）
 * @param {Map<string, any>} placeholderMap - 占位符 ID 到原始内容的映射
 * @returns {string} 还原后的 HTML 字符串
 */
function restoreTranslation(translatedText, placeholderMap) {
  if (!translatedText || typeof translatedText !== 'string') {
    return '';
  }

  if (!placeholderMap || placeholderMap.size === 0) {
    return translatedText;
  }

  // 步骤0: 归一化 LLM 破坏的占位符格式
  let result = normalizePlaceholders(translatedText, placeholderMap);

  // 步骤1: 还原标签占位符 <__T{n}>content</__T{n}> → 原始标签
  // 按 ID 数字从大到小排序（自底向上，深层先处理）
  const tagEntries = [];
  const atomEntries = [];

  for (const [placeholderId, placeholderInfo] of placeholderMap.entries()) {
    if (placeholderInfo && typeof placeholderInfo === 'object' && placeholderInfo.tag) {
      tagEntries.push({ id: placeholderId, info: placeholderInfo });
    } else {
      atomEntries.push({ id: placeholderId, content: placeholderInfo });
    }
  }

  // 标签占位符按 ID 数字降序排列
  tagEntries.sort((entryA, entryB) => {
    const numA = parseInt(entryA.id.replace(PLACEHOLDER_PREFIXES.TAG, ''), 10) || 0;
    const numB = parseInt(entryB.id.replace(PLACEHOLDER_PREFIXES.TAG, ''), 10) || 0;
    return numB - numA;
  });

  // 还原每个标签占位符
  for (const { id, info } of tagEntries) {
    const openTagRegex = new RegExp(`<${escapeRegExp(id)}>`, 'g');
    new RegExp(`</${escapeRegExp(id)}>`, 'g');

    if (openTagRegex.test(result)) {
      let attrsString = '';
      if (info.attrs && typeof info.attrs === 'object') {
        attrsString = Object.entries(info.attrs)
          .map(([attrName, attrValue]) => `${attrName}="${escapeHtmlAttr(attrValue)}"`)
          .join(' ');
      }

      const openReplacement = attrsString ? `<${info.tag} ${attrsString}>` : `<${info.tag}>`;
      const closeReplacement = `</${info.tag}>`;

      // 注意：上面的 test 已经消耗了 lastIndex，需重置或使用新的正则
      result = result.replace(new RegExp(`<${escapeRegExp(id)}>`, 'g'), openReplacement);
      result = result.replace(new RegExp(`</${escapeRegExp(id)}>`, 'g'), closeReplacement);
    }
  }

  // 步骤2: 还原原子/实体占位符 {{__A/E/R{n}}} → 原始内容
  for (const { id, content } of atomEntries) {
    if (result.includes(id)) {
      result = result.split(id).join(String(content));
    }
    // 兼容旧版格式 {{__A1__}}
    const legacyId = id.replace('}}', '__}}');
    if (legacyId !== id && result.includes(legacyId)) {
      result = result.split(legacyId).join(String(content));
    }
  }

  // 步骤3: 最终清理 - 消除所有残留的占位符格式
  // 3a: 清理残留的 TAG 占位符标签
  result = result.replace(/<\/?\s*_?_\s*T\s*\d[\s\d]*>/g, '');
  // 3b: 清理残留的 HTML 实体编码的 TAG 占位符
  result = result.replace(/&lt;\/?\s*_?_\s*T\s*\d[\s\d]*&gt;/gi, '');
  // 3c: 清理残留的 ATOM 占位符（替换为 <br>）
  result = result.replace(/\{\{?\s*_?_\s*[AER]\s*\d[\s\d]*\}\}?/g, '<br>');

  return result;
}

/**
 * 归一化 LLM 翻译后破坏的占位符格式
 *
 * 修复模式：
 * 1. 标签占位符中间插入空格：<__ T3>、<__ T4 9>
 * 2. 原子占位符花括号丢失或插入空格：{__A13}}、{{ __A13 }}
 * 3. 相邻占位符粘连
 * 4. HTML 实体转义的占位符：&lt;__T16&gt;
 * 5. 全角花括号
 *
 * @param {string} text
 * @param {Map<string, any>} placeholderMap
 * @returns {string}
 * @private
 */
function normalizePlaceholders(text, placeholderMap) {
  let result = text;

  // 阶段0a: 还原 HTML 实体转义的尖括号
  result = result.replace(/&lt;(\/?\s*__\s*T\s*\d)/gi, '<$1');
  result = result.replace(/(__\s*T\s*\d[\s\d]*)&gt;/gi, '$1>');

  // 阶段0b: 全角花括号转半角
  result = result.replace(/[\uff5b]/g, '{');
  result = result.replace(/[\uff5d]/g, '}');

  // 阶段0c: 花括号内丢失前缀（如 {{14}} → {{__A14}}）
  result = result.replace(/\{\{(\d+)\}\}/g, (match, num) => {
    for (const prefix of ['A', 'E', 'R']) {
      const key = `{{__${prefix}${num}}}`;
      if (placeholderMap.has(key)) return key;
    }
    return '<br>';
  });

  // 阶段1: TAG 占位符空格归一化
  result = result.replace(
    /<(\/?)\s*_?_\s*T\s*(\d[\s\d]*)>/g,
    (match, slash, digits) => `<${slash}__T${digits.replace(/\s+/g, '')}>`
  );

  // 阶段2: ATOM/ENT/TERM 占位符花括号归一化
  result = result.replace(
    /\{\{?\{?\s*_?_\s*([AER])\s*(\d[\s\d]*?)\s*\}\}?\}?/g,
    (match, typeChar, digits) => {
      const normalizedDigits = digits.replace(/\s+/g, '');
      return `{{__${typeChar}${normalizedDigits}}}`;
    }
  );

  return result;
}

/**
 * 转义正则表达式特殊字符
 * @param {string} string
 * @returns {string}
 * @private
 */
function escapeRegExp(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * 转义 HTML 属性值
 * @param {string} value
 * @returns {string}
 * @private
 */
function escapeHtmlAttr(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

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
class LRUCache {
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

/**
 * @file batch-queue.js
 * @description 自定义批量翻译队列：并发控制 + LRU 缓存 + 贪心分批。
 *              不依赖 p-queue，使用原生 Promise + 简单的运行计数实现并发限制。
 */


/**
 * 翻译批量请求队列管理器
 */
class TranslationBatchQueue {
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

/**
 * @file style-injector.js
 * @description 原生 CSS 注入（替代 html-translator 中的 goober 依赖）。
 *              支持自定义样式配置，用户可通过 options.style 精确控制译文外观。
 */

/**
 * 默认样式配置
 * 用户可通过 translate(html, api, { style: {...} }) 覆盖任意字段
 */
const DEFAULT_STYLE_CONFIG = {
  /** 译文文字样式 */
  target: {
    color: '#0066cc',
    fontSize: 'inherit',
    fontWeight: 'normal',
    fontStyle: 'normal',
    backgroundColor: 'rgba(0, 102, 204, 0.06)',
    padding: '2px 6px',
    borderRadius: '3px',
    textDecoration: 'none'
  },
  /** 分隔符样式 */
  separator: {
    display: 'block',
    height: '1px',
    backgroundColor: '#d0d7de',
    margin: '6px 0',
    borderStyle: 'none',
    borderWidth: '0'
  },
  /** 译文容器（kt-target-wrapper）样式 */
  wrapper: {
    margin: '6px 0',
    padding: '0'
  },
  /** 原文样式（通常不需要自定义） */
  source: {
    color: 'inherit',
    fontSize: 'inherit',
    fontWeight: 'inherit'
  },
  /** 自定义 CSS（优先级最高，会追加到生成的 CSS 末尾） */
  customCSS: ''
};

/**
 * 深度合并两个对象（用于合并用户样式配置与默认配置）
 * @param {Object} defaults
 * @param {Object} overrides
 * @returns {Object}
 */
function mergeConfig(defaults, overrides) {
  if (!overrides) return defaults;
  const result = { ...defaults };
  for (const key of Object.keys(overrides)) {
    if (
      overrides[key] &&
      typeof overrides[key] === 'object' &&
      !Array.isArray(overrides[key]) &&
      defaults[key] &&
      typeof defaults[key] === 'object'
    ) {
      result[key] = mergeConfig(defaults[key], overrides[key]);
    } else {
      result[key] = overrides[key];
    }
  }
  return result;
}

/**
 * 合并用户样式配置与默认配置
 * @param {Object} [userConfig]
 * @returns {Object}
 */
function mergeStyleConfig(userConfig) {
  return mergeConfig(DEFAULT_STYLE_CONFIG, userConfig);
}

/**
 * 将样式对象转换为 CSS 声明字符串
 * @param {Object} styleObj
 * @returns {string}
 */
function styleObjToCSS(styleObj) {
  return Object.entries(styleObj)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([prop, value]) => {
      // camelCase → kebab-case
      const cssProp = prop.replace(/[A-Z]/g, m => '-' + m.toLowerCase());
      return `  ${cssProp}: ${value};`;
    })
    .join('\n');
}

/**
 * 根据样式配置生成完整的 CSS 字符串
 * @param {Object} [userConfig] - 用户自定义样式配置
 * @returns {string}
 */
function generateTranslationCSS(userConfig) {
  const config = mergeStyleConfig(userConfig);

  let css = '';

  // 译文容器
  if (config.wrapper && Object.keys(config.wrapper).length > 0) {
    css += `.kt-target-wrapper {\n${styleObjToCSS(config.wrapper)}\n}\n`;
  }

  // 原文
  if (config.source && Object.keys(config.source).length > 0) {
    css += `.kt-source {\n${styleObjToCSS(config.source)}\n}\n`;
  }

  // 译文
  if (config.target && Object.keys(config.target).length > 0) {
    css += `.kt-target {\n${styleObjToCSS(config.target)}\n}\n`;
  }

  // 分隔符
  if (config.separator && Object.keys(config.separator).length > 0) {
    css += `.kt-separator {\n${styleObjToCSS(config.separator)}\n}\n`;
  }

  // 翻译单元基础样式
  css += `.kt-trans-unit {\n  margin: 8px 0;\n  padding: 4px 0;\n  line-height: 1.6;\n}\n`;

  // 三态切换（不可自定义，保证功能正常）
  css += `[data-kt-mode="original"] .kt-target,
[data-kt-mode="original"] .kt-target-wrapper,
[data-kt-mode="original"] .kt-separator { display: none !important; }

[data-kt-mode="translated"] .kt-source,
[data-kt-mode="translated"] .kt-separator { display: none !important; }
`;

  // 用户自定义 CSS（优先级最高）
  if (config.customCSS) {
    css += '\n/* User custom CSS */\n' + config.customCSS + '\n';
  }

  return css;
}

/** @type {boolean} */
let _stylesInjected = false;

/**
 * 注入翻译相关的 CSS 样式到 document.head 或指定容器
 *
 * @param {HTMLElement|ShadowRoot} [target] - 目标容器元素或 ShadowRoot
 * @param {Object} [styleConfig] - 自定义样式配置
 * @returns {string} 注入的 CSS 文本
 */
function injectTranslationStyles(target, styleConfig) {
  const css = generateTranslationCSS(styleConfig);

  // 浏览器环境：注入到 document.head 或 target 容器
  if (typeof document !== 'undefined') {
    // 如果提供了自定义配置，每次都创建新的 style 元素（支持运行时修改）
    // 如果没有自定义配置且已注入过，跳过
    if (!styleConfig && _stylesInjected && !target) {
      return css;
    }

    const styleElement = document.createElement('style');
    styleElement.setAttribute('data-mail-translator', 'true');
    styleElement.textContent = css;

    if (target && typeof target.appendChild === 'function') {
      target.appendChild(styleElement);
    } else if (document.head) {
      document.head.appendChild(styleElement);
    }
  }

  if (!styleConfig) {
    _stylesInjected = true;
  }

  return css;
}

/**
 * 获取原始 CSS 文本（用于自定义注入场景）
 * @param {Object} [styleConfig]
 * @returns {string}
 */
function getTranslationCSSText(styleConfig) {
  return generateTranslationCSS(styleConfig);
}

/**
 * 生成内联 <style> 标签字符串（用于将样式嵌入到 HTML 输出中）
 * @param {Object} [styleConfig]
 * @returns {string}
 */
function getInlineStyleTag(styleConfig) {
  const css = generateTranslationCSS(styleConfig);
  return `<style data-mail-translator="true">\n${css}\n</style>`;
}

/**
 * @file mode-manager.js
 * @description 翻译结果管理器：三态切换、元数据访问、沉浸式双语 HTML 构建。
 *              支持自定义译文样式，getHTML('bilingual') 返回自包含的 HTML（含内联样式）。
 */


/**
 * 翻译结果管理器
 * 支持三态切换、自定义样式和数据访问
 */
class TranslationResult {
  /**
   * @param {string} originalHTML - 原始 HTML
   * @param {string} translatedHTML - 翻译后的 HTML
   * @param {string} bilingualHTML - 双语对照 HTML
   * @param {Object} metadata - 翻译元数据
   * @param {Object} [styleConfig] - 自定义样式配置
   */
  constructor(originalHTML, translatedHTML, bilingualHTML, metadata, styleConfig) {
    this.originalHTML = originalHTML;
    this.translatedHTML = translatedHTML;
    this._bilingualHTML = bilingualHTML;
    this.metadata = metadata;
    /** @type {'original' | 'bilingual' | 'translated'} */
    this.currentMode = 'bilingual';
    /** @type {Object} 样式配置 */
    this._styleConfig = styleConfig || null;

    // 浏览器环境下自动注入默认样式
    if (typeof document !== 'undefined') {
      try {
        injectTranslationStyles(null, this._styleConfig);
      } catch (_err) {
        // 注入失败不影响核心功能
      }
    }
  }

  /**
   * 获取指定模式的 HTML
   * - bilingual 模式返回自包含 HTML（含内联 <style> 标签）
   * - original / translated 模式返回纯 HTML
   *
   * @param {'original' | 'bilingual' | 'translated'} mode
   * @returns {string}
   */
  getHTML(mode) {
    const targetMode = mode || this.currentMode;
    switch (targetMode) {
      case 'original':
        return this.originalHTML;
      case 'translated':
        return this.translatedHTML;
      case 'bilingual':
        return this._getBilingualWithStyles();
      default:
        console.warn(`Unknown mode: ${mode}, fallback to bilingual`);
        return this._getBilingualWithStyles();
    }
  }

  /**
   * 获取带内联样式的双语 HTML（自包含）
   * @returns {string}
   * @private
   */
  _getBilingualWithStyles() {
    const styleTag = getInlineStyleTag(this._styleConfig);
    return styleTag + '\n' + this._bilingualHTML;
  }

  /**
   * 获取不带内联样式的双语 HTML（原始内容）
   * 适用于已通过 injectTranslationStyles() 注入样式的场景
   * @returns {string}
   */
  getBilingualHTMLRaw() {
    return this._bilingualHTML;
  }

  /**
   * 设置当前模式并返回对应 HTML
   * @param {'original' | 'bilingual' | 'translated'} mode
   * @returns {string}
   */
  setMode(mode) {
    if (!['original', 'bilingual', 'translated'].includes(mode)) {
      console.warn(`Invalid mode: ${mode}, keeping current mode`);
      return this.getHTML(this.currentMode);
    }
    this.currentMode = mode;
    return this.getHTML(mode);
  }

  /**
   * 获取当前模式
   * @returns {'original' | 'bilingual' | 'translated'}
   */
  getCurrentMode() {
    return this.currentMode;
  }

  /**
   * 获取翻译元数据
   * @returns {Object}
   */
  getMetadata() {
    return this.metadata;
  }

  /**
   * 获取当前样式配置
   * @returns {Object}
   */
  getStyle() {
    return mergeStyleConfig(this._styleConfig);
  }

  /**
   * 更新样式配置（运行时修改）
   * 下次调用 getHTML('bilingual') 将使用新样式
   *
   * @param {Object} styleConfig - 新的样式配置（会与默认配置合并）
   * @returns {string} 更新后的双语 HTML（含内联样式）
   */
  setStyle(styleConfig) {
    this._styleConfig = styleConfig || null;
    // 浏览器环境下重新注入样式
    if (typeof document !== 'undefined') {
      try {
        injectTranslationStyles(null, this._styleConfig);
      } catch (_err) {
        // 注入失败不影响核心功能
      }
    }
    return this.getHTML('bilingual');
  }

  /**
   * 获取当前样式生成的 CSS 文本
   * @returns {string}
   */
  getCSS() {
    return generateTranslationCSS(this._styleConfig);
  }

  /**
   * 销毁实例，释放资源
   */
  destroy() {
    this.originalHTML = null;
    this.translatedHTML = null;
    this._bilingualHTML = null;
    this.metadata = null;
    this._styleConfig = null;
  }
}

/**
 * 构建单个元素的沉浸式双语 HTML
 * 将译文以 wrapper 形式嵌入到原文元素内部
 *
 * @param {string} originalInnerHTML
 * @param {string} translatedInnerHTML
 * @param {string} tagName - 原始元素标签名
 * @returns {string}
 */
function buildElementBilingualHTML(originalInnerHTML, translatedInnerHTML, tagName) {
  if (!originalInnerHTML || !translatedInnerHTML) {
    return originalInnerHTML || translatedInnerHTML || '';
  }
  // 沉浸式结构：原文保留 + 译文以 kt-target-wrapper 嵌入末尾
  // 使用 div 作为分隔符（比 br 更容易自定义样式：高度、颜色、边框等）
  return `${originalInnerHTML}<div class="kt-target-wrapper">` +
    `<div class="kt-separator"></div>` +
    `<span class="kt-target">${translatedInnerHTML}</span>` +
    `</div>`;
}

/**
 * 构建整段双语对照 HTML（降级用）
 *
 * @param {string} originalHTML
 * @param {string} translatedHTML
 * @returns {string}
 */
function buildBilingualHTML(originalHTML, translatedHTML) {
  if (!originalHTML || !translatedHTML) {
    return originalHTML || translatedHTML || '';
  }
  return `<div class="kt-trans-unit" data-kt-mode="bilingual">` +
    `<div class="kt-source">${originalHTML}</div>` +
    `<div class="kt-separator"></div>` +
    `<div class="kt-target">${translatedHTML}</div>` +
    `</div>`;
}

/**
 * @file translate.js
 * @description 核心翻译入口函数 translate(html, transApi, options)。
 *              采用 DOM patching 方式：在原始 DOM 上替换文本后序列化整个 DOM，
 *              构建原文/双语/译文三种模式的 HTML。
 *              API 与 html-translator 完全一致。
 */


// 全局批量翻译队列实例（单例）
// 用户可通过 translate() 的 options.batch 传入配置，或直接调用 globalBatchQueue.setBatchOptions()
const globalBatchQueue = new TranslationBatchQueue();

/**
 * 核心翻译入口函数
 *
 * @param {string} html - 待翻译的原始 HTML 字符串
 * @param {import('./types.js').TransApi} transApi - 翻译 API 适配器对象
 * @param {import('./types.js').TranslateOptions} [options] - 翻译选项
 * @returns {Promise<TranslationResult>}
 */
async function translate(html, transApi, options = {}) {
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

/**
 * @file src/builtin-apis.js
 * @description 内置翻译 API 适配器集合。
 *
 * 所有适配器都遵循 mail-translator 的 TransApi 接口：
 *   { name: string, async translate(texts: string[], options: {sourceLang, targetLang, ...}) => string[] }
 *
 * 包含两类适配器：
 *
 * A. 传统翻译 API（无需 API Key，浏览器直接调用）：
 *   1. Microsoft Edge Translate
 *   2. Tencent Transmart
 *
 * B. 大模型翻译 API（需 API Key，OpenAI 兼容格式）：
 *   3. 智谱 GLM-4-Flash          — 永久免费，无限调用，128K 上下文
 *   4. 讯飞星火 Spark Lite         — 永久免费，无限 Token
 *   5. 火山引擎豆包 Doubao Lite    — 每日 200 万 Tokens 刷新
 *   6. 阿里云百炼 Qwen-Turbo       — 每月 100 万 Tokens 永久免费
 *   7. DeepSeek V4-Flash           — 500 万+ Tokens 永久有效
 *   8. 百度千帆 ERNIE-Lite         — 永久免费，QPS 限速
 *   9. 腾讯云混元 Hunyuan-Lite     — 永久免费，不限 Token
 */

// ============ 公共常量与语言映射 ============

const DEFAULT_UA =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36';

/** 腾讯 Transmart 语言映射 */
function tencentMap(code) {
  const m = { auto: 'auto', 'zh-CN': 'zh', 'zh-TW': 'zh', fi: 'fil' };
  return m[code] || code;
}

/** 微软语言映射 */
function msMap(code) {
  if (code === 'auto') return '';
  if (code === 'zh-CN') return 'zh-Hans';
  if (code === 'zh-TW') return 'zh-Hant';
  return code;
}

// ============ 1. Microsoft Edge Translate ============

let _msToken = null;
let _msTokenExpire = 0;

async function getMsToken() {
  // JWT Token 缓存 5 分钟
  const now = Date.now();
  if (_msToken && now < _msTokenExpire) {
    return _msToken;
  }
  const res = await fetch('https://edge.microsoft.com/translate/auth');
  if (!res.ok) {
    throw new Error(`Microsoft auth HTTP ${res.status}`);
  }
  _msToken = await res.text();
  _msTokenExpire = now + 5 * 60 * 1000;
  return _msToken;
}

const microsoftTransApi = {
  name: 'Microsoft Edge Translate',
  async translate(texts, options) {
    const from = msMap(options.sourceLang || 'auto');
    const to = msMap(options.targetLang || 'zh-CN');

    const token = await getMsToken();
    const params = new URLSearchParams({ 'api-version': '3.0' });
    if (from) params.set('from', from);
    params.set('to', to);
    const url = `https://api-edge.cognitive.microsofttranslator.com/translate?${params}`;

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(texts.map(text => ({ Text: text })))
    });
    if (!res.ok) {
      throw new Error(`Microsoft Translate HTTP ${res.status}`);
    }
    const data = await res.json();
    // 真批量：每段返回一个 translations 数组
    return data.map(item =>
      (item.translations || []).map(tr => tr.text).join('')
    );
  }
};

// ============ 2. Tencent Transmart ============

const tencentTransApi = {
  name: 'Tencent Transmart',
  async translate(texts, options) {
    const from = tencentMap(options.sourceLang || 'auto');
    const to = tencentMap(options.targetLang || 'zh-CN');

    const body = {
      header: {
        fn: 'auto_translation',
        client_key: 'browser-chrome-110.0.0-Mac OS-df4bd4c5-a65d-44b2-a40f-42f34f3535f2-1677486696487'
      },
      type: 'plain',
      model_category: 'normal',
      source: { text_list: texts, lang: from },
      target: { lang: to }
    };

    const res = await fetch('https://transmart.qq.com/api/imt', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': DEFAULT_UA,
        Referer: 'https://transmart.qq.com/zh-CN/index'
      },
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      throw new Error(`Tencent Transmart HTTP ${res.status}`);
    }
    const data = await res.json();
    // 真批量：auto_translation 数组与输入一一对应
    return (data.auto_translation || []).map(t => t);
  }
};

// ============ 3. 通用 OpenAI 兼容 LLM 翻译适配器 ============

/**
 * 构建翻译系统提示词
 * @param {string} sourceLang - 源语言
 * @param {string} targetLang - 目标语言
 * @param {Object} [options] - 额外选项
 * @param {Map<string, string>} [options.glossary] - 术语表
 * @returns {string}
 */
function buildTranslationSystemPrompt(sourceLang, targetLang, options = {}) {
  const lines = [
    `You are a professional translator. Translate the following texts from ${sourceLang === 'auto' ? 'the source language (auto-detect)' : sourceLang} to ${targetLang}.`,
    'Rules:',
    '- Return a JSON array of translated strings, one for each input text.',
    '- Preserve any placeholders (e.g. __T0, __A1, __E2) exactly as they appear.',
    '- Keep HTML entities and inline tags intact.',
    '- Do not add explanations or extra text outside the JSON array.',
    '- If a text is empty or untranslatable, return it as-is.',
  ];

  if (options.glossary && options.glossary.size > 0) {
    lines.push('- Use the following glossary for consistent terminology:');
    for (const [src, tgt] of options.glossary) {
      lines.push(`  "${src}" → "${tgt}"`);
    }
  }

  return lines.join('\n');
}

/**
 * 解析 LLM 返回的文本为字符串数组。
 * 支持直接 JSON 数组、Markdown 代码块包裹的 JSON、以及纯文本回退。
 * @param {string} raw - LLM 返回的原始文本
 * @param {number} expectedLength - 期望的数组长度
 * @returns {string[]}
 */
function parseLLMTranslationResponse(raw, expectedLength) {
  if (!raw || typeof raw !== 'string') {
    throw new Error('LLM returned empty response');
  }

  // 尝试直接解析 JSON
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map(item => String(item));
    }
  } catch (_) { /* fall through */ }

  // 尝试提取 Markdown 代码块中的 JSON
  const codeBlockMatch = raw.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
  if (codeBlockMatch) {
    try {
      const parsed = JSON.parse(codeBlockMatch[1].trim());
      if (Array.isArray(parsed)) {
        return parsed.map(item => String(item));
      }
    } catch (_) { /* fall through */ }
  }

  // 尝试提取文本中的 JSON 数组
  const arrayMatch = raw.match(/\[[\s\S]*\]/);
  if (arrayMatch) {
    try {
      const parsed = JSON.parse(arrayMatch[0]);
      if (Array.isArray(parsed)) {
        return parsed.map(item => String(item));
      }
    } catch (_) { /* fall through */ }
  }

  // 回退：如果只有一条文本，整段作为翻译结果
  if (expectedLength === 1) {
    return [raw.trim()];
  }

  throw new Error(`Failed to parse LLM response as JSON array: ${raw.slice(0, 200)}`);
}

/**
 * 创建兼容 OpenAI Chat Completions API 的翻译适配器。
 * 适用于所有支持 OpenAI 兼容接口的大模型厂商。
 *
 * @param {Object} config
 * @param {string} config.name - 适配器名称
 * @param {string} config.baseUrl - API 基础地址（不含 /chat/completions）
 * @param {string} config.apiKey - API Key
 * @param {string} config.model - 模型名称/ID
 * @param {Object} [config.extraHeaders] - 额外的请求头
 * @param {Object} [config.extraBody] - 额外的请求体参数
 * @param {number} [config.temperature=0.3] - 温度参数
 * @param {Function} [config.langMap] - 语言代码映射函数
 * @returns {import('./types.js').TransApi & { name: string }}
 */
function createOpenAICompatibleTransApi(config) {
  const {
    name,
    baseUrl,
    apiKey,
    model,
    extraHeaders = {},
    extraBody = {},
    temperature = 0.3,
    langMap = (code) => code
  } = config;

  if (!apiKey) {
    throw new Error(`[${name}] apiKey is required. Please provide your API key.`);
  }

  // 标准化 base URL：确保以 /chat/completions 结尾
  const endpoint = baseUrl.endsWith('/chat/completions')
    ? baseUrl
    : `${baseUrl.replace(/\/+$/, '')}/chat/completions`;

  return {
    name,
    async translate(texts, options = {}) {
      if (!texts || texts.length === 0) return [];

      const sourceLang = langMap(options.sourceLang || 'auto');
      const targetLang = langMap(options.targetLang || 'zh-CN');

      const systemPrompt = buildTranslationSystemPrompt(sourceLang, targetLang, options);

      // 将文本数组以编号列表形式发送，便于模型逐条翻译
      const userContent = texts.map((text, i) => `${i + 1}. ${text}`).join('\n');

      const body = {
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userContent }
        ],
        temperature,
        stream: false,
        ...extraBody
      };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
          ...extraHeaders
        },
        body: JSON.stringify(body)
      });

      if (!res.ok) {
        const errorText = await res.text().catch(() => '');
        throw new Error(`[${name}] HTTP ${res.status}: ${errorText.slice(0, 200)}`);
      }

      const data = await res.json();
      const content = data?.choices?.[0]?.message?.content;
      if (!content) {
        throw new Error(`[${name}] Empty response from model`);
      }

      return parseLLMTranslationResponse(content, texts.length);
    }
  };
}

// ============ 4. 智谱 GLM-4-Flash ============
// 永久免费 | 无限调用 | 128K 上下文 | 30 并发
// 官网: https://open.bigmodel.cn  |  注册: 手机号

/**
 * 创建智谱 GLM-4-Flash 翻译适配器
 * @param {string} apiKey - 智谱 API Key (从 https://open.bigmodel.cn 获取)
 * @param {Object} [overrides] - 可选覆盖参数
 * @param {string} [overrides.model='glm-4-flash'] - 模型名称
 */
function createZhipuTransApi(apiKey, overrides = {}) {
  return createOpenAICompatibleTransApi({
    name: 'Zhipu GLM-4-Flash',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    apiKey,
    model: overrides.model || 'glm-4-flash',
    temperature: 0.3,
    ...overrides
  });
}

// ============ 5. 讯飞星火 Spark Lite ============
// 永久免费 | 无限 Token | 2 QPS
// 官网: https://xinghuo.xfyun.cn  |  注册: 实名认证

/**
 * 创建讯飞星火翻译适配器
 * @param {string} apiKey - 讯飞星火 API Key (从 https://console.xfyun.cn 获取)
 * @param {Object} [overrides] - 可选覆盖参数
 * @param {string} [overrides.model='lite'] - 模型名称: lite(免费) / generalv3.5 / 4.0Ultra
 */
function createSparkTransApi(apiKey, overrides = {}) {
  return createOpenAICompatibleTransApi({
    name: 'iFlytek Spark',
    baseUrl: 'https://spark-api-open.xf-yun.com/v1',
    apiKey,
    model: overrides.model || 'lite',
    temperature: 0.3,
    ...overrides
  });
}

// ============ 6. 火山引擎豆包 Doubao ============
// 每日 200 万 Tokens 刷新 | Lite 模型免费
// 官网: https://console.volcengine.com/ark  |  注册: 实名认证

/**
 * 创建火山引擎豆包翻译适配器
 * @param {string} apiKey - 火山方舟 API Key (从 https://console.volcengine.com/ark 获取)
 * @param {Object} [overrides] - 可选覆盖参数
 * @param {string} overrides.model - 推理接入点 Endpoint ID (ep-xxx 格式，必须提供)
 */
function createDoubaoTransApi(apiKey, overrides = {}) {
  if (!overrides.model) {
    throw new Error('[Doubao] model (Endpoint ID, e.g. ep-xxx) is required. Create an inference endpoint at https://console.volcengine.com/ark');
  }
  return createOpenAICompatibleTransApi({
    name: 'Doubao',
    baseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
    apiKey,
    temperature: 0.3,
    ...overrides
  });
}

// ============ 7. 阿里云百炼 Qwen ============
// Qwen-Turbo 每月 100 万 Tokens 永久免费 | 70+ 模型可选
// 官网: https://bailian.console.aliyun.com  |  注册: 支付宝/淘宝

/**
 * 创建阿里云百炼（通义千问）翻译适配器
 * @param {string} apiKey - 百炼 API Key (从 https://dashscope.console.aliyun.com 获取)
 * @param {Object} [overrides] - 可选覆盖参数
 * @param {string} [overrides.model='qwen-turbo'] - 模型名称: qwen-turbo(永久免费) / qwen-plus / qwen-max
 */
function createQwenTransApi(apiKey, overrides = {}) {
  return createOpenAICompatibleTransApi({
    name: 'Alibaba Qwen',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    apiKey,
    model: overrides.model || 'qwen-turbo',
    temperature: 0.3,
    ...overrides
  });
}

// ============ 8. DeepSeek ============
// 500 万+ Tokens 永久有效 | V4-Flash 轻量推理
// 官网: https://platform.deepseek.com  |  注册: 手机号

/**
 * 创建 DeepSeek 翻译适配器
 * @param {string} apiKey - DeepSeek API Key (从 https://platform.deepseek.com 获取)
 * @param {Object} [overrides] - 可选覆盖参数
 * @param {string} [overrides.model='deepseek-chat'] - 模型名称: deepseek-chat(V3) / deepseek-reasoner(R1)
 */
function createDeepSeekTransApi(apiKey, overrides = {}) {
  return createOpenAICompatibleTransApi({
    name: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com/v1',
    apiKey,
    model: overrides.model || 'deepseek-chat',
    temperature: 0.3,
    ...overrides
  });
}

// ============ 9. 百度千帆 ERNIE ============
// ERNIE-Speed/Lite 永久免费 | QPS 限速 5-50 | 中文理解强
// 官网: https://qianfan.baidubce.com  |  注册: 百度账号 + 实名认证

/**
 * 创建百度千帆翻译适配器
 * @param {string} apiKey - 百度千帆 API Key (从 https://qianfan.baidubce.com 获取)
 * @param {Object} [overrides] - 可选覆盖参数
 * @param {string} [overrides.model='ernie-lite-8k'] - 模型名称: ernie-lite-8k(免费) / ernie-speed-128k(免费) / ernie-4.0-turbo-8k
 */
function createBaiduTransApi(apiKey, overrides = {}) {
  return createOpenAICompatibleTransApi({
    name: 'Baidu ERNIE',
    baseUrl: 'https://qianfan.baidubce.com/v2',
    apiKey,
    model: overrides.model || 'ernie-lite-8k',
    temperature: 0.3,
    ...overrides
  });
}

// ============ 10. 腾讯云混元 Hunyuan ============
// Hunyuan-Lite 永久免费 | 不限 Token 总量 | QPS 限速
// 官网: https://cloud.tencent.com/product/hunyuan  |  注册: 微信/QQ 登录

/**
 * 创建腾讯云混元翻译适配器
 * @param {string} apiKey - 混元 API Key (从 https://console.cloud.tencent.com/hunyuan 获取)
 * @param {Object} [overrides] - 可选覆盖参数
 * @param {string} [overrides.model='hunyuan-lite'] - 模型名称: hunyuan-lite(免费) / hunyuan-turbo / hunyuan-t1
 */
function createHunyuanTransApi(apiKey, overrides = {}) {
  return createOpenAICompatibleTransApi({
    name: 'Tencent Hunyuan',
    baseUrl: 'https://api.hunyuan.cloud.tencent.com/v1',
    apiKey,
    model: overrides.model || 'hunyuan-lite',
    temperature: 0.3,
    ...overrides
  });
}

// ============ 统一注册表 ============

/** 无需 API Key 的内置翻译服务 */
const BUILTIN_TRANSLATOR_APIS = [
  microsoftTransApi,
  tencentTransApi
];

const BUILTIN_API_MAP = BUILTIN_TRANSLATOR_APIS.reduce((acc, api) => {
  acc[api.name] = api;
  return acc;
}, {});

/**
 * LLM 翻译适配器工厂集合。
 * 用户可通过工厂函数传入自己的 API Key 创建适配器实例。
 *
 * @example
 *   const zhipuApi = createZhipuTransApi('your-api-key');
 *   const result = await translate(html, zhipuApi, { targetLang: 'zh-CN' });
 */
const LLM_API_FACTORIES = {
  'Zhipu GLM-4-Flash': createZhipuTransApi,
  'iFlytek Spark': createSparkTransApi,
  'Doubao': createDoubaoTransApi,
  'Alibaba Qwen': createQwenTransApi,
  'DeepSeek': createDeepSeekTransApi,
  'Baidu ERNIE': createBaiduTransApi,
  'Tencent Hunyuan': createHunyuanTransApi
};

/**
 * @file index.js
 * @description mail-translator 公开 API 入口。
 *              与 html-translator 的公开 API 保持完全一致：
 *                - translate(html, transApi, options) → TranslationResult
 *                - TranslationResult.getHTML(mode) / setMode(mode) / getMetadata() / destroy()
 *
 * 同时导出底层模块以便高级用户自定义组合使用。
 */


/**
 * 手动初始化 Node.js ESM 环境下的 jsdom。
 * 浏览器、Node.js CJS、Jest 环境下无需调用此函数。
 *
 * @param {Object} [options]
 * @param {Object} [options.jsdom] - jsdom 模块对象
 */
function init(options) {
  init$1(options);
  init$2(options);
}

exports.BUILTIN_API_MAP = BUILTIN_API_MAP;
exports.BUILTIN_TRANSLATOR_APIS = BUILTIN_TRANSLATOR_APIS;
exports.DEFAULT_STYLE_CONFIG = DEFAULT_STYLE_CONFIG;
exports.LLM_API_FACTORIES = LLM_API_FACTORIES;
exports.LRUCache = LRUCache;
exports.NODE_CATEGORIES = NODE_CATEGORIES;
exports.PLACEHOLDER_PREFIXES = PLACEHOLDER_PREFIXES;
exports.PlaceholderManager = PlaceholderManager;
exports.TranslationBatchQueue = TranslationBatchQueue;
exports.TranslationResult = TranslationResult;
exports.buildBilingualHTML = buildBilingualHTML;
exports.buildElementBilingualHTML = buildElementBilingualHTML;
exports.createBaiduTransApi = createBaiduTransApi;
exports.createDeepSeekTransApi = createDeepSeekTransApi;
exports.createDoubaoTransApi = createDoubaoTransApi;
exports.createHunyuanTransApi = createHunyuanTransApi;
exports.createOpenAICompatibleTransApi = createOpenAICompatibleTransApi;
exports.createQwenTransApi = createQwenTransApi;
exports.createSparkTransApi = createSparkTransApi;
exports.createZhipuTransApi = createZhipuTransApi;
exports.extractTranslatableElements = extractTranslatableElements;
exports.extractTranslationUnits = extractTranslationUnits;
exports.generateTranslationCSS = generateTranslationCSS;
exports.getInlineStyleTag = getInlineStyleTag;
exports.getTranslationCSSText = getTranslationCSSText;
exports.globalBatchQueue = globalBatchQueue;
exports.init = init;
exports.injectTranslationStyles = injectTranslationStyles;
exports.mergeStyleConfig = mergeStyleConfig;
exports.microsoftTransApi = microsoftTransApi;
exports.parseToDocument = parseToDocument;
exports.restoreTranslation = restoreTranslation;
exports.sanitizeForDOM = sanitizeForDOM;
exports.sanitizeInput = sanitizeInput;
exports.sanitizeOutput = sanitizeOutput;
exports.tencentTransApi = tencentTransApi;
exports.translate = translate;
//# sourceMappingURL=index.cjs.map
