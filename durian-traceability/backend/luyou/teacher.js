/**
 * 老师实验模板要求的接口（拼音路径），基地址 http://127.0.0.1:4000/api
 *  - GET  /api/jiankang                    健康检查
 *  - GET  /api/jiedian/zhuangtai           节点状态巡检
 *  - POST /api/jiedian/tongbu/:juese       触发节点同步（角色）
 *  - GET  /api/jiedian/qukuai              获取区块链账本（模板要求的路径）
 *  - GET  /api/shangpin                    商品档案列表
 *  - POST /api/shangpin                    商品批次建档
 *  - POST /api/suyuan/shijian              流转事件上链
 *
 * 兼容路径（保留给前端现有代码）：
 *  - POST /api/jiedian/tongbu/juese
 *  - GET  /api/jiedian/qiukuaijie
 */
const express = require('express')
const fs = require('fs')
const Web3Module = require('web3')
const Web3 = Web3Module.Web3 || Web3Module
const config = require('../peizhi/config')
const chain = require('../gongju/chain')

const router = express.Router()

let web3 = null
let contract = null
let artifact = null

function getWeb3() {
  if (!web3) web3 = new Web3(config.rpcUrl)
  return web3
}

function getArtifact() {
  if (artifact) return artifact
  if (!fs.existsSync(config.abiPath)) throw new Error('未找到合约编译产物，请先编译并部署合约')
  artifact = JSON.parse(fs.readFileSync(config.abiPath, 'utf8'))
  return artifact
}

function getContract() {
  if (contract) return contract
  contract = new (getWeb3()).eth.Contract(getArtifact().abi, config.contractAddress)
  return contract
}

const ROLE_LABEL = {
  supplier: '泰国供应商节点',
  logistics: '冷链物流节点',
  inspector: '检验检疫节点',
  customs: '海关监管节点'
}
const ROLE_ENUM = ['SUPPLIER', 'LOGISTICS', 'INSPECTOR', 'CUSTOMS']

// 合约方法 → 中文业务说明 + 业务主体
const METHOD_META = {
  createBatch:      { event: '商品批次建档', actor: '供应商' },
  logTemperature:   { event: '冷链温控上报', actor: '物流企业' },
  TemperatureBreach:{ event: '温控越界告警', actor: '物流企业' },
  storeCertificate: { event: '单证哈希存证', actor: '检疫/海关' },
  logTrack:         { event: '物流轨迹登记', actor: '物流企业' },
  updateStatus:     { event: '通关状态更新', actor: '海关' }
}
const STATUS_TEXT = ['已创建', '运输中', '已到港', '已检疫', '已放行']

// 组装 4 个业务节点的链上状态
async function nodeStates() {
  const w3 = getWeb3()
  const blockNumber = config.chainMode === 'fisco' ? await w3.eth.getBlockNumber() : 0
  const nodes = []
  let idx = 0
  for (const [key, name] of Object.entries(ROLE_LABEL)) {
    const address = config.roleAddresses[key] || ''
    let registered = true
    let role = ROLE_ENUM[idx]
    let balance = '-'
    if (config.chainMode === 'fisco') {
      try {
        const c = getContract()
        registered = await c.methods.registered(address).call()
        role = registered ? ROLE_ENUM[Number(await c.methods.roles(address).call())] : '-'
        const wei = await w3.eth.getBalance(address)
        balance = Number(w3.utils.fromWei(wei, 'ether')).toFixed(0)
      } catch (e) {
        registered = false
        role = '-'
      }
    }
    nodes.push({
      key,
      name,
      address,
      role,
      registered,
      balance,
      status: registered ? '在线' : '异常',
      rpc: config.rpcUrl
    })
    idx++
  }
  return { blockNumber, nodes }
}

/**
 * 解析一笔合约交易，还原成老师模板要的"业务数据"：
 * 商品批次 / 业务主体 / 上链事件
 */
