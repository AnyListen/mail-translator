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
export function createOpenAICompatibleTransApi(config) {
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
export function createZhipuTransApi(apiKey, overrides = {}) {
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
export function createSparkTransApi(apiKey, overrides = {}) {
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
export function createDoubaoTransApi(apiKey, overrides = {}) {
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
export function createQwenTransApi(apiKey, overrides = {}) {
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
export function createDeepSeekTransApi(apiKey, overrides = {}) {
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
export function createBaiduTransApi(apiKey, overrides = {}) {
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
export function createHunyuanTransApi(apiKey, overrides = {}) {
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
export const BUILTIN_TRANSLATOR_APIS = [
  microsoftTransApi,
  tencentTransApi
];

export const BUILTIN_API_MAP = BUILTIN_TRANSLATOR_APIS.reduce((acc, api) => {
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
export const LLM_API_FACTORIES = {
  'Zhipu GLM-4-Flash': createZhipuTransApi,
  'iFlytek Spark': createSparkTransApi,
  'Doubao': createDoubaoTransApi,
  'Alibaba Qwen': createQwenTransApi,
  'DeepSeek': createDeepSeekTransApi,
  'Baidu ERNIE': createBaiduTransApi,
  'Tencent Hunyuan': createHunyuanTransApi
};
