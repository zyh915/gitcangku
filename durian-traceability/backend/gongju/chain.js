const config = require('../peizhi/config')
const mock = require('./mockChain')
const fisco = require('./fiscoChain')

// 根据 CHAIN_MODE 选择底层实现，上层路由代码完全不变
const chain = config.chainMode === 'fisco' ? fisco : mock

console.log(`[chain] 当前模式：${chain.mode}`)

module.exports = chain
