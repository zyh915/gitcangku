/**
 * 部署合约到本地 Hardhat 链
 * 用法（在 contracts 目录下）：
 *   npm run deploy
 * 说明：四方地址已写死为默认值，与 backend/peizhi/.env 一致，无需敲长命令。
 *       部署成功后会自动把新合约地址写回 .env，无需手动修改。
 */
const fs = require('fs')
const path = require('path')
const web3Module = require('web3')
const Web3 = web3Module.Web3 || web3Module

const RPC_URL = process.env.RPC_URL || 'http://127.0.0.1:8545'
const artifactPath = path.join(__dirname, '..', 'build', 'DurianTrace.json')
const envPath = path.join(__dirname, '..', '..', 'backend', 'peizhi', '.env')

// 四方地址默认值（Hardhat 前四个账户，与 backend/peizhi/.env 完全一致）
const DEFAULT_PARTIES = {
  supplier: '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266',
  logistics: '0x70997970C51812dc3A010C7d01b50e0d17dc79C8',
  inspector: '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC',
  customs: '0x90F79bf6EB2c4f870365E785982E1f101E93b906'
}

if (!fs.existsSync(artifactPath)) {
  console.error('未找到编译产物，请先执行 npm run compile')
  process.exit(1)
}

const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'))
const web3 = new Web3(RPC_URL)

async function main() {
  const accounts = await web3.eth.getAccounts()
  const deployer = accounts[0]

  const parties = [
    process.env.SUPPLIER || DEFAULT_PARTIES.supplier,
    process.env.LOGISTICS || DEFAULT_PARTIES.logistics,
    process.env.INSPECTOR || DEFAULT_PARTIES.inspector,
    process.env.CUSTOMS || DEFAULT_PARTIES.customs
  ]

  const contract = new web3.eth.Contract(artifact.abi)
  const deployed = await contract.deploy({ data: artifact.bytecode, arguments: parties })
    .send({ from: deployer, gas: 6000000 })

  const address = deployed.options.address
  console.log('合约地址：', address)

  // 自动把新地址写回 backend/peizhi/.env
  if (fs.existsSync(envPath)) {
    let env = fs.readFileSync(envPath, 'utf8')
    env = env.replace(/^CONTRACT_ADDRESS=.*$/m, 'CONTRACT_ADDRESS=' + address)
    fs.writeFileSync(envPath, env, 'utf8')
    console.log('已自动更新 backend/peizhi/.env 的 CONTRACT_ADDRESS =', address)
  } else {
    console.warn('未找到 backend/peizhi/.env，请手动把合约地址写入 CONTRACT_ADDRESS')
  }
}

main().catch(err => { console.error(err); process.exit(1) })
