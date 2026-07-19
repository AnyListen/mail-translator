/**
 * Babel 配置（CommonJS 格式，jest 通过 babel-jest 使用）
 */
module.exports = {
  presets: [
    ['@babel/preset-env', { targets: { node: 'current' } }]
  ]
};