async function jiexiJiaoyi(tx) {
  if (!tx || !tx.input || tx.input === '0x' || !tx.to) return null
  if (tx.to.toLowerCase() !== config.contractAddress.toLowerCase()) return null
  const abi = getArtifact().abi
  const selector = tx.input.slice(0, 10)
  const w3 = getWeb3()

  for (const item of abi) {
    if (item.type !== 'function') continue
    let sig
    try { sig = w3.eth.abi.encodeFunctionSignature(item) } catch (e) { continue }
    if (sig !== selector) continue

    let params = {}
    try { params = w3.eth.abi.decodeParameters(item.inputs || [], '0x' + tx.input.slice(10)) } catch (e) {}

    const meta = METHOD_META[item.name] || { event: item.name, actor: '系统' }
    let batchId = params.batchId || ''
    if (batchId && batchId.length > 40) batchId = batchId.slice(0, 40) + '…'

    let detail = meta.event
    if (item.name === 'logTemperature') {
      const t = Number(params.temperature || 0) / 100
      const breach = (t < -22 || t > -16)
      detail = `冷链温控 ${t}℃${breach ? '（越界告警）' : ''}`
    } else if (item.name === 'storeCertificate') {
      detail = `单证存证 ${params.certType || ''}`
    } else if (item.name === 'logTrack') {
      detail = `物流轨迹 ${params.location || ''} ${params.action || ''}`.trim()
    } else if (item.name === 'updateStatus') {
      detail = `通关状态 ${STATUS_TEXT[Number(params.status)] || params.status}`
    }

    return {
      batchId: batchId || '—',
      huowu: meta.actor,
      shijian: detail,
      method: item.name
    }
  }
  return null
}

/**
 * 读取账本：区块高度 / 区块哈希 / 上链时间 / 业务数据
 */
async function readLedger() {
  const w3 = getWeb3()
  const latest = await w3.eth.getBlockNumber()
  const blocks = []
  for (let i = latest; i >= Math.max(0, latest - 19); i--) {
    const b = await w3.eth.getBlock(i, true)
    if (!b) continue
    const business = []
    for (const tx of (b.transactions || [])) {
      if (typeof tx === 'string') continue
      const parsed = await jiexiJiaoyi(tx)
      if (parsed) business.push(parsed)
    }
    blocks.push({
      number: b.number,
      hash: b.hash,
      time: new Date(Number(b.timestamp) * 1000).toISOString(),
      transactions: (b.transactions || []).length,
      miner: b.miner || '',
      // 老师模板要求的"业务数据"字段
      batchId: business.length ? business[0].batchId : '—',
      huowu: business.length ? business[0].huowu : '系统',
      shijian: business.length ? business.map(x => x.shijian).join('；') : (i === 0 ? '创世区块' : '系统出块'),
      business
    })
  }
  return { blockNumber: latest, blocks }
}

// GET /api/jiankang —— 后端健康检查
router.get('/jiankang', async (req, res) => {
  const out = {
    ok: true,
    zhuangtai: 'ok',
    fuwu: '自贸港进口冷链榴莲溯源与存证系统',
    service: '自贸港进口冷链榴莲溯源与存证系统',
    chain: config.chainMode === 'fisco' ? 'Hardhat 本地联盟链' : 'mock',
    contract: config.contractAddress || '',
    time: new Date().toISOString(),
    endpoints: [
      '/api/jiankang', '/api/jiedian/zhuangtai', '/api/jiedian/tongbu/:juese',
      '/api/jiedian/qukuai', '/api/shangpin', '/api/suyuan/shijian'
    ]
  }
  if (config.chainMode === 'fisco') {
    try {
      const w3 = getWeb3()
      out.networkId = String(await w3.eth.net.getId())
      out.blockNumber = await w3.eth.getBlockNumber()
    } catch (e) {
      out.ok = false
      out.error = e.message
    }
  }
  res.json(out)
})

