import axios from 'axios'

const api = axios.create({ baseURL: '/api', timeout: 10000 })

// 当前操作角色，由顶部导航栏切换，写入请求头供后端做权限校验
export const currentRole = { value: 'supplier' }

api.interceptors.request.use(config => {
  config.headers['x-role'] = currentRole.value
  return config
})

export default {
  health: () => api.get('/health'),
  roles: () => api.get('/roles'),
  batches: () => api.get('/batches'),
  createBatch: data => api.post('/batches', data),
  trace: id => api.get(`/batches/${encodeURIComponent(id)}/trace`),
  logTemperature: (id, data) => api.post(`/batches/${encodeURIComponent(id)}/temperature`, data),
  storeCertificate: (id, data) => api.post(`/batches/${encodeURIComponent(id)}/certificates`, data),
  logTrack: (id, data) => api.post(`/batches/${encodeURIComponent(id)}/tracks`, data),
  updateStatus: (id, data) => api.post(`/batches/${encodeURIComponent(id)}/status`, data),
  events: () => api.get('/events'),
  // 老师模板要求的接口
  jiankang: () => api.get('/jiankang'),
  nodeStatus: () => api.get('/jiedian/zhuangtai'),
  syncNodes: (juese = 'all') => api.post(`/jiedian/tongbu/${juese}`),
  ledger: () => api.get('/jiedian/qukuai')
}
