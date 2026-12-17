/**
 * MockChain：本地内存模拟链
 * 与真实链适配器暴露完全相同的接口，便于无链环境下演示与开发
 */
const config = require('../peizhi/config')

const TEMP_LOWER = -22
const TEMP_UPPER = -16

const state = {
  batches: new Map(),
  temps: new Map(),
  certs: new Map(),
  tracks: new Map(),
  events: []
}

const now = () => Date.now()
const iso = ts => new Date(ts).toISOString()

function pushEvent(type, payload) {
  state.events.push({ type, time: iso(now()), ...payload })
}

function assertRole(role, allowed) {
  if (!allowed.includes(role)) {
    const err = new Error(`权限不足：当前角色 ${role} 无权执行该操作，需要 ${allowed.join('/')}`)
    err.status = 403
    throw err
  }
}

function seed() {
  const base = now() - 1000 * 60 * 60 * 30

  state.batches.set('DURIAN-2026-001', {
    batchId: 'DURIAN-2026-001',
    variety: '泰国金枕榴莲',
    origin: '泰国尖竹汶府 A3 果园',
    harvestTime: base,
    packTime: base + 2 * 3600000,
    supplier: '泰国供应商',
    status: 4,
    createdAt: iso(base)
  })
  state.temps.set('DURIAN-2026-001', [
    { timestamp: iso(base + 3 * 3600000), temperature: -19.8, location: '泰国产地预冷库', reporter: '冷链物流', breach: false },
    { timestamp: iso(base + 9 * 3600000), temperature: -18.6, location: '曼谷转运冷库', reporter: '冷链物流', breach: false },
    { timestamp: iso(base + 14 * 3600000), temperature: -15.2, location: '海运冷藏集装箱', reporter: '冷链物流', breach: true },
    { timestamp: iso(base + 16 * 3600000), temperature: -19.1, location: '洋浦港保税冷库', reporter: '冷链物流', breach: false },
    { timestamp: iso(base + 20 * 3600000), temperature: -18.9, location: '自贸港查验区冷库', reporter: '冷链物流', breach: false }
  ])
  state.certs.set('DURIAN-2026-001', [
    { certType: 'QUARANTINE', fileHash: 'sha256:9f2a...c41b', issuer: '检验检疫', timestamp: iso(base + 22 * 3600000) },
    { certType: 'CUSTOMS_DECLARATION', fileHash: 'sha256:7bd3...e08a', issuer: '海关', timestamp: iso(base + 24 * 3600000) }
  ])
  state.tracks.set('DURIAN-2026-001', [
    { timestamp: iso(base), location: '泰国尖竹汶府 A3 果园', action: '采摘完成，赋批次码', reporter: '泰国供应商' },
    { timestamp: iso(base + 2 * 3600000), location: '泰国产地预冷库', action: '预冷至 -20℃，装箱', reporter: '泰国供应商' },
    { timestamp: iso(base + 8 * 3600000), location: '曼谷转运冷库', action: '出库装车', reporter: '冷链物流' },
    { timestamp: iso(base + 18 * 3600000), location: '洋浦港保税冷库', action: '到港入库', reporter: '冷链物流' },
    { timestamp: iso(base + 23 * 3600000), location: '自贸港查验区', action: '检验检疫合格', reporter: '检验检疫' },
    { timestamp: iso(base + 25 * 3600000), location: '洋浦港海关', action: '报关放行', reporter: '海关' }
  ])
  state.events.push({ type: 'TemperatureBreach', batchId: 'DURIAN-2026-001', temperature: -15.2, time: iso(base + 14 * 3600000) })

  state.batches.set('DURIAN-2026-002', {
    batchId: 'DURIAN-2026-002',
    variety: '泰国金枕榴莲',
    origin: '泰国春蓬府 B7 果园',
    harvestTime: now() - 6 * 3600000,
    packTime: now() - 4 * 3600000,
    supplier: '泰国供应商',
    status: 1,
    createdAt: iso(now() - 7 * 3600000)
  })
  state.temps.set('DURIAN-2026-002', [
    { timestamp: iso(now() - 3 * 3600000), temperature: -19.4, location: '泰国产地预冷库', reporter: '冷链物流', breach: false },
    { timestamp: iso(now() - 1 * 3600000), temperature: -17.8, location: '海运冷藏集装箱', reporter: '冷链物流', breach: false }
  ])
  state.certs.set('DURIAN-2026-002', [])
  state.tracks.set('DURIAN-2026-002', [
    { timestamp: iso(now() - 7 * 3600000), location: '泰国春蓬府 B7 果园', action: '采摘完成，赋批次码', reporter: '泰国供应商' },
    { timestamp: iso(now() - 2 * 3600000), location: '林查班港', action: '装船出海', reporter: '冷链物流' }
  ])
}

