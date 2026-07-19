/**
 * Rollup 打包配置
 *
 * 输出两种产物：
 *   1. Node.js 用途：CJS + ESM，dompurify 和 jsdom 都 external
 *   2. 浏览器用途：IIFE，dompurify 打包进来，jsdom 通过 replace 插件排除
 */
import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import replace from '@rollup/plugin-replace';

export default [
  // ============ 1. Node.js 产物（CJS + ESM） ============
  {
    input: 'src/index.js',
    output: [
      {
        file: 'dist/index.cjs',
        format: 'cjs',
        sourcemap: true,
        exports: 'named'
      },
      {
        file: 'dist/index.mjs',
        format: 'esm',
        sourcemap: true
      }
    ],
    plugins: [
      resolve({ browser: false, preferBuiltins: true }),
      commonjs()
    ],
    external: ['jsdom', 'dompurify']
  },

  // ============ 2. 浏览器产物（IIFE，自包含） ============
  {
    input: 'src/index.js',
    output: {
      file: 'dist/mail-translator.browser.js',
      format: 'iife',
      name: 'MailTranslator',
      sourcemap: false,
      exports: 'named'
    },
    plugins: [
      // 将 jsdom 相关代码替换为不可达代码，让 Rollup tree-shake 掉
      replace({
        // typeof require === 'function' 在浏览器中为 false，直接替换让死代码消除
        'typeof require === "function"': 'false',
        "typeof require === 'function'": 'false',
        // 兜底：把 require('jsdom') 替换为 undefined，防止 Rollup 尝试解析
        "require('jsdom')": 'undefined',
        'require("jsdom")': 'undefined',
        preventAssignment: false
      }),
      resolve({ browser: true, preferBuiltins: false }),
      commonjs()
    ],
    // jsdom 不打包进来（浏览器不需要）
    external: ['jsdom']
  }
];
