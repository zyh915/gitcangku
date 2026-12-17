/**
 * 一键生成演示数据（Hardhat 链重启后可重新执行）
 * 用法：在 backend 目录执行 npm run seed
 * 依赖：业务后端已启动（默认 http://127.0.0.1:4000）
 */
const JICHU_URL = process.env.API_BASE || 'http://127.0.0.1:4000/api'

async function qingqiu(lujing, fangfa, role, body) {
  const xiangying = await fetch(`${JICHU_URL}${lujing}`, {
    method: fangfa,
    headers: {
      'Content-Type': 'application/json',
      'x-role': role
    },
    body: body ? JSON.stringify(body) : undefined
  })
  const wenben = await xiangying.text()
  let shuju = null
  try {
    shuju = wenben ? JSON.parse(wenben) : null
  } catch (err) {
    shuju = { error: wenben }
  }
  if (!xiangying.ok) {
    throw new Error(`${fangfa} ${lujing} 失败（${xiangying.status}）：${shuju?.error || wenben}`)
  }
  return shuju
}

async function chuangjianPici(pici) {
  return qingqiu('/batches', 'POST', 'supplier', pici)
}

async function zhixing() {
  console.log('========== 开始生成榴莲溯源演示数据 ==========')

  // 批次一：完整流程（含一次温控越界告警）
  const piciYi = await chuangjianPici({
    batchId: 'REPORT-DEMO-001',
    variety: '泰国金枕榴莲',
    origin: '泰国尖竹汶府',
    harvestTime: '2026-12-01T08:00:00+07:00',
    packTime: '2026-12-01T14:30:00+07:00'
  })
  console.log('批次建档：', piciYi.batchId)

  await qingqiu('/batches/REPORT-DEMO-001/tracks', 'POST', 'supplier', {
    location: '泰国廉差邦港',
    action: '装船发运'
  })
  await qingqiu('/batches/REPORT-DEMO-001/temperature', 'POST', 'logistics', {
    temperature: -19.5,
    location: '冷链集装箱 TCKU-3382'
  })
  await qingqiu('/batches/REPORT-DEMO-001/temperature', 'POST', 'logistics', {
    temperature: -18.4,
    location: '南海航线 12.3°N 110.5°E'
  })
  await qingqiu('/batches/REPORT-DEMO-001/tracks', 'POST', 'logistics', {
    location: '海口秀英港',
    action: '到港卸货'
  })
  await qingqiu('/batches/REPORT-DEMO-001/temperature', 'POST', 'logistics', {
    temperature: -15.8,
    location: '保税仓 A-03 货位'
  })
  await qingqiu('/batches/REPORT-DEMO-001/certificates', 'POST', 'inspector', {
    certType: 'QUARANTINE',
    fileHash: 'a3f1c9d8e7b6a5f4c3d2e1f0a9b8c7d6e5f4a3b2c1d0e9f8a7b6c5d4e3f2a1b0'
  })
  await qingqiu('/batches/REPORT-DEMO-001/status', 'POST', 'inspector', { status: 3 })
  await qingqiu('/batches/REPORT-DEMO-001/certificates', 'POST', 'customs', {
    certType: 'CUSTOMS_DECLARATION',
    fileHash: 'b7e2d4c6a8f0e1d3c5b7a9f2e4d6c8b0a2f4e6d8c0b2a4f6e8d0c2b4a6f8e0d2'
  })
  await qingqiu('/batches/REPORT-DEMO-001/status', 'POST', 'customs', { status: 4 })

  // 批次二：运输中
  await chuangjianPici({
    batchId: 'REPORT-DEMO-002',
    variety: '泰国金枕榴莲',
    origin: '泰国罗勇府',
    harvestTime: '2026-12-03T07:20:00+07:00',
    packTime: '2026-12-03T13:10:00+07:00'
  })
  await qingqiu('/batches/REPORT-DEMO-002/temperature', 'POST', 'logistics', {
    temperature: -20.1,
    location: '冷链集装箱 TCLU-7710'
  })
  await qingqiu('/batches/REPORT-DEMO-002/tracks', 'POST', 'logistics', {
    location: '泰国廉差邦港',
    action: '装船发运'
  })

  const qukuai = await qingqiu('/jiedian/qukuai', 'GET', 'supplier')
  console.log(`========== 演示数据生成完成，当前区块高度：${qukuai.blockNumber} ==========`)
}

zhixing().catch((cuowu) => {
  console.error('演示数据生成失败：', cuowu.message)
  process.exit(1)
})