// GET /api/jiedian/zhuangtai —— 节点状态巡检
router.get('/jiedian/zhuangtai', async (req, res, next) => {
  try {
    const r = await nodeStates()
    res.json({
      total: r.nodes.length,
      online: r.nodes.filter(n => n.registered).length,
      blockNumber: r.blockNumber,
      nodes: r.nodes,
      // 兼容老师样例字段
      jiedianLiebiao: r.nodes,
      quanwangYizhi: r.nodes.every(n => n.registered)
    })
  } catch (e) { next(e) }
})

// POST /api/jiedian/tongbu/:juese —— 触发节点同步
// :juese 为具体角色（supplier/logistics/inspector/customs）；
// 传 juese 或 all 时同步全部，兼容前端原来的 /tongbu/juese
router.post('/jiedian/tongbu/:juese', async (req, res, next) => {
  try {
    const juese = (req.params.juese || '').toLowerCase()
    const r = await nodeStates()
    const targetList = (juese && juese !== 'juese' && juese !== 'all' && ROLE_LABEL[juese])
      ? r.nodes.filter(n => n.key === juese)
      : r.nodes
    const online = targetList.filter(n => n.registered).length
    res.json({
      ok: true,
      synced: online,
      message: `${online} 个业务节点角色已从链上同步`,
      xiaoxi: `${online} 个业务节点角色已从链上同步`,
      juese: targetList.length === 1 ? ROLE_LABEL[targetList[0].key] : '全部',
      blockNumber: r.blockNumber,
      nodes: targetList
    })
  } catch (e) { next(e) }
})

// GET /api/jiedian/qukuai —— 获取区块链账本（老师模板路径）
// GET /api/jiedian/qiukuaijie —— 兼容前端旧路径
async function ledgerHandler(req, res, next) {
  try {
    if (config.chainMode !== 'fisco') return res.json({ blockNumber: 0, blocks: [], qukuaiLiebiao: [] })
    const data = await readLedger()
    res.json({
      ...data,
      // 兼容老师样例字段
      qukuaiLiebiao: data.blocks,
      laiyuanJiedian: config.rpcUrl,
      laiyuanMingcheng: '本地联盟链',
      lianYouxiao: true
    })
  } catch (e) { next(e) }
}
router.get('/jiedian/qukuai', ledgerHandler)
router.get('/jiedian/qiukuaijie', ledgerHandler)

// GET /api/shangpin —— 商品档案列表
router.get('/shangpin', async (req, res, next) => {
  try { res.json(await chain.listBatches()) } catch (e) { next(e) }
})

// POST /api/shangpin —— 商品批次建档
router.post('/shangpin', async (req, res, next) => {
  try {
    const { batchId, variety, origin, harvestTime, packTime } = req.body
    const role = (req.headers['x-role'] || req.body.role || 'supplier').toLowerCase()
    const batch = await chain.createBatch({ batchId, variety, origin, harvestTime, packTime, role })
    res.status(201).json(batch)
  } catch (e) { next(e) }
})

// POST /api/suyuan/shijian —— 流转事件上链
router.post('/suyuan/shijian', async (req, res, next) => {
  try {
    const role = (req.headers['x-role'] || req.body.role || '').toLowerCase()
    const { batchId, eventType, ...data } = req.body
    let result
    switch (eventType) {
      case 'temperature':
        result = await chain.logTemperature({ batchId, temperature: data.temperature, location: data.location, role })
        break
      case 'track':
        result = await chain.logTrack({ batchId, location: data.location, action: data.action, role })
        break
      case 'certificate':
        result = await chain.storeCertificate({ batchId, certType: data.certType, fileHash: data.fileHash, role })
        break
      case 'status':
        result = await chain.updateStatus({ batchId, status: data.status, role })
        break
      default:
        return res.status(400).json({ error: '未知 eventType，可选 temperature / track / certificate / status' })
    }
    res.status(201).json({ eventType, batchId, data: result })
  } catch (e) { next(e) }
})

module.exports = router
