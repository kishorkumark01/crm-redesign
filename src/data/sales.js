// Sales & Finance data and rules, ported from the original demo (course prices, incentive rules, payment methods).
export const COURSES = [
  ['MBA (Full-time)', 450000], ['PGDM Marketing', 320000], ['B.Tech Counselling Package', 180000], ['Data Science Certification', 95000],
  ['Digital Marketing Diploma', 60000], ['Study Abroad Package', 140000], ['Test Prep Course', 35000], ['Executive MBA', 620000],
]
export const PAY_METHODS = ['UPI', 'Card', 'Bank transfer', 'Cheque', 'Cash']
export const ORDER_STATUS = ['Confirmed', 'Processing', 'Completed', 'Cancelled']
export const PAY_COLOR = { Paid: 'var(--ok)', 'Partially Paid': 'var(--blue)', Pending: 'var(--warn)', Overdue: 'var(--bad)', '—': 'var(--muted)' }
export const ORDER_COLOR = { Confirmed: 'var(--tx2)', Processing: 'var(--cyan)', Completed: 'var(--ok)', Cancelled: 'var(--muted)' }

// Incentive rules, as in the original. "col" = % of collected amount, "ord" = % of order value.
export const INITIAL_INCENTIVES = [
  { id: 1, name: 'Fixed bonus per successful order', ty: 'fixed', v: 2000, on: 1 },
  { id: 2, name: 'Commission on collected amount', ty: 'pct', b: 'col', v: 1.5, on: 1 },
  { id: 3, name: 'Commission on order value (paid in full)', ty: 'pct', b: 'ord', v: 0.5, on: 0 },
]

// Derived figures for one order. Cancelled orders count for nothing.
export function calc(o, now = Date.now()) {
  const c = o.st === 'Cancelled'
  const paid = c ? 0 : o.pay.reduce((s, p) => s + p.a, 0)
  const fin = o.amt - (o.disc || 0)
  const pend = c ? 0 : Math.max(0, fin - paid)
  const ps = c ? '—' : pend === 0 ? 'Paid' : o.due < now ? 'Overdue' : paid > 0 ? 'Partially Paid' : 'Pending'
  return { c, paid, fin, pend, ps }
}

// Incentive earned / eligible for one order under the current rules.
export function incentive(o, rules) {
  const x = calc(o)
  if (x.c) return { el: 0, ea: 0 }
  return rules.filter((r) => r.on).reduce((acc, r) => {
    const fixed = r.ty === 'fixed'
    const el = fixed ? r.v : (x.fin * r.v) / 100
    const ea = fixed ? (x.paid > 0 ? r.v : 0) : r.b === 'col' ? (x.paid * r.v) / 100 : x.pend === 0 ? el : 0
    return { el: acc.el + Math.round(el), ea: acc.ea + Math.round(ea) }
  }, { el: 0, ea: 0 })
}

// Totals over a list of orders.
export function summarize(orders, rules) {
  const live = orders.filter((o) => o.st !== 'Cancelled')
  const xs = live.map((o) => calc(o))
  const sum = (f) => xs.reduce((s, x) => s + f(x), 0)
  const inc = orders.reduce((a, o) => { const i = incentive(o, rules); return { el: a.el + i.el, ea: a.ea + i.ea } }, { el: 0, ea: 0 })
  return {
    n: live.length, cx: orders.length - live.length,
    net: sum((x) => x.fin), paid: sum((x) => x.paid), pend: sum((x) => x.pend),
    overdueN: live.filter((o, i) => xs[i].ps === 'Overdue').length,
    overdue: live.reduce((s, o, i) => s + (xs[i].ps === 'Overdue' ? xs[i].pend : 0), 0),
    aov: live.length ? sum((x) => x.fin) / live.length : 0,
    rate: sum((x) => x.fin) ? Math.round((sum((x) => x.paid) / sum((x) => x.fin)) * 100) : 0,
    el: inc.el, ea: inc.ea,
  }
}

// ---- Monthly targets, bonus tiers and payouts (ported from the original's incentive rules) ----
export const INITIAL_SETTINGS = () => ({
  on: 1,
  targets: { 'Arun Kumar': 250000, 'Priya Sharma': 250000, 'Sneha Kapoor': 250000 },
  t1: [100, 10000], // achieved % from which the first bonus applies, and bonus amount
  t2: [125, 25000],
})
export const monthKey = (t) => { const d = new Date(t); return d.getFullYear() * 100 + d.getMonth() + 1 }
export const monthLabel = (k) => new Date(Math.floor(k / 100), (k % 100) - 1, 1).toLocaleString('en-IN', { month: 'short', year: 'numeric' })
export const lastMonths = (n = 6) => {
  const d = new Date(); const out = []
  for (let i = n - 1; i >= 0; i--) { const m = new Date(d.getFullYear(), d.getMonth() - i, 1); out.push(m.getFullYear() * 100 + m.getMonth() + 1) }
  return out
}

// One executive's result for one calendar month. Bonus is earned only once the month has closed.
export function monthlyTarget(state, ex, k) {
  const cfg = state.incentiveSettings
  const net = state.orders.filter((o) => o.ex === ex && o.st !== 'Cancelled' && monthKey(o.date) === k).reduce((s, o) => s + calc(o).fin, 0)
  const T = cfg.targets[ex] || 0
  const p = T ? (net / T) * 100 : 0
  const bonus = !cfg.on || !T ? 0 : p >= cfg.t2[0] ? cfg.t2[1] : p >= cfg.t1[0] ? cfg.t1[1] : 0
  const closed = k < monthKey(Date.now())
  return { k, net, T, p, bonus, closed, earned: closed ? bonus : 0 }
}

// Everything an executive has earned, is eligible for, has been paid and still has pending.
export function execEarnings(state, ex) {
  const oi = state.orders.filter((o) => o.ex === ex && o.st !== 'Cancelled').reduce((a, o) => {
    const i = incentive(o, state.incentives)
    return { el: a.el + i.el, ea: a.ea + i.ea }
  }, { el: 0, ea: 0 })
  const months = [...new Set(state.orders.filter((o) => o.ex === ex).map((o) => monthKey(o.date)))]
  const mt = months.map((k) => monthlyTarget(state, ex, k))
  const el = oi.el + mt.reduce((s, m) => s + m.bonus, 0)
  const ea = oi.ea + mt.reduce((s, m) => s + m.earned, 0)
  const paid = state.payouts.filter((p) => p.ex === ex).reduce((s, p) => s + p.amt, 0)
  return { el, ea, paid, pend: Math.max(0, ea - paid) }
}
