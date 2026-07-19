/**
 * mail-translator 核心模块单元测试
 *
 * 测试策略：
 *   - 在 jsdom 环境下运行（jest-environment-jsdom 提供 window/document）
 *   - DOMPurify 在 jsdom 环境下可正常工作，无需 mock
 *   - 覆盖：类型常量、序列化、还原、批量队列、三态切换、translate 集成
 */

import {
  parseToDocument,
  extractTranslationUnits,
  extractTranslatableElements
} from './parser-walker.js';
import { PlaceholderManager } from './serializer.js';
import { restoreTranslation } from './deserializer.js';
import { TranslationBatchQueue } from './batch-queue.js';
import { LRUCache } from './lru-cache.js';
import { TranslationResult, buildBilingualHTML, buildElementBilingualHTML } from './mode-manager.js';
import { translate } from './translate.js';
import { NODE_CATEGORIES, PLACEHOLDER_PREFIXES } from './types.js';
import { sanitizeInput, sanitizeOutput } from './sanitizer.js';
import { injectTranslationStyles, getTranslationCSSText } from './style-injector.js';

// ============================================================
// 1. types.js 常量测试
// ============================================================
describe('types.js constants', () => {
  test('NODE_CATEGORIES should contain expected tag sets', () => {
    expect(NODE_CATEGORIES.BLOCK.has('p')).toBe(true);
    expect(NODE_CATEGORIES.BLOCK.has('div')).toBe(true);
    expect(NODE_CATEGORIES.INLINE.has('span')).toBe(true);
    expect(NODE_CATEGORIES.INLINE.has('strong')).toBe(true);
    expect(NODE_CATEGORIES.SKIP.has('script')).toBe(true);
    expect(NODE_CATEGORIES.SKIP.has('style')).toBe(true);
    expect(NODE_CATEGORIES.ATOMIC.has('img')).toBe(true);
    expect(NODE_CATEGORIES.INLINE.has('br')).toBe(true);
  });

  test('PLACEHOLDER_PREFIXES should have correct values', () => {
    expect(PLACEHOLDER_PREFIXES.TAG).toBe('__T');
    expect(PLACEHOLDER_PREFIXES.ATOM).toBe('__A');
    expect(PLACEHOLDER_PREFIXES.ENT).toBe('__E');
    expect(PLACEHOLDER_PREFIXES.TERM).toBe('__R');
  });
});

// ============================================================
// 2. sanitizer.js 测试（jsdom 环境下真实运行 DOMPurify）
// ============================================================
describe('sanitizer', () => {
  test('sanitizeInput should strip script tags', () => {
    const input = '<p>Hello</p><script>alert(1)</script>';
    const result = sanitizeInput(input);
    expect(result).toContain('<p>Hello</p>');
    expect(result).not.toContain('<script>');
    expect(result).not.toContain('alert(1)');
  });

  test('sanitizeInput should strip event handlers', () => {
    const input = '<img src="x.png" onerror="alert(1)" alt="test">';
    const result = sanitizeInput(input);
    expect(result).not.toContain('onerror');
    expect(result).toContain('src="x.png"');
  });

  test('sanitizeOutput should pass through safe HTML', () => {
    const input = '<p>Hello <strong>World</strong></p>';
    const result = sanitizeOutput(input);
    expect(result).toContain('<p>');
    expect(result).toContain('<strong>');
  });

  test('sanitizeInput should return empty string for invalid input', () => {
    expect(sanitizeInput(null)).toBe('');
    expect(sanitizeInput(undefined)).toBe('');
    expect(sanitizeInput('')).toBe('');
  });
});

