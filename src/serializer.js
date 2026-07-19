/**
 * @file serializer.js
 * @description 占位符管理器：将 DOM 节点序列化为带占位符的纯文本。
 *              与 html-translator API 一致：占位符格式 {{__A1}}、<__T1>content</__T1>
 */

import { PLACEHOLDER_PREFIXES } from './types.js';
import { ELEMENT_NODE, TEXT_NODE } from './dom-environment.js';

/**
 * 占位符管理器
 * 负责生成唯一占位符 ID 并维护占位符到原始内容的映射
 */
export class PlaceholderManager {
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
