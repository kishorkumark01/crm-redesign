import { describe, it, expect } from 'vitest'
import { reducer } from '../store/reducer'
import { buildInitialState } from '../data/seed'
import { execEarnings, monthlyTarget, monthKey } from '../data/sales'

describe('incentive payouts and monthly targets', () => {
  it('a payout cannot exceed the pending incentive', () => {
    const s0 = buildInitialState()
    const pend = execEarnings(s0, 'Arun Kumar').pend
    expect(reducer(s0, { type: 'RECORD_PAYOUT', ex: 'Arun Kumar', amt: pend + 1, mode: 'UPI', ref: 'X1' })).toBe(s0)
  })
  it('a valid payout reduces the pending amount', () => {
    const s0 = buildInitialState()
    const pend = execEarnings(s0, 'Arun Kumar').pend
    const s1 = reducer(s0, { type: 'RECORD_PAYOUT', ex: 'Arun Kumar', amt: 500, mode: 'UPI', ref: 'UPI-9' })
    expect(s1.payouts.length).toBe(s0.payouts.length + 1)
    expect(execEarnings(s1, 'Arun Kumar').pend).toBe(pend - 500)
  })
  it('a payout needs a reference', () => {
    const s0 = buildInitialState()
    expect(reducer(s0, { type: 'RECORD_PAYOUT', ex: 'Arun Kumar', amt: 100, mode: 'Cash', ref: '' })).toBe(s0)
  })
  it('a bonus is only earned once its month has closed', () => {
    const s0 = buildInitialState()
    const now = monthKey(Date.now())
    const s1 = { ...s0, orders: [{ ...s0.orders[0], ex: 'Priya Sharma', st: 'Completed', amt: 400000, disc: 0, date: Date.now(), pay: [] }] }
    expect(monthlyTarget(s1, 'Priya Sharma', now).earned).toBe(0)
    expect(monthlyTarget(s1, 'Priya Sharma', now).bonus).toBeGreaterThan(0)
  })
  it('crossing 125% earns the higher tier once the month closes', () => {
    const s0 = buildInitialState()
    const past = new Date(); past.setMonth(past.getMonth() - 1)
    const s1 = { ...s0, orders: [{ ...s0.orders[0], ex: 'Priya Sharma', st: 'Completed', amt: 400000, disc: 0, date: past.getTime(), pay: [] }] }
    const m = monthlyTarget(s1, 'Priya Sharma', monthKey(past.getTime()))
    expect(m.closed).toBe(true)
    expect(m.earned).toBe(25000)
  })
})
