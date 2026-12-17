<script setup>
import { ref, onMounted } from 'vue'
import api from '../api/client'
import { formatTime as fmt } from '../gongju/utils'

const health = ref(null)
const nodes = ref(null)
const ledger = ref(null)
const err = ref('')
const syncMsg = ref('')
const syncing = ref(false)

async function load() {
  err.value = ''
  try {
    const [h, n, l] = await Promise.all([api.jiankang(), api.nodeStatus(), api.ledger()])
    health.value = h.data
    nodes.value = n.data
    ledger.value = l.data
  } catch (e) { err.value = e.response?.data?.error || e.message }
}

async function sync() {
  syncing.value = true
  syncMsg.value = ''
  try {
    const r = await api.syncNodes()
    syncMsg.value = r.data.message
    await load()
  } catch (e) { err.value = e.response?.data?.error || e.message }
  finally { syncing.value = false }
}

const short = a => a && a.length > 14 ? `${a.slice(0, 8)}…${a.slice(-6)}` : a
onMounted(load)
</script>

<template>
  <div>
    <div class="page-head">
      <div>
        <div class="page-title">节点与账本</div>
        <div class="page-desc">4 方业务节点在线状态、链上区块账本，数据实时读取自区块链节点</div>
      </div>
      <button class="btn" @click="sync" :disabled="syncing">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.3 6.7"/><path d="M20 4v7h-7"/></svg>
        {{ syncing ? '同步中…' : '触发节点同步' }}
      </button>
    </div>

    <div v-if="err" class="msg err">{{ err }}</div>
    <div v-if="syncMsg" class="msg ok">{{ syncMsg }}</div>

    <div class="stat-row">
      <div class="stat">
        <div class="stat-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="6" rx="2"/><rect x="3" y="14" width="18" height="6" rx="2"/><path d="M7 7h.01M7 17h.01"/></svg></div>
        <div><div class="n">{{ nodes ? nodes.online + '/' + nodes.total : '-' }}</div><div class="l">在线节点</div></div>
      </div>
      <div class="stat v2">
        <div class="stat-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg></div>
        <div><div class="n">{{ health ? health.blockNumber ?? '-' : '-' }}</div><div class="l">当前区块高度</div></div>
      </div>
      <div class="stat v3">
        <div class="stat-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l9 5-9 5-9-5 9-5z"/><path d="M3 12l9 5 9-5M3 17l9 5 9-5"/></svg></div>
        <div><div class="n" style="font-size:14px">{{ health ? health.chain : '-' }}</div><div class="l">区块链方案</div></div>
      </div>
      <div class="stat v4">
        <div class="stat-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z"/><path d="M12 6v6l4 2"/></svg></div>
        <div><div class="n" style="font-size:14px">{{ health ? '网络 ' + (health.networkId || '-') : '-' }}</div><div class="l">链网络 ID</div></div>
      </div>
    </div>

    <div class="card">
      <div class="card-title">联盟链节点状态<span class="hint">GET /api/jiedian/zhuangtai · 4 节点实时巡检</span></div>
      <div class="node-grid">
        <div class="node-card" v-for="n in (nodes ? nodes.nodes : [])" :key="n.key">
          <div class="node-head">
            <span :class="['node-dot', n.registered ? 'on' : 'off']"></span>
            <span class="node-name">{{ n.name }}</span>
            <span :class="['badge', n.registered ? 'ok' : 'danger']">{{ n.status }}</span>
          </div>
          <div class="node-row"><span>链上角色</span><b>{{ n.role }}</b></div>
          <div class="node-row"><span>节点地址</span><b class="hash">{{ short(n.address) }}</b></div>
          <div class="node-row"><span>账户余额</span><b>{{ n.balance }} ETH</b></div>
          <div class="node-row"><span>接入地址</span><b class="hash">{{ n.rpc }}</b></div>
        </div>
      </div>
      <div class="empty-row" v-if="!nodes">节点状态读取失败，请确认后端与区块链节点已启动</div>
    </div>

    <div class="card">
      <div class="card-title">区块链账本<span class="hint">GET /api/jiedian/qukuai · 最近 {{ ledger ? ledger.blocks.length : 0 }} 个区块（含业务数据）</span></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>区块高度</th><th>商品批次</th><th>业务主体</th><th>上链事件</th><th>区块哈希</th><th>上链时间</th></tr></thead>
          <tbody>
            <tr v-for="b in (ledger ? ledger.blocks : [])" :key="b.number">
              <td><span class="badge info">#{{ b.number }}</span></td>
              <td class="mono">{{ b.batchId || '—' }}</td>
              <td>{{ b.huowu || '系统' }}</td>
              <td>{{ b.shijian || '-' }}</td>
              <td class="hash" :title="b.hash">{{ short(b.hash) }}</td>
              <td class="mono">{{ fmt(b.time) }}</td>
            </tr>
            <tr class="empty-row" v-if="!ledger || !ledger.blocks.length"><td colspan="6">暂无区块数据（mock 模式或链未启动）</td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <div class="card-title">后端健康信息<span class="hint">GET /api/jiankang</span></div>
      <pre class="json-box">{{ health ? JSON.stringify(health, null, 2) : '-' }}</pre>
    </div>
  </div>
</template>