// ============================================================
// 3. parser-walker.js 测试
// ============================================================
describe('parser-walker', () => {
  test('parseToDocument should create a valid document', () => {
    const doc = parseToDocument('<p>Hello</p>');
    expect(doc).toBeDefined();
    expect(doc.body).toBeDefined();
  });

  test('parseToDocument should handle empty input', () => {
    const doc = parseToDocument('');
    expect(doc).toBeDefined();
  });

  test('extractTranslationUnits should extract text from simple HTML', () => {
    const doc = parseToDocument('<p>Hello World</p>');
    const units = extractTranslationUnits(doc);
    expect(units.length).toBeGreaterThan(0);

    const allText = units.map(u => u.text).join('');
    expect(allText).toContain('Hello World');
  });

  test('extractTranslationUnits should skip script and style tags', () => {
    const doc = parseToDocument('<p>Visible</p><script>hidden()</script><style>.hidden{}</style>');
    const units = extractTranslationUnits(doc);
    const allText = units.map(u => u.text).join('');
    expect(allText).toContain('Visible');
    expect(allText).not.toContain('hidden');
  });

  test('extractTranslationUnits should split on block elements', () => {
    const doc = parseToDocument('<p>First</p><p>Second</p>');
    const units = extractTranslationUnits(doc);
    expect(units.length).toBeGreaterThanOrEqual(2);
  });

  test('each unit should have unique id', () => {
    const doc = parseToDocument('<p>One</p><p>Two</p><p>Three</p>');
    const units = extractTranslationUnits(doc);
    const ids = units.map(u => u.id);
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(ids.length);
  });

  test('extractTranslatableElements should preserve inline element info', () => {
    const doc = parseToDocument('<p>Hello <a href="https://example.com">World</a></p>');
    const elements = extractTranslatableElements(doc);
    expect(elements.length).toBeGreaterThan(0);

    // 检查占位符映射中包含 a 标签信息
    const allMaps = elements.flatMap(e => Array.from(e.placeholderMap.entries()));
    const tagEntry = allMaps.find(([k, v]) => v && v.tag === 'a');
    expect(tagEntry).toBeDefined();
    expect(tagEntry[1].attrs.href).toBe('https://example.com');
  });
});

// ============================================================
// 4. serializer.js 测试
// ============================================================
describe('PlaceholderManager', () => {
  let manager;

  beforeEach(() => {
    manager = new PlaceholderManager();
  });

  test('generateId should produce sequential IDs', () => {
    const id1 = manager.generateId(PLACEHOLDER_PREFIXES.TAG);
    const id2 = manager.generateId(PLACEHOLDER_PREFIXES.TAG);
    expect(id1).toBe('__T1');
    expect(id2).toBe('__T2');
  });

  test('serializeNode should convert img to atomic placeholder', () => {
    const doc = parseToDocument('<img src="a.png" alt="pic">');
    const img = doc.querySelector('img');
    const result = manager.serializeNode(img);
    expect(result).toMatch(/^\{\{__A1\}\}$/);
    expect(manager.map.size).toBe(1);
    expect(manager.map.get('{{__A1}}')).toContain('<img');
  });

  test('serializeNode should convert inline tag with attrs', () => {
    const doc = parseToDocument('<a href="https://x.com">link</a>');
    const a = doc.querySelector('a');
    const result = manager.serializeNode(a);
    expect(result).toContain('<__T1>');
    expect(result).toContain('link');
    expect(result).toContain('</__T1>');

    const info = manager.map.get('__T1');
    expect(info.tag).toBe('a');
    expect(info.attrs.href).toBe('https://x.com');
  });

  test('reset should clear counter and map', () => {
    manager.generateId(PLACEHOLDER_PREFIXES.TAG);
    manager.generateId(PLACEHOLDER_PREFIXES.TAG);
    expect(manager.counter).toBe(2);

    manager.reset();
    expect(manager.counter).toBe(0);
    expect(manager.map.size).toBe(0);
  });
});

