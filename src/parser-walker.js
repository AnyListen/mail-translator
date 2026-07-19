/**
 * @file parser-walker.js
 * @description HTML 解析与可翻译叶子块元素提取。
 *              逻辑与 html-translator 保持一致，DOM 操作通过 dom-environment.js 抽象层，
 *              浏览器使用原生 DOMParser，Node.js 使用 jsdom。
 */

import {
  parseToDocument,
  getEffectiveRoot,
  createElement,
  isFragmentHTML,
  containsHTMLElements,
  ELEMENT_NODE,
  TEXT_NODE,
  init
} from './dom-environment.js';
import { NODE_CATEGORIES } from './types.js';
import { PlaceholderManager } from './serializer.js';

export { parseToDocument, init };

/**
 * 提取可翻译的叶子块元素列表
 * 每个元素代表一个独立的翻译单元
 *
 * @param {Document} document
 * @returns {{element: Element, text: string, serialized: string, placeholderMap: Map}[]}
 */
export function extractTranslatableElements(document) {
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
export function extractTranslationUnits(document) {
  const elements = extractTranslatableElements(document);
  return elements.map((item, index) => ({
    id: `unit_${index + 1}`,
    text: item.text,
    placeholderMap: new Map(),
    nodes: [item.element],
    element: item.element
  }));
}
