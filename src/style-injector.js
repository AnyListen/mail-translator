/**
 * @file style-injector.js
 * @description 原生 CSS 注入（替代 html-translator 中的 goober 依赖）。
 *              支持自定义样式配置，用户可通过 options.style 精确控制译文外观。
 */

/**
 * 默认样式配置
 * 用户可通过 translate(html, api, { style: {...} }) 覆盖任意字段
 */
export const DEFAULT_STYLE_CONFIG = {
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
export function mergeStyleConfig(userConfig) {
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
export function generateTranslationCSS(userConfig) {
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
export function injectTranslationStyles(target, styleConfig) {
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
export function getTranslationCSSText(styleConfig) {
  return generateTranslationCSS(styleConfig);
}

/**
 * 生成内联 <style> 标签字符串（用于将样式嵌入到 HTML 输出中）
 * @param {Object} [styleConfig]
 * @returns {string}
 */
export function getInlineStyleTag(styleConfig) {
  const css = generateTranslationCSS(styleConfig);
  return `<style data-mail-translator="true">\n${css}\n</style>`;
}

/**
 * 重置注入状态（主要用于测试场景）
 */
export function _resetStyleState() {
  _stylesInjected = false;
}
