<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import api, { currentRole } from './api/client'

const route = useRoute()
const roles = ref([])
const chainInfo = ref('')
const chainOk = ref(false)
const refreshing = ref(false)

async function loadStatus () {
  try {
    const [r, h] = await Promise.all([api.roles(), api.health()])
    roles.value = r.data
    chainInfo.value = h.data.chain === 'fisco' ? '联盟链已连接' : `${h.data.chain} 模式`
    chainOk.value = true
  } catch (e) {
    chainInfo.value = '后端未连接'
    chainOk.value = false
  }
}

async function refreshAll () {
  refreshing.value = true
  await loadStatus()
  refreshing.value = false
}

onMounted(loadStatus)

const nav = [
  { path: '/dashboard', label: '批次看板', icon: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>' },
  { path: '/trace', label: '溯源查询', icon: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>' },
  { path: '/warning', label: '温控预警', icon: '<path d="M12 3L2 20h20L12 3z"/><path d="M12 9v5"/><circle cx="12" cy="17.5" r=".6"/>' },
  { path: '/nodes', label: '节点与账本', icon: '<rect x="3" y="4" width="18" height="6" rx="2"/><rect x="3" y="14" width="18" height="6" rx="2"/><path d="M7 7h.01M7 17h.01"/>' }
]
</script>

<template>
  <div class="app">
    <!-- 深色全高侧边栏 -->
    <aside class="sidebar">
      <div class="side-brand">
        <img class="side-logo" src="/pic2.png" alt="校徽" />
        <div class="side-brand-text">
          <div class="side-title">自贸港溯源系统</div>
          <div class="side-subtitle">区块链跨业务多方协同平台</div>
        </div>
      </div>

      <div class="side-nav">
        <div class="sidebar-label">工作台</div>
        <router-link v-for="item in nav" :key="item.path" :to="item.path"
          :class="['nav-item', { active: route.path === item.path }]">
          <span class="icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" v-html="item.icon" />
          </span>
          {{ item.label }}
        </router-link>
      </div>

      <div class="side-bottom">
        <button class="refresh-btn" @click="refreshAll" :disabled="refreshing">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3v6h-6"/>
          </svg>
          {{ refreshing ? '刷新中…' : '刷新全网状态' }}
        </button>
        <div :class="['link-status', { off: !chainOk }]">
          <span class="dot"></span>业务后端 4000 · {{ chainOk ? '已连接' : '未连接' }}
        </div>
      </div>
    </aside>

    <!-- 右侧主区 -->
    <div class="main">
      <header class="topbar">
        <div class="topbar-title">{{ route.meta.title || '工作台' }}</div>
        <div class="role-switch">
          <span :class="['chain-pill', { off: !chainOk }]"><span class="dot"></span>{{ chainInfo }}</span>
          <span class="label">当前操作节点</span>
          <select v-model="currentRole.value">
            <option v-for="r in roles" :key="r.key" :value="r.key">{{ r.name }}</option>
          </select>
        </div>
      </header>
      <main class="content">
        <router-view />
      </main>
    </div>
  </div>
</template>
