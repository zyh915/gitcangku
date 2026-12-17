<script setup>
import { ref, onMounted } from 'vue'
import api, { currentRole } from '../api/client'
import { formatTime as fmt, certName } from '../gongju/utils'

const batchId = ref('DURIAN-2026-001')
const trace = ref(null)
const batches = ref([])
const err = ref('')
const msg = ref('')

const tempForm = ref({ temperature: '', location: '' })
const certForm = ref({ certType: 'QUARANTINE', fileHash: '' })
const trackForm = ref({ location: '', action: '' })

async function loadBatches() {
  try { batches.value = (await api.batches()).data } catch (e) { err.value = e.message }
}
async function query() {
  err.value = ''
  try { trace.value = (await api.trace(batchId.value)).data }
  catch (e) { err.value = e.response?.data?.error || e.message; trace.value = null }
}

async function act(fn, successMsg) {
  err.value = ''
  msg.value = ''
  try {
    await fn()
    msg.value = successMsg
    await query()
  } catch (e) { err.value = e.response?.data?.error || e.message }
}

async function logTemp() {
  await act(() => api.logTemperature(batchId.value, {
    temperature: Number(tempForm.value.temperature), location: tempForm.value.location
  }), '温度数据已上链')
  tempForm.value.temperature = ''
}
async function storeCert() {
  await act(() => api.storeCertificate(batchId.value, certForm.value), '单证哈希已存证')
  certForm.value.fileHash = ''
}
async function logTrack() {
  await act(() => api.logTrack(batchId.value, trackForm.value), '轨迹已上链')
  trackForm.value.location = ''
  trackForm.value.action = ''
}
async function release() {
  await act(() => api.updateStatus(batchId.value, { status: 4 }), '已放行，链上状态更新')
}

onMounted(() => { loadBatches(); query() })
</script>

