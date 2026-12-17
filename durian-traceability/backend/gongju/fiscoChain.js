/**
 * FiscoChain：真实 FISCO BCOS 链适配器
 * 与 mockChain 暴露相同接口，业务逻辑不感知底层是模拟链还是真实链
 */
const fs = require('fs')
const config = require('../peizhi/config')

// 惰性加载 web3：Mock 模式无需加载，避免 web3 版本差异影响本地演示
let web3 = null
let contract = null
let Web3Ctor = null

const STATUS_TEXT = ['已创建', '运输中', '已到港', '已检疫', '已放行']

function init() {
  if (!Web3Ctor) {
    const web3Module = require('web3')
    Web3Ctor = web3Module.Web3 || web3Module
  }
  if (!web3) web3 = new Web3Ctor(config.rpcUrl)
  if (!fs.existsSync(config.abiPath)) {
    throw new Error('未找到合约编译产物，请先在 contracts/ 执行 npm run compile 并部署合约')
  }
  if (!config.contractAddress) {
    throw new Error('未配置 CONTRACT_ADDRESS，请在 backend/.env 中填写')
  }
  const artifact = JSON.parse(fs.readFileSync(config.abiPath, 'utf8'))
  contract = new web3.eth.Contract(artifact.abi, config.contractAddress)
}

function addressOf(role) {
  const addr = config.roleAddresses[role]
  if (!addr) throw Object.assign(new Error(`未配置 ${role} 角色地址`), { status: 400 })
  return addr
}

const toChainTemp = t => BigInt(Math.round(Number(t) * 100))
const fromChainTemp = v => Number(v) / 100

function fmtBatch(b) {
  return {
    batchId: b.batchId,
    variety: b.variety,
    origin: b.origin,
    harvestTime: Number(b.harvestTime) * 1000,
    packTime: Number(b.packTime) * 1000,
    supplier: b.supplier,
    status: Number(b.status),
    statusText: STATUS_TEXT[Number(b.status)] || '未知'
  }
}

module.exports = {
  mode: 'fisco',

  async health() {
    if (!contract) init()
    const id = await web3.eth.net.getId()
    return { chain: 'fisco', ok: true, networkId: String(id), contract: config.contractAddress }
  },

  async createBatch({ batchId, variety, origin, harvestTime, packTime, role }) {
    if (!contract) init()
    await contract.methods.createBatch(
      batchId,
      variety || '泰国金枕榴莲',
      origin,
      Math.floor(new Date(harvestTime || Date.now()).getTime() / 1000),
      Math.floor(new Date(packTime || Date.now()).getTime() / 1000)
    ).send({ from: addressOf(role), gas: 3000000 })
    return this.getBatch(batchId)
  },

  async logTemperature({ batchId, temperature, location, role }) {
    if (!contract) init()
    await contract.methods.logTemperature(
      batchId,
      toChainTemp(temperature).toString(),
      location || '未标注'
    ).send({ from: addressOf(role), gas: 3000000 })
    return { batchId, temperature: Number(temperature), location, reporter: config.roleNames[role] }
  },

  async storeCertificate({ batchId, certType, fileHash, role }) {
    if (!contract) init()
    await contract.methods.storeCertificate(batchId, certType, fileHash)
      .send({ from: addressOf(role), gas: 3000000 })
    return { batchId, certType, fileHash, issuer: config.roleNames[role] }
  },

  async logTrack({ batchId, location, action, role }) {
    if (!contract) init()
    await contract.methods.logTrack(batchId, location, action)
      .send({ from: addressOf(role), gas: 3000000 })
    return { batchId, location, action, reporter: config.roleNames[role] }
  },

  async updateStatus({ batchId, status, role }) {
    if (!contract) init()
    await contract.methods.updateStatus(batchId, Number(status))
      .send({ from: addressOf(role), gas: 3000000 })
    return this.getBatch(batchId)
  },

  async getBatch(batchId) {
    if (!contract) init()
    return fmtBatch(await contract.methods.getBatch(batchId).call())
  },

  async listBatches() {
    if (!contract) init()
    const ids = await contract.methods.getAllBatchIds().call()
    return Promise.all(ids.map(id => this.getBatch(id)))
  },

  async getFullTrace(batchId) {
    if (!contract) init()
    const r = await contract.methods.getFullTrace(batchId).call()
    const temps = r.temps.map(t => ({
      timestamp: new Date(Number(t.timestamp) * 1000).toISOString(),
      temperature: fromChainTemp(t.temperature),
      location: t.location,
      reporter: t.reporter,
      breach: t.breach
    }))
    const certs = r.certs.map(c => ({
      certType: c.certType,
      fileHash: c.fileHash,
      issuer: c.issuer,
      timestamp: new Date(Number(c.timestamp) * 1000).toISOString()
    }))
    const tracks = r.tracks.map(t => ({
      timestamp: new Date(Number(t.timestamp) * 1000).toISOString(),
      location: t.location,
      action: t.action,
      reporter: t.reporter
    }))
    return {
      batch: fmtBatch(r.batch),
      temps,
      certs,
      tracks,
      breaches: Number(r.breaches),
      threshold: { lower: -22, upper: -16 }
    }
  },

  async getEvents() {
    if (!contract) init()
    const events = await contract.getPastEvents('TemperatureBreach', { fromBlock: 0, toBlock: 'latest' })
    return events.map(e => ({
      type: 'TemperatureBreach',
      batchId: e.returnValues.batchId,
      temperature: fromChainTemp(e.returnValues.temperature),
      time: new Date(Number(e.returnValues.time) * 1000).toISOString()
    })).reverse()
  }
}