// ============================================================
// 5. deserializer.js 测试
// ============================================================
describe('restoreTranslation', () => {
  test('should restore tag placeholders', () => {
    const placeholderMap = new Map([
      ['__T1', { tag: 'strong', attrs: {} }]
    ]);
    const translated = '你好 <__T1>世界</__T1>';
    const result = restoreTranslation(translated, placeholderMap);
    expect(result).toContain('<strong>');
    expect(result).toContain('</strong>');
    expect(result).toContain('世界');
  });

  test('should restore tag placeholders with attributes', () => {
    const placeholderMap = new Map([
      ['__T1', { tag: 'a', attrs: { href: 'https://example.com', target: '_blank' } }]
    ]);
    const translated = 'visit <__T1>our site</__T1>';
    const result = restoreTranslation(translated, placeholderMap);
    expect(result).toContain('href="https://example.com"');
    expect(result).toContain('target="_blank"');
  });

  test('should restore atom placeholders', () => {
    const placeholderMap = new Map([
      ['{{__A1}}', '<img src="test.png" alt="test">']
    ]);
    const translated = 'Hello {{__A1}} World';
    const result = restoreTranslation(translated, placeholderMap);
    expect(result).toContain('<img src="test.png" alt="test">');
  });

  test('should handle empty placeholder map gracefully', () => {
    const result = restoreTranslation('Hello World', new Map());
    expect(result).toBe('Hello World');
  });

  test('should handle null/undefined input gracefully', () => {
    expect(restoreTranslation(null, new Map())).toBe('');
    expect(restoreTranslation(undefined, new Map())).toBe('');
    expect(restoreTranslation('', new Map())).toBe('');
  });

  test('should gracefully degrade when placeholders are broken by LLM', () => {
    const placeholderMap = new Map([
      ['__T1', { tag: 'strong', attrs: {} }]
    ]);
    // LLM removed the placeholder tags entirely
    const translated = '你好 世界';
    const result = restoreTranslation(translated, placeholderMap);
    expect(result).toBe('你好 世界');
  });

  test('should normalize LLM-broken tag placeholder spaces', () => {
    const placeholderMap = new Map([
      ['__T3', { tag: 'em', attrs: {} }]
    ]);
    // LLM inserted space: <__ T3>...</__ T3>
    const translated = 'foo <__ T3>bar</__ T3> baz';
    const result = restoreTranslation(translated, placeholderMap);
    expect(result).toContain('<em>');
    expect(result).toContain('</em>');
    expect(result).toContain('bar');
  });

  test('should normalize LLM-broken atom placeholder braces', () => {
    const placeholderMap = new Map([
      ['{{__A5}}', '<br>']
    ]);
    // LLM broke braces: {__A5}} (missing one leading brace)
    const translated = 'Hello {__A5}} World';
    const result = restoreTranslation(translated, placeholderMap);
    expect(result).toContain('<br>');
  });
});

// ============================================================
// 6. lru-cache.js 测试
// ============================================================
describe('LRUCache', () => {
  test('should store and retrieve values', () => {
    const cache = new LRUCache({ max: 10 });
    cache.set('a', 1);
    cache.set('b', 2);
    expect(cache.get('a')).toBe(1);
    expect(cache.get('b')).toBe(2);
  });

  test('should evict oldest entry when max exceeded', () => {
    const cache = new LRUCache({ max: 2 });
    cache.set('a', 1);
    cache.set('b', 2);
    cache.set('c', 3); // 'a' should be evicted
    expect(cache.has('a')).toBe(false);
    expect(cache.get('b')).toBe(2);
    expect(cache.get('c')).toBe(3);
  });

  test('should update recency on get', () => {
    const cache = new LRUCache({ max: 2 });
    cache.set('a', 1);
    cache.set('b', 2);
    cache.get('a'); // a is now most recent
    cache.set('c', 3); // b should be evicted
    expect(cache.get('a')).toBe(1);
    expect(cache.has('b')).toBe(false);
    expect(cache.get('c')).toBe(3);
  });

  test('should respect TTL', () => {
    const cache = new LRUCache({ max: 10, ttl: 10 });
    cache.set('a', 1);
    return new Promise((resolve) => {
      setTimeout(() => {
        expect(cache.get('a')).toBeUndefined();
        resolve();
      }, 30);
    });
  });

  test('clear should empty the cache', () => {
    const cache = new LRUCache({ max: 10 });
    cache.set('a', 1);
    cache.set('b', 2);
    expect(cache.size).toBe(2);
    cache.clear();
    expect(cache.size).toBe(0);
  });
});

