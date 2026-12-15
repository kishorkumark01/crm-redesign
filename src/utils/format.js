// Date / number helpers ported 1:1 from the original index.html
export const NM = 6e4
export const DY = 864e5
export const p2 = (n) => String(n).padStart(2, '0')
export const MN = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
export const DWN = 'Mon Tue Wed Thu Fri Sat Sun'.split(' ')
export const fT = (t) => {
  const d = new Date(t), h = d.getHours()
  return (h % 12 || 12) + ':' + p2(d.getMinutes()) + (h < 12 ? ' AM' : ' PM')
}
export const fD = (t) => {
  const d = new Date(t)
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()] + ', ' + d.getDate() + ' ' + MN[d.getMonth()]
}
export const ymd = (t) => {
  const d = new Date(t)
  return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate())
}
export const sod = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return +d }
export const xd0 = () => sod(Date.now())
export const xat = (o, h, m = 0) => xd0() + o * DY + (h * 60 + m) * 6e4
export const xsn = (m) => Math.ceil((Date.now() + m * 6e4) / 3e5) * 3e5
export const nabs = (t) => fD(t) + ', ' + fT(t)
export const nrel = (t) => {
  const d = Date.now() - t
  return d < NM ? 'Just now' : d < 36e5 ? Math.floor(d / NM) + ' min ago' : d < DY ? Math.floor(d / 36e5) + ' h ago' : Math.floor(d / DY) + ' d ago'
}
export const nmin = (ms) => {
  const m = Math.max(1, Math.round(ms / NM))
  return m < 60 ? m + ' min' : m < 1440 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '') : Math.round(m / 1440) + ' day' + (m >= 2160 ? 's' : '')
}
export const nowStr = () =>
  new Date().toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(' at ', ', ')
export const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN')
export const tfm = (s) => Math.floor(s / 60) + ':' + p2(Math.round(s % 60))
export const hh = (x) => [...x].reduce((a, c) => a + c.charCodeAt(0), 0)
export const uid = (p = 'id') => p + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3)
export const initials = (n) => n.split(/\s+/).slice(0, 2).map((w) => w[0]).join('')
export const AC = ['var(--brand)', 'var(--teal)', 'var(--amber)', 'var(--bad)', 'var(--blue)', 'var(--ok)']

// Quiet hours: messages are only sent between 9 AM and 8 PM. Anything due outside those hours waits until 9 AM.
export const QUIET_START = 9
export const QUIET_END = 20
export function quietAdjust(t, on) {
  if (!on) return t
  const d = new Date(t)
  const h = d.getHours()
  if (h >= QUIET_START && h < QUIET_END) return t
  if (h >= QUIET_END) d.setDate(d.getDate() + 1)
  d.setHours(QUIET_START, 0, 0, 0)
  return d.getTime()
}
