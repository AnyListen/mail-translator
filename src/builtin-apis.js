/**
 * @file src/builtin-apis.js
 * @description 内置翻译 API 适配器集合，借鉴 kiss-translator 的实现。
 *
 * 所有适配器都遵循 mail-translator 的 TransApi 接口：
 *   { async translate(texts: string[], options: {sourceLang, targetLang, ...}) => string[] }
 *
 * 仅包含可直接在浏览器中调用（无需 API Key、无需 CORS 代理）的翻译服务：
 *   1. Microsoft Edge Translate (api-edge.cognitive.microsofttranslator.com)
 *   2. Tencent Transmart (transmart.qq.com)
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

export const microsoftTransApi = {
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

export const tencentTransApi = {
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

// ============ 统一注册表 ============

export const BUILTIN_TRANSLATOR_APIS = [
  microsoftTransApi,
  tencentTransApi
];

export const BUILTIN_API_MAP = BUILTIN_TRANSLATOR_APIS.reduce((acc, api) => {
  acc[api.name] = api;
  return acc;
}, {});