// ============================================================
// 7. batch-queue.js 测试
// ============================================================
describe('TranslationBatchQueue', () => {
  let queue;

  beforeEach(() => {
    queue = new TranslationBatchQueue({ concurrency: 2, batchSize: 5, cacheMax: 100 });
  });

  afterEach(() => {
    queue.destroy();
  });

  test('should translate texts via API', async () => {
    const mockApi = async (texts) => texts.map(t => `translated:${t}`);
    const results = await queue.enqueue(['hello', 'world'], mockApi, { targetLang: 'zh' });
    expect(results).toEqual(['translated:hello', 'translated:world']);
  });

  test('should cache results and avoid duplicate API calls', async () => {
    let callCount = 0;
    const mockApi = async (texts) => {
      callCount++;
      return texts.map(t => `translated:${t}`);
    };

    await queue.enqueue(['hello'], mockApi, { targetLang: 'zh' });
    await queue.enqueue(['hello'], mockApi, { targetLang: 'zh' });

    expect(callCount).toBe(1);
  });

  test('should handle empty input', async () => {
    const mockApi = async (texts) => texts;
    const results = await queue.enqueue([], mockApi, { targetLang: 'zh' });
    expect(results).toEqual([]);
  });

  test('should fallback to original text on API error', async () => {
    const failingApi = async () => { throw new Error('API failed'); };
    const results = await queue.enqueue(['hello'], failingApi, { targetLang: 'zh' });
    expect(results).toEqual(['hello']);
  });

  test('should respect concurrency limit', async () => {
    let activeCount = 0;
    let maxActive = 0;
    const slowApi = async (texts) => {
      activeCount++;
      maxActive = Math.max(maxActive, activeCount);
      await new Promise(r => setTimeout(r, 30));
      activeCount--;
      return texts.map(t => `t:${t}`);
    };

    // 4 batches, concurrency=2
    const texts = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];
    await queue.enqueue(texts, slowApi, { targetLang: 'zh' });
    expect(maxActive).toBeLessThanOrEqual(2);
  });

  test('getCacheStats should return valid stats', () => {
    const stats = queue.getCacheStats();
    expect(stats).toHaveProperty('size');
    expect(stats).toHaveProperty('hitRate');
    expect(typeof stats.hitRate).toBe('number');
  });

  test('clearCache should reset cache', async () => {
    const mockApi = async (texts) => texts.map(t => `t:${t}`);
    await queue.enqueue(['hello'], mockApi, { targetLang: 'zh' });
    expect(queue.getCacheStats().size).toBeGreaterThan(0);

    queue.clearCache();
    expect(queue.getCacheStats().size).toBe(0);
  });

  test('createBatches should split by batch size and length', () => {
    const q = new TranslationBatchQueue({ batchSize: 2, batchLength: 10 });
    const texts = ['aaaa', 'bbbb', 'cc', 'dd', 'ee']; // 2 by size, then 2 by size, then 1
    const batches = q.createBatches(texts);
    expect(batches.length).toBeGreaterThanOrEqual(2);
    for (const batch of batches) {
      expect(batch.length).toBeLessThanOrEqual(2);
    }
  });
});

// ============================================================
// 8. style-injector.js 测试
// ============================================================
describe('style-injector', () => {
  test('getTranslationCSSText should return CSS rules', () => {
    const css = getTranslationCSSText();
    expect(css).toContain('.kt-trans-unit');
    expect(css).toContain('data-kt-mode="original"');
    expect(css).toContain('data-kt-mode="translated"');
  });

  test('injectTranslationStyles should append style to document head', () => {
    // 清理可能已存在的 style
    const existing = document.querySelectorAll('style[data-mail-translator]');
    existing.forEach(el => el.remove());

    injectTranslationStyles();
    const style = document.querySelector('style[data-mail-translator]');
    expect(style).not.toBeNull();
    expect(style.textContent).toContain('.kt-trans-unit');
  });
});

