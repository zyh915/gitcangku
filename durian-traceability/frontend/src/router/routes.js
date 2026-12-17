import { createRouter, createWebHistory } from 'vue-router'
import Dashboard from '../pages/Dashboard.vue'
import Trace from '../pages/Trace.vue'
import Warning from '../pages/Warning.vue'
import Nodes from '../pages/Nodes.vue'

export default createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/dashboard' },
    { path: '/dashboard', component: Dashboard, meta: { title: '批次看板' } },
    { path: '/trace', component: Trace, meta: { title: '溯源查询' } },
    { path: '/warning', component: Warning, meta: { title: '温控预警' } },
    { path: '/nodes', component: Nodes, meta: { title: '节点与账本' } }
  ]
})
