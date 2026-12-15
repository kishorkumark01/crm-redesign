// Sales-cycle measures, computed from the real dates in the data (no estimates).
import { DY } from '../utils/format'
import { PTH } from './constants'
import { calc } from './sales'

const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)

// Time from assignment to the owner's first call on the lead, in ms.
export function firstContactMs(state, ex) {
  const xs = []
  state.assignments.forEach((a) => {
    if (ex && a.ex !== ex) return
    const first = state.calls.filter((c) => c.leadId === a.leadId && c.by === a.ex && c.t >= a.at).sort((p, q) => p.t - q.t)[0]
    if (first) xs.push(first.t - a.at)
  })
  return avg(xs)
}

// Days from the lead being created to it reaching Converted / Won (only leads that went through that stage).
export function conversionDays(state, ex) {
  const xs = []
  state.leads.forEach((l) => {
    if (ex && l.owner !== ex) return
    const h = (state.stageHistory[l.id] || []).find((x) => x.to === 'Converted / Won')
    if (h) xs.push((h.t - l.createdAt) / DY)
  })
  return avg(xs)
}

// Days from the order date to its first payment (non-cancelled orders with a payment).
export function orderToPaymentDays(state, ex) {
  const xs = []
  state.orders.forEach((o) => {
    if (o.st === 'Cancelled' || !o.pay.length || (ex && o.ex !== ex)) return
    xs.push((o.pay[0].t - o.date) / DY)
  })
  return avg(xs)
}

// How many leads have reached each pipeline stage at some point (current stage or any recorded change to it).
export function funnel(state, ex) {
  const leads = state.leads.filter((l) => !ex || l.owner === ex)
  const reached = (l, stage) => l.stage === stage || (state.stageHistory[l.id] || []).some((h) => h.to === stage)
  const counts = PTH.map((s) => [s, leads.filter((l) => reached(l, s)).length])
  const top = counts[0]?.[1] || 0
  return counts.map(([s, n]) => [s, n, top ? Math.round((n / top) * 100) : 0])
}

export function cycleFor(state, ex) {
  const orders = state.orders.filter((o) => o.st !== 'Cancelled' && (!ex || o.ex === ex))
  const won = state.leads.filter((l) => (!ex || l.owner === ex) && l.stage === 'Converted / Won').length
  const total = state.leads.filter((l) => !ex || l.owner === ex).length
  const aov = orders.length ? orders.reduce((s, o) => s + calc(o).fin, 0) / orders.length : null
  return {
    fc: firstContactMs(state, ex),
    cd: conversionDays(state, ex),
    pd: orderToPaymentDays(state, ex),
    orders: orders.length,
    aov,
    rate: total ? Math.round((won / total) * 100) : 0,
  }
}
