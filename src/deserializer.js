/**
 * @file deserializer.js
 * @description 将译文 + 占位符映射还原为原始 DOM 结构。
 *              采用自底向上策略，从最深层嵌套开始逐层恢复原始标签。
 *              API 与 html-translator 完全一致：restoreTranslation(translatedText, placeholderMap)
 */

import { PLACEHOLDER_PREFIXES } from './types.js';

/**
 * 将译文和占位符映射还原为原始 DOM 结构
 *
 * @param {string} translatedText - 翻译后的文本（含占位符）
 * @param {Map<string, any>} placeholderMap - 占位符 ID 到原始内容的映射
 * @returns {string} 还原后的 HTML 字符串
 */
export function restoreTranslation(translatedText, placeholderMap) {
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
    const closeTagRegex = new RegExp(`</${escapeRegExp(id)}>`, 'g');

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
