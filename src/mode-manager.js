/**
 * @file mode-manager.js
 * @description 翻译结果管理器：三态切换、元数据访问、沉浸式双语 HTML 构建。
 *              支持自定义译文样式，getHTML('bilingual') 返回自包含的 HTML（含内联样式）。
 */

import {
  injectTranslationStyles,
  getInlineStyleTag,
  generateTranslationCSS,
  mergeStyleConfig,
  DEFAULT_STYLE_CONFIG
} from './style-injector.js';

/**
 * 翻译结果管理器
 * 支持三态切换、自定义样式和数据访问
 */
export class TranslationResult {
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
export function buildElementBilingualHTML(originalInnerHTML, translatedInnerHTML, tagName) {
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
export function buildBilingualHTML(originalHTML, translatedHTML) {
  if (!originalHTML || !translatedHTML) {
    return originalHTML || translatedHTML || '';
  }
  return `<div class="kt-trans-unit" data-kt-mode="bilingual">` +
    `<div class="kt-source">${originalHTML}</div>` +
    `<div class="kt-separator"></div>` +
    `<div class="kt-target">${translatedHTML}</div>` +
    `</div>`;
}

export { DEFAULT_STYLE_CONFIG };
