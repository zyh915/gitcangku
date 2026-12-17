/**
 * 编译 DurianTrace.sol，输出 ABI + Bytecode 到 build/ 目录
 * 用法：npm run compile
 */
const fs = require('fs')
const path = require('path')
const solc = require('solc')

const src = fs.readFileSync(path.join(__dirname, '..', 'DurianTrace.sol'), 'utf8')
const input = {
  language: 'Solidity',
  sources: { 'DurianTrace.sol': { content: src } },
  settings: {
    outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object'] } },
    optimizer: { enabled: true, runs: 200 }
  }
}

const output = JSON.parse(solc.compile(JSON.stringify(input)))
const errors = (output.errors || []).filter(e => e.severity === 'error')
if (errors.length) {
  errors.forEach(e => console.error(e.formattedMessage))
  process.exit(1)
}
;(output.errors || []).forEach(e => console.warn(e.formattedMessage))

const contract = output.contracts['DurianTrace.sol'].DurianTrace
const buildDir = path.join(__dirname, '..', 'build')
fs.mkdirSync(buildDir, { recursive: true })
fs.writeFileSync(path.join(buildDir, 'DurianTrace.json'), JSON.stringify({
  abi: contract.abi,
  bytecode: '0x' + contract.evm.bytecode.object
}, null, 2))

console.log('编译成功：build/DurianTrace.json')
