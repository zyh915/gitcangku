// 前端工具函数

export function formatTime(t) {
  return t ? new Date(t).toLocaleString('zh-CN', { hour12: false }) : '-'
}

export const STATUS_TEXT = ['已创建', '运输中', '已到港', '已检疫', '已放行']

export function statusClass(s) {
  return s === 4 ? 'ok' : s === 0 ? 'info' : 'warn'
}

export function certName(t) {
  return t === 'QUARANTINE' ? '检验检疫证明' : '报关单'
}