seed()

module.exports = {
  mode: 'mock',

  async health() {
    return { chain: 'mock', ok: true, batches: state.batches.size }
  },

  async createBatch({ batchId, variety, origin, harvestTime, packTime, role }) {
    assertRole(role, ['supplier'])
    if (state.batches.has(batchId)) {
      const err = new Error('批次号已存在')
      err.status = 400
      throw err
    }
    const batch = {
      batchId,
      variety: variety || '泰国金枕榴莲',
      origin,
      harvestTime: harvestTime ? new Date(harvestTime).getTime() : now(),
      packTime: packTime ? new Date(packTime).getTime() : now(),
      supplier: config.roleNames[role],
      status: 0,
      createdAt: iso(now())
    }
    state.batches.set(batchId, batch)
    state.temps.set(batchId, [])
    state.certs.set(batchId, [])
    state.tracks.set(batchId, [])
    pushEvent('BatchCreated', { batchId })
    return batch
  },

  async logTemperature({ batchId, temperature, location, role }) {
    assertRole(role, ['logistics'])
    if (!state.batches.has(batchId)) throw Object.assign(new Error('批次不存在'), { status: 404 })
    const t = Number(temperature)
    const breach = t < TEMP_LOWER || t > TEMP_UPPER
    const rec = {
      timestamp: iso(now()),
      temperature: t,
      location: location || '未标注',
      reporter: config.roleNames[role],
      breach
    }
    state.temps.get(batchId).push(rec)
    if (breach) pushEvent('TemperatureBreach', { batchId, temperature: t, lower: TEMP_LOWER, upper: TEMP_UPPER })
    return rec
  },

  async storeCertificate({ batchId, certType, fileHash, role }) {
    assertRole(role, ['inspector', 'customs'])
    if (!state.batches.has(batchId)) throw Object.assign(new Error('批次不存在'), { status: 404 })
    const rec = {
      certType,
      fileHash,
      issuer: config.roleNames[role],
      timestamp: iso(now())
    }
    state.certs.get(batchId).push(rec)
    pushEvent('CertificateStored', { batchId, certType })
    return rec
  },

  async logTrack({ batchId, location, action, role }) {
    assertRole(role, ['supplier', 'logistics'])
    if (!state.batches.has(batchId)) throw Object.assign(new Error('批次不存在'), { status: 404 })
    const rec = {
      timestamp: iso(now()),
      location,
      action,
      reporter: config.roleNames[role]
    }
    state.tracks.get(batchId).push(rec)
    pushEvent('TrackLogged', { batchId, location })
    return rec
  },

  async updateStatus({ batchId, status, role }) {
    const s = Number(status)
    if (s === 4) assertRole(role, ['customs'])
    else assertRole(role, ['supplier', 'logistics', 'inspector', 'customs'])
    const batch = state.batches.get(batchId)
    if (!batch) throw Object.assign(new Error('批次不存在'), { status: 404 })
    batch.status = s
    pushEvent('StatusUpdated', { batchId, status: s })
    return batch
  },

  async getBatch(batchId) {
    const b = state.batches.get(batchId)
    if (!b) throw Object.assign(new Error('批次不存在'), { status: 404 })
    return b
  },

  async listBatches() {
    return Array.from(state.batches.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  },

  async getFullTrace(batchId) {
    const batch = await this.getBatch(batchId)
    const temps = state.temps.get(batchId) || []
    const certs = state.certs.get(batchId) || []
    const tracks = state.tracks.get(batchId) || []
    return {
      batch,
      temps,
      certs,
      tracks,
      breaches: temps.filter(t => t.breach).length,
      threshold: { lower: TEMP_LOWER, upper: TEMP_UPPER }
    }
  },

  async getEvents() {
    return state.events.slice(-50).reverse()
  }
}
