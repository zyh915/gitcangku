<script setup>
import { ref, onMounted, computed } from 'vue'
import api, { currentRole } from '../api/client'
import { formatTime as fmt, STATUS_TEXT, statusClass } from '../gongju/utils'
const statusText = s => STATUS_TEXT[s] || '未知'

const batches = ref([])
const msg = ref('')
const err = ref('')
const form = ref({ batchId: '', origin: '', variety: '泰国金枕榴莲', harvestTime: '', packTime: '' })

const breachBatches = computed(() => batches.value.filter(b => b.status < 4).length)

async function load() {
  try { batches.value = (await api.batches()).data } catch (e) { err.value = e.message }
}

async function create() {
  msg.value = ''
  err.value = ''
  try {
    await api.createBatch({
      batchId: form.value.batchId,
      origin: form.value.origin,
      variety: form.value.variety,
      harvestTime: form.value.harvestTime ? new Date(form.value.harvestTime).toISOString() : undefined,
      packTime: form.value.packTime ? new Date(form.value.packTime).toISOString() : undefined
    })
    msg.value = `批次 ${form.value.batchId} 已创建并上链`
    form.value.batchId = ''
    form.value.origin = ''
    await load()
  } catch (e) { err.value = e.response?.data?.error || e.message }
}

onMounted(load)
</script>

<template>
  <div>
    <div class="page-head">
      <div>
        <div class="page-title">批次看板</div>
        <div class="page-desc">所有批次数据均来自链上存证，按业务方角色写入，不可篡改</div>
      </div>
    </div>

    <div v-if="err" class="msg err">{{ err }}</div>
    <div v-if="msg" class="msg ok">{{ msg }}</div>

    <div class="stat-row">
      <div class="stat">
        <div class="stat-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l9 5-9 5-9-5 9-5z"/><path d="M3 12l9 5 9-5M3 17l9 5 9-5"/></svg></div>
        <div><div class="n">{{ batches.length }}</div><div class="l">链上批次总数</div></div>
      </div>
      <div class="stat v2">
        <div class="stat-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg></div>
        <div><div class="n">{{ batches.filter(b => b.status === 4).length }}</div><div class="l">海关已放行</div></div>
      </div>
      <div class="stat v3">
        <div class="stat-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></div>
        <div><div class="n">{{ breachBatches }}</div><div class="l">流程中批次</div></div>
      </div>
      <div class="stat v4">
        <div class="stat-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="6" rx="2"/><rect x="3" y="14" width="18" height="6" rx="2"/><path d="M7 7h.01M7 17h.01"/></svg></div>
        <div><div class="n">4</div><div class="l">联盟链节点</div></div>
      </div>
    </div>

    <div class="card">
      <div class="card-title">溯源业务流程<span class="hint">四方节点协同 · 全程链上留痕</span></div>
      <div class="step-flow">
        <span class="step on"><span class="n">1</span>供应商建批</span><span class="step-arrow">›</span>
        <span class="step"><span class="n">2</span>冷链温控</span><span class="step-arrow">›</span>
        <span class="step"><span class="n">3</span>到港检疫</span><span class="step-arrow">›</span>
        <span class="step"><span class="n">4</span>海关放行</span>
      </div>
    </div>

    <div class="card" v-if="currentRole.value === 'supplier'">
      <div class="card-title">新建批次<span class="hint">泰国供应商节点操作</span></div>
      <div class="form-grid">
        <div class="field"><label>批次号</label><input v-model="form.batchId" placeholder="如 DURIAN-2026-003" /></div>
        <div class="field"><label>产地</label><input v-model="form.origin" placeholder="如 泰国尖竹汶府 C1 果园" /></div>
        <div class="field"><label>品种</label><input v-model="form.variety" /></div>
        <div class="field"><label>采摘时间</label><input type="datetime-local" v-model="form.harvestTime" /></div>
      </div>
      <div style="margin-top:16px"><button class="btn" @click="create">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
        创建并上链
      </button></div>
    </div>

    <div class="card">
      <div class="card-title">批次列表<span class="hint">共 {{ batches.length }} 条</span></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>批次号</th><th>品种</th><th>产地</th><th>当前状态</th><th>采摘时间</th></tr></thead>
          <tbody>
            <tr v-for="b in batches" :key="b.batchId">
              <td class="mono">{{ b.batchId }}</td>
              <td>{{ b.variety }}</td>
              <td>{{ b.origin }}</td>
              <td><span :class="['badge', statusClass(b.status)]">{{ statusText(b.status) }}</span></td>
              <td>{{ fmt(b.harvestTime) }}</td>
            </tr>
            <tr class="empty-row" v-if="!batches.length"><td colspan="5">暂无批次，切换为「泰国供应商」节点创建第一个批次</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