// ============================================================
// 9. mode-manager.js 测试
// ============================================================
describe('mode-manager', () => {
  test('buildBilingualHTML should create correct structure', () => {
    const result = buildBilingualHTML('<p>Hello</p>', '<p>你好</p>');
    expect(result).toContain('kt-trans-unit');
    expect(result).toContain('data-kt-mode="bilingual"');
    expect(result).toContain('kt-source');
    expect(result).toContain('kt-target');
    expect(result).toContain('kt-separator');
    expect(result).toContain('<p>Hello</p>');
    expect(result).toContain('<p>你好</p>');
  });

  test('buildBilingualHTML should handle empty inputs', () => {
    expect(buildBilingualHTML('', '')).toBe('');
    expect(buildBilingualHTML(null, null)).toBe('');
  });

  test('buildElementBilingualHTML should embed translation after original', () => {
    const result = buildElementBilingualHTML('Hello', '你好', 'p');
    expect(result).toContain('Hello');
    expect(result).toContain('你好');
    expect(result).toContain('kt-target-wrapper');
    expect(result).toContain('kt-separator');
    expect(result).toContain('kt-target');
  });

  test('TranslationResult should support three modes', () => {
    const result = new TranslationResult(
      '<p>Original</p>',
      '<p>Translated</p>',
      '<div class="kt-trans-unit">bilingual</div>',
      { unitCount: 1, charCount: 8, apiCallCount: 1, duration: 100, cacheHitRate: 0 }
    );

    expect(result.getHTML('original')).toBe('<p>Original</p>');
    expect(result.getHTML('translated')).toBe('<p>Translated</p>');
    expect(result.getHTML('bilingual')).toContain('kt-trans-unit');
  });

  test('TranslationResult.setMode should update current mode', () => {
    const result = new TranslationResult('orig', 'trans', 'bi',
      { unitCount: 0, charCount: 0, apiCallCount: 0, duration: 0, cacheHitRate: 0 });

    expect(result.getCurrentMode()).toBe('bilingual');
    result.setMode('original');
    expect(result.getCurrentMode()).toBe('original');
    result.setMode('translated');
    expect(result.getCurrentMode()).toBe('translated');
  });

  test('TranslationResult.getMetadata should return metadata', () => {
    const metadata = { unitCount: 5, charCount: 100, apiCallCount: 2, duration: 500, cacheHitRate: 0.5 };
    const result = new TranslationResult('o', 't', 'b', metadata);
    expect(result.getMetadata()).toEqual(metadata);
  });

  test('TranslationResult.destroy should nullify properties', () => {
    const result = new TranslationResult('o', 't', 'b',
      { unitCount: 0, charCount: 0, apiCallCount: 0, duration: 0, cacheHitRate: 0 });
    result.destroy();
    expect(result.originalHTML).toBeNull();
    expect(result.translatedHTML).toBeNull();
  });
});

