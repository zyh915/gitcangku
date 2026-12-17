const path = require('path')
require('dotenv').config({ path: path.join(__dirname, '.env') })

const ROLE_NAMES = {
  supplier: '泰国供应商',
  logistics: '冷链物流',
  inspector: '检验检疫',
  customs: '海关'
}

const ROLE_ADDRESS_KEY = {
  supplier: 'SUPPLIER_ADDRESS',
  logistics: 'LOGISTICS_ADDRESS',
  inspector: 'INSPECTOR_ADDRESS',
  customs: 'CUSTOMS_ADDRESS'
}

module.exports = {
  port: process.env.PORT || 3001,
  chainMode: process.env.CHAIN_MODE || 'mock',
  rpcUrl: process.env.RPC_URL || 'http://127.0.0.1:8545',
  contractAddress: process.env.CONTRACT_ADDRESS || '',
  roleNames: ROLE_NAMES,
  roleAddressKey: ROLE_ADDRESS_KEY,
  roleAddresses: Object.fromEntries(
    Object.entries(ROLE_ADDRESS_KEY).map(([role, key]) => [role, process.env[key] || ''])
  ),
  abiPath: path.join(__dirname, '..', '..', 'contracts', 'build', 'DurianTrace.json')
}
