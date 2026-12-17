const express = require('express')
const chain = require('../gongju/chain')
const config = require('../peizhi/config')

const router = express.Router()

// 演示环境：通过请求头 x-role 模拟当前操作的业务方节点
function withRole(req, res, next) {
  const role = (req.headers['x-role'] || req.body?.role || '').toLowerCase()
  if (!config.roleNames[role]) {
    return res.status(400).json({ error: '缺少或未知的 x-role，可选：supplier / logistics / inspector / customs' })
  }
  req.role = role
  next()
}

const asyncHandler = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)

// 健康检查
router.get('/health', asyncHandler(async (req, res) => res.json(await chain.health())))

// 角色列表（前端切换操作身份用）
router.get('/roles', (req, res) => {
  res.json(Object.entries(config.roleNames).map(([key, name]) => ({ key, name })))
})

// 批次列表 / 创建
router.get('/batches', asyncHandler(async (req, res) => res.json(await chain.listBatches())))
router.post('/batches', withRole, asyncHandler(async (req, res) => {
  const { batchId, variety, origin, harvestTime, packTime } = req.body
  if (!batchId || !origin) return res.status(400).json({ error: 'batchId 与 origin 为必填项' })
  const batch = await chain.createBatch({ batchId, variety, origin, harvestTime, packTime, role: req.role })
  res.status(201).json(batch)
}))

// 批次详情
router.get('/batches/:batchId', asyncHandler(async (req, res) => {
  res.json(await chain.getBatch(req.params.batchId))
}))

// 温度上报
router.post('/batches/:batchId/temperature', withRole, asyncHandler(async (req, res) => {
  const { temperature, location } = req.body
  if (temperature === undefined || temperature === '') {
    return res.status(400).json({ error: 'temperature 为必填项' })
  }
  const rec = await chain.logTemperature({ batchId: req.params.batchId, temperature, location, role: req.role })
  res.status(201).json(rec)
}))

// 单证存证
router.post('/batches/:batchId/certificates', withRole, asyncHandler(async (req, res) => {
  const { certType, fileHash } = req.body
  if (!certType || !fileHash) return res.status(400).json({ error: 'certType 与 fileHash 为必填项' })
  const rec = await chain.storeCertificate({ batchId: req.params.batchId, certType, fileHash, role: req.role })
  res.status(201).json(rec)
}))

// 物流轨迹
router.post('/batches/:batchId/tracks', withRole, asyncHandler(async (req, res) => {
  const { location, action } = req.body
  if (!location || !action) return res.status(400).json({ error: 'location 与 action 为必填项' })
  const rec = await chain.logTrack({ batchId: req.params.batchId, location, action, role: req.role })
  res.status(201).json(rec)
}))

// 状态更新（status=4 仅海关可放行）
router.post('/batches/:batchId/status', withRole, asyncHandler(async (req, res) => {
  const { status } = req.body
  if (status === undefined) return res.status(400).json({ error: 'status 为必填项' })
  res.json(await chain.updateStatus({ batchId: req.params.batchId, status, role: req.role }))
}))

// 一键全链溯源
router.get('/batches/:batchId/trace', asyncHandler(async (req, res) => {
  res.json(await chain.getFullTrace(req.params.batchId))
}))

// 告警事件（供预警看板）
router.get('/events', asyncHandler(async (req, res) => res.json(await chain.getEvents())))

module.exports = router
