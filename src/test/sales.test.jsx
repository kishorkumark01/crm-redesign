import { describe, it, expect } from 'vitest'
import { reducer } from '../store/reducer'
import { buildInitialState } from '../data/seed'
import { calc, incentive, summarize, INITIAL_INCENTIVES } from '../data/sales'

describe('sales & finance rules', () => {
  it('converting a lead with an order value creates an order for that lead', () => {
    const s0 = buildInitialState()
    const lead = s0.leads.find((l) => l.name === 'Neha Verma')
    const s1 = reducer(s0, { type: 'UPDATE_STAGE', leadId: lead.id, to: 'Converted / Won', by: 'Rahul Kumar', details: [], order: { course: 'MBA (Full-time)', amt: 450000, disc: 0, payPct: 0.4, date: Date.now(), note: '' } })
    expect(s1.orders.length).toBe(s0.orders.length + 1)
    const o = s1.orders[0]
    expect(o.customer).toBe('Neha Verma')
    expect(calc(o).paid).toBe(180000)
    expect(calc(o).pend).toBe(270000)
  })

  it('a payment larger than the pending amount is refused by the store', () => {
    const s0 = buildInitialState()
    const o = s0.orders.find((x) => x.st === 'Confirmed')
    const s1 = reducer(s0, { type: 'RECORD_PAYMENT', id: o.id, amt: calc(o).fin + 1, method: 'UPI' })
    expect(s1).toBe(s0)
  })
  it('payments are refused on cancelled orders', () => {
    const s0 = buildInitialState()
    const c = s0.orders.find((x) => x.st === 'Cancelled')
    expect(reducer(s0, { type: 'RECORD_PAYMENT', id: c.id, amt: 100, method: 'Cash' })).toBe(s0)
  })

  it('recording a payment reduces the pending amount and moves the order to Processing', () => {
    const s0 = buildInitialState()
    const o = s0.orders.find((x) => x.st === 'Confirmed')
    const s1 = reducer(s0, { type: 'RECORD_PAYMENT', id: o.id, amt: 10000, method: 'UPI' })
    const o1 = s1.orders.find((x) => x.id === o.id)
    expect(calc(o1).pend).toBe(calc(o).pend - 10000)
    expect(o1.st).toBe('Processing')
  })

  it('cancelled orders contribute nothing to totals or incentives', () => {
    const s0 = buildInitialState()
    const c = s0.orders.find((x) => x.st === 'Cancelled')
    expect(calc(c).fin).toBeGreaterThan(0)
    expect(calc(c).pend).toBe(0)
    expect(incentive(c, INITIAL_INCENTIVES)).toEqual({ el: 0, ea: 0 })
    expect(summarize([c], INITIAL_INCENTIVES).n).toBe(0)
  })

  it('incentives: fixed bonus is earned once there is a payment', () => {
    const o = { amt: 100000, disc: 0, pay: [{ a: 50000 }], due: Date.now() + 1e9, st: 'Processing' }
    const rules = [{ id: 1, ty: 'fixed', v: 2000, on: 1 }, { id: 2, ty: 'pct', b: 'col', v: 1.5, on: 1 }]
    expect(incentive(o, rules)).toEqual({ el: 2000 + 1500, ea: 2000 + 750 })
  })
})
