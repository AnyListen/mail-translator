/**
 * Jest 配置（CommonJS 格式，因为 package.json 是 ESM 模式）
 * 使用 jsdom 环境以提供 window/document，让 DOMPurify 直接工作
 */
module.exports = {
  testEnvironment: 'jsdom',
  transform: {
    '^.+\\.js$': 'babel-jest'
  },
  testMatch: [
    '**/src/**/*.test.js',
    '**/test/**/*.test.js'
  ],
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/**/*.test.js'
  ]
};