<template>
  <div>
    <div class="page-head">
      <div>
        <div class="page-title">溯源查询</div>
        <div class="page-desc">输入批次号，一键查看链上完整流转链路与全部存证记录</div>
      </div>
    </div>

    <div v-if="err" class="msg err">{{ err }}</div>
    <div v-if="msg" class="msg ok">{{ msg }}</div>

    <div class="card">
      <div class="card-title">查询批次<span class="hint">选择已有批次或手动输入批次号</span></div>
      <div class="field-row">
        <select v-model="batchId" @change="query" style="min-width:220px">
          <option v-for="b in batches" :key="b.batchId" :value="b.batchId">{{ b.batchId }}</option>
        </select>
        <input v-model="batchId" placeholder="输入批次号" style="flex:1;min-width:180px" />
        <button class="btn" @click="query">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
          查询溯源
        </button>
      </div>
    </div>

    <template v-if="trace">
      <div class="stat-row">
        <div class="stat">
          <div class="stat-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2C8 6 5 9 5 13a7 7 0 0 0 14 0c0-4-3-7-7-11z"/><path d="M12 20v-6"/></svg></div>
          <div><div class="n" style="font-size:15px">{{ trace.batch.variety }}</div><div class="l">品种</div></div>
        </div>
        <div class="stat v2">
          <div class="stat-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/></svg></div>
          <div><div class="n" style="font-size:14px">{{ trace.batch.origin }}</div><div class="l">产地</div></div>
        </div>
        <div class="stat v3">
          <div class="stat-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 14.76V4a2 2 0 0 0-4 0v10.76a4 4 0 1 0 4 0z"/><path d="M12 8v5"/></svg></div>
          <div><div class="n">{{ trace.temps.length }}</div><div class="l">温控记录数</div></div>
        </div>
        <div class="stat v4">
          <div class="stat-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3L2 20h20L12 3z"/><path d="M12 9v5"/><circle cx="12" cy="17.5" r=".6"/></svg></div>
          <div><div class="n" :style="{ color: trace.breaches > 0 ? 'var(--status-danger)' : 'var(--status-success)' }">{{ trace.breaches }}</div><div class="l">断链告警次数</div></div>
        </div>
      </div>

      <div class="card">
        <div class="card-title">全链路轨迹<span class="hint">链上存证 · 按时间倒序</span></div>
        <ul class="timeline">
          <li v-for="(t, i) in [...trace.tracks].reverse()" :key="i">
            <div class="time">{{ fmt(t.timestamp) }}</div>
            <div class="main">{{ t.action }}</div>
            <div class="sub">{{ t.location }} · 上报节点：{{ t.reporter }}</div>
          </li>
          <li v-if="!trace.tracks.length"><div class="sub">暂无轨迹记录</div></li>
        </ul>
      </div>

      <div class="card">
        <div class="card-title">冷链温控记录<span class="hint">安全区间 {{ trace.threshold.lower }}℃ ~ {{ trace.threshold.upper }}℃</span></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>时间</th><th>温度</th><th>位置</th><th>上报节点</th><th>判定</th></tr></thead>
            <tbody>
              <tr v-for="(t, i) in trace.temps" :key="i">
                <td class="mono">{{ fmt(t.timestamp) }}</td>
                <td :style="{ color: t.breach ? 'var(--status-danger)' : 'var(--brand-deep)', fontWeight: 600 }">{{ t.temperature }}℃</td>
                <td>{{ t.location }}</td>
                <td class="mono">{{ t.reporter }}</td>
                <td><span :class="['badge', t.breach ? 'danger' : 'ok']">{{ t.breach ? '断链告警' : '正常' }}</span></td>
              </tr>
              <tr class="empty-row" v-if="!trace.temps.length"><td colspan="5">暂无温控记录</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-title">单证存证哈希<span class="hint">检验检疫 / 报关单</span></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>单证类型</th><th>文件哈希</th><th>签发节点</th><th>存证时间</th></tr></thead>
            <tbody>
              <tr v-for="(c, i) in trace.certs" :key="i">
                <td>{{ certName(c.certType) }}</td>
                <td class="hash">{{ c.fileHash }}</td>
                <td class="mono">{{ c.issuer }}</td>
                <td class="mono">{{ fmt(c.timestamp) }}</td>
              </tr>
              <tr class="empty-row" v-if="!trace.certs.length"><td colspan="4">暂无单证存证</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <div class="card">
      <div class="card-title">模拟业务方写入<span class="hint">切换顶部「当前操作节点」身份后操作</span></div>
      <div class="form-grid">
        <div class="field" v-if="currentRole.value === 'logistics'">
          <label>上报温度（℃）</label>
          <div class="field-row">
            <input v-model="tempForm.temperature" placeholder="如 -21.3" style="flex:1;min-width:90px" />
            <input v-model="tempForm.location" placeholder="位置" style="flex:1;min-width:90px" />
            <button class="btn" @click="logTemp">上报</button>
          </div>
        </div>
        <div class="field" v-if="currentRole.value === 'inspector' || currentRole.value === 'customs'">
          <label>存证单证哈希</label>
          <div class="field-row">
            <select v-model="certForm.certType"><option value="QUARANTINE">检验检疫证明</option><option value="CUSTOMS_DECLARATION">报关单</option></select>
            <input v-model="certForm.fileHash" placeholder="sha256:..." style="flex:1;min-width:120px" />
            <button class="btn" @click="storeCert">存证</button>
          </div>
        </div>
        <div class="field" v-if="currentRole.value === 'supplier' || currentRole.value === 'logistics'">
          <label>上报物流轨迹</label>
          <div class="field-row">
            <input v-model="trackForm.location" placeholder="位置" style="flex:1;min-width:90px" />
            <input v-model="trackForm.action" placeholder="动作" style="flex:1;min-width:90px" />
            <button class="btn" @click="logTrack">上报</button>
          </div>
        </div>
        <div class="field" v-if="currentRole.value === 'customs'">
          <label>海关放行</label>
          <div class="field-row"><button class="btn" @click="release">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M20 6L9 17l-5-5"/></svg>
            确认放行（状态 → 4）
          </button></div>
        </div>
      </div>
    </div>
  </div>
</template>
