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
export const NODE_CATEGORIES = {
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
export const PLACEHOLDER_PREFIXES = {
  /** 标签占位符前缀 */
  TAG: '__T',
  /** 原子元素占位符前缀 */
  ATOM: '__A',
  /** HTML 实体占位符前缀 */
  ENT: '__E',
  /** 术语占位符前缀 */
  TERM: '__R'
};
