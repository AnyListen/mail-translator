/**
 * @file index.js
 * @description mail-translator 公开 API 入口。
 *              与 html-translator 的公开 API 保持完全一致：
 *                - translate(html, transApi, options) → TranslationResult
 *                - TranslationResult.getHTML(mode) / setMode(mode) / getMetadata() / destroy()
 *
 * 同时导出底层模块以便高级用户自定义组合使用。
 */

import { translate, globalBatchQueue } from './translate.js';
import { TranslationResult, buildBilingualHTML, buildElementBilingualHTML } from './mode-manager.js';
import {
  injectTranslationStyles,
  getTranslationCSSText,
  generateTranslationCSS,
  getInlineStyleTag,
  mergeStyleConfig,
  DEFAULT_STYLE_CONFIG
} from './style-injector.js';
import {
  sanitizeInput,
  sanitizeOutput,
  sanitizeForDOM,
  init as initSanitizer
} from './sanitizer.js';
import {
  parseToDocument,
  extractTranslatableElements,
  extractTranslationUnits,
  init as initDOM
} from './parser-walker.js';
import { PlaceholderManager } from './serializer.js';
import { restoreTranslation } from './deserializer.js';
import { TranslationBatchQueue } from './batch-queue.js';
import { LRUCache } from './lru-cache.js';
import { NODE_CATEGORIES, PLACEHOLDER_PREFIXES } from './types.js';
import {
  microsoftTransApi,
  tencentTransApi,
  BUILTIN_TRANSLATOR_APIS,
  BUILTIN_API_MAP,
  createOpenAICompatibleTransApi,
  createZhipuTransApi,
  createSparkTransApi,
  createDoubaoTransApi,
  createQwenTransApi,
  createDeepSeekTransApi,
  createBaiduTransApi,
  createHunyuanTransApi,
  LLM_API_FACTORIES
} from './builtin-apis.js';

// 重新导出所有公开 API
export {
  translate,
  globalBatchQueue,
  TranslationResult,
  buildBilingualHTML,
  buildElementBilingualHTML,
  injectTranslationStyles,
  getTranslationCSSText,
  generateTranslationCSS,
  getInlineStyleTag,
  mergeStyleConfig,
  DEFAULT_STYLE_CONFIG,
  sanitizeInput,
  sanitizeOutput,
  sanitizeForDOM,
  parseToDocument,
  extractTranslatableElements,
  extractTranslationUnits,
  PlaceholderManager,
  restoreTranslation,
  TranslationBatchQueue,
  LRUCache,
  NODE_CATEGORIES,
  PLACEHOLDER_PREFIXES,
  microsoftTransApi,
  tencentTransApi,
  BUILTIN_TRANSLATOR_APIS,
  BUILTIN_API_MAP,
  createOpenAICompatibleTransApi,
  createZhipuTransApi,
  createSparkTransApi,
  createDoubaoTransApi,
  createQwenTransApi,
  createDeepSeekTransApi,
  createBaiduTransApi,
  createHunyuanTransApi,
  LLM_API_FACTORIES
};

/**
 * 手动初始化 Node.js ESM 环境下的 jsdom。
 * 浏览器、Node.js CJS、Jest 环境下无需调用此函数。
 *
 * @param {Object} [options]
 * @param {Object} [options.jsdom] - jsdom 模块对象
 */
export function init(options) {
  initDOM(options);
  initSanitizer(options);
}