// ============================================================
// 10. translate.js 集成测试
// ============================================================
describe('translate (integration)', () => {
  const mockTransApi = {
    async translate(texts, options) {
      return texts.map(text => `[${options.targetLang}] ${text}`);
    }
  };

  test('should translate simple HTML', async () => {
    const result = await translate(
      '<p>Hello World</p>',
      mockTransApi,
      { sourceLang: 'en', targetLang: 'zh-CN' }
    );

    expect(result).toBeInstanceOf(TranslationResult);
    expect(result.getHTML('original')).toContain('Hello World');
    expect(result.getHTML('translated')).toContain('[zh-CN]');
    expect(result.getHTML('bilingual')).toContain('kt-target');
  });

  test('should preserve HTML structure during translation', async () => {
    const result = await translate(
      '<p>Hello <strong>World</strong></p>',
      mockTransApi,
      { sourceLang: 'en', targetLang: 'zh-CN' }
    );

    const translatedHTML = result.getHTML('translated');
    expect(translatedHTML).toContain('<strong>');
    expect(translatedHTML).toContain('</strong>');
  });

  test('should preserve img tags as placeholders', async () => {
    const result = await translate(
      '<p>Hello <img src="x.png" alt="pic"> World</p>',
      mockTransApi,
      { sourceLang: 'en', targetLang: 'zh-CN' }
    );

    const translatedHTML = result.getHTML('translated');
    expect(translatedHTML).toContain('<img src="x.png" alt="pic">');
  });

  test('should preserve link tags with attributes', async () => {
    const result = await translate(
      '<p>Visit <a href="https://example.com" target="_blank">our site</a> today</p>',
      mockTransApi,
      { sourceLang: 'en', targetLang: 'zh-CN' }
    );

    const translatedHTML = result.getHTML('translated');
    expect(translatedHTML).toContain('href="https://example.com"');
    expect(translatedHTML).toContain('target="_blank"');
  });

  test('should handle empty HTML gracefully', async () => {
    const result = await translate('', mockTransApi, { targetLang: 'zh-CN' });
    expect(result).toBeInstanceOf(TranslationResult);
    expect(result.getMetadata().unitCount).toBe(0);
  });

  test('should reject invalid transApi', async () => {
    await expect(translate('<p>test</p>', null, { targetLang: 'zh' }))
      .rejects.toThrow('Invalid transApi');

    await expect(translate('<p>test</p>', {}, { targetLang: 'zh' }))
      .rejects.toThrow('Invalid transApi');
  });

  test('should fallback to original on API failure', async () => {
    const failingApi = {
      async translate() { throw new Error('Network error'); }
    };

    const result = await translate(
      '<p>Hello</p>',
      failingApi,
      { targetLang: 'zh-CN' }
    );

    expect(result.getHTML('original')).toContain('Hello');
    expect(result.getHTML('translated')).toContain('Hello');
  });

  test('metadata should contain valid statistics', async () => {
    const result = await translate(
      '<p>Hello</p><p>World</p>',
      mockTransApi,
      { sourceLang: 'en', targetLang: 'zh-CN' }
    );

    const metadata = result.getMetadata();
    expect(metadata.unitCount).toBeGreaterThan(0);
    expect(metadata.charCount).toBeGreaterThan(0);
    expect(metadata.duration).toBeGreaterThanOrEqual(0);
    expect(typeof metadata.cacheHitRate).toBe('number');
  });

  test('should skip script and style content', async () => {
    const result = await translate(
      '<p>Visible</p><script>var x = 1;</script><style>.a{color:red}</style>',
      mockTransApi,
      { sourceLang: 'en', targetLang: 'zh-CN' }
    );

    const translatedHTML = result.getHTML('translated');
    expect(translatedHTML).not.toContain('var x = 1');
    expect(translatedHTML).not.toContain('color:red');
  });

  test('should handle nested block elements', async () => {
    const result = await translate(
      '<div><p>First</p><p>Second</p></div>',
      mockTransApi,
      { sourceLang: 'en', targetLang: 'zh-CN' }
    );

    const translatedHTML = result.getHTML('translated');
    expect(translatedHTML).toContain('[zh-CN]');
    expect(translatedHTML).toContain('First');
    expect(translatedHTML).toContain('Second');
  });

  test('bilingual HTML should contain both source and target', async () => {
    const result = await translate(
      '<p>Hello</p>',
      mockTransApi,
      { sourceLang: 'en', targetLang: 'zh-CN' }
    );

    const bilingualHTML = result.getHTML('bilingual');
    expect(bilingualHTML).toContain('Hello');
    expect(bilingualHTML).toContain('[zh-CN]');
    expect(bilingualHTML).toContain('kt-target');
  });

  test('should cache repeated translations across calls', async () => {
    let callCount = 0;
    const countingApi = {
      async translate(texts, options) {
        callCount += texts.length;
        return texts.map(t => `[${options.targetLang}] ${t}`);
      }
    };

    await translate('<p>Repeated text</p>', countingApi, { targetLang: 'zh' });
    await translate('<p>Repeated text</p>', countingApi, { targetLang: 'zh' });

    // 第二次应该命中缓存，不增加 API 调用计数
    expect(callCount).toBe(1);
  });
});
