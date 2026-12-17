<script setup>
import { ref, onMounted, computed } from 'vue'
import api from '../api/client'
import { formatTime as fmt } from '../gongju/utils'

const events = ref([])
const batches = ref([])
const err = ref('')
const selected = ref('')
const trace = ref(null)

const breachEvents = computed(() => events.value.filter(e => e.type === 'TemperatureBreach'))

async function load() {
  try {
    const [e, b] = await Promise.all([api.events(), api.batches()])
    events.value = e.data
    batches.value = b.data
  } catch (e) { err.value = e.message }
}
async function inspect(id) {
  selected.value = id
  try { trace.value = (await api.trace(id)).data } catch (e) { err.value = e.message }
}
onMounted(load)
</script>

<template>
  <div>
    <div class="page-head">
      <div>
        <div class="page-title">温控预警</div>
        <div class="page-desc">冷链温度越界时合约自动标记断链并触发 TemperatureBreach 事件告警</div>
      </div>
    </div>

    <div v-if="err" class="msg err">{{ err }}</div>

    <div class="stat-row">
      <div class="stat v4">
        <div class="stat-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3L2 20h20L12 3z"/><path d="M12 9v5"/><circle cx="12" cy="17.5" r=".6"/></svg></div>
        <div><div class="n" :style="{ color: breachEvents.length ? 'var(--status-danger)' : 'var(--status-success)' }">{{ breachEvents.length }}</div><div class="l">累计断链告警</div></div>
      </div>
      <div class="stat">
        <div class="stat-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="1.6" fill="currentColor" stroke="none"/><circle cx="14" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="10" cy="18" r="1.6" fill="currentColor" stroke="none"/></svg></div>
        <div><div class="n">{{ events.length }}</div><div class="l">链上事件总数</div></div>
      </div>
      <div class="stat v2">
        <div class="stat-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 14.76V4a2 2 0 0 0-4 0v10.76a4 4 0 1 0 4 0z"/></svg></div>
        <div><div class="n" style="font-size:16px">-22 ~ -16℃</div><div class="l">冻品安全温区</div></div>
      </div>
      <div class="stat v3">
        <div class="stat-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7z"/><path d="M9 9l2 2 4-4"/></svg></div>
        <div><div class="n" style="font-size:16px">链上自动</div><div class="l">越界判定方式</div></div>
      </div>
    </div>

    <div class="card">
      <div class="card-title">告警事件流<span class="hint">TemperatureBreach · 合约自动发出</span></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>时间</th><th>批次号</th><th>越界温度</th><th>安全区间</th><th>操作</th></tr></thead>
          <tbody>
            <tr v-for="(e, i) in breachEvents" :key="i">
              <td class="mono">{{ fmt(e.time) }}</td>
              <td class="hash">{{ e.batchId }}</td>
              <td><span class="badge danger">{{ e.temperature }}℃</span></td>
              <td>-22℃ ~ -16℃</td>
              <td><button class="btn btn-ghost" @click="inspect(e.batchId)">查看溯源</button></td>
            </tr>
            <tr class="empty-row" v-if="!breachEvents.length"><td colspan="5">暂无断链告警，冷链全程正常</td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="card" v-if="trace">
      <div class="card-title">批次温控明细<span class="hint">{{ selected }}</span></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>时间</th><th>温度</th><th>位置</th><th>判定</th></tr></thead>
          <tbody>
            <tr v-for="(t, i) in trace.temps" :key="i">
              <td class="mono">{{ fmt(t.timestamp) }}</td>
              <td :style="{ color: t.breach ? 'var(--status-danger)' : 'var(--brand-deep)', fontWeight: 600 }">{{ t.temperature }}℃</td>
              <td>{{ t.location }}</td>
              <td><span :class="['badge', t.breach ? 'danger' : 'ok']">{{ t.breach ? '断链' : '正常' }}</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <div class="card-title">全部链上事件<span class="hint">共 {{ events.length }} 条</span></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>事件类型</th><th>批次号</th><th>时间</th></tr></thead>
          <tbody>
            <tr v-for="(e, i) in events" :key="i">
              <td><span class="badge info">{{ e.type }}</span></td>
              <td class="hash">{{ e.batchId }}</td>
              <td class="mono">{{ fmt(e.time) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
