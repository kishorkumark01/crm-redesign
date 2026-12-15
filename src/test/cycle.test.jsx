import { describe, it, expect } from 'vitest'
import { reducer } from '../store/reducer'
import { buildInitialState } from '../data/seed'
import { conversionDays, orderToPaymentDays, firstContactMs, funnel } from '../data/cycle'
import { DY } from '../utils/format'

describe('sales-cycle measures from real dates', () => {
  it('conversion days run from lead creation to the Converted stage', () => {
    const s0 = buildInitialState()
    const lead = s0.leads.find((l) => l.stage !== 'Converted / Won')
    const created = lead.createdAt
    const s1 = reducer(s0, { type: 'UPDATE_STAGE', leadId: lead.id, to: 'Converted / Won', by: 'Arun Kumar', details: [] })
    const h = s1.stageHistory[lead.id][0]
    expect(conversionDays({ ...s1, leads: [{ ...lead, owner: 'Arun Kumar' }] }, 'Arun Kumar')).toBeCloseTo((h.t - created) / DY, 5)
  })
  it('order to payment days use the first payment date', () => {
    const s0 = buildInitialState()
    const o = s0.orders.find((x) => x.st === 'Completed' && x.pay.length)
    const expected = (o.pay[0].t - o.date) / DY
    const others = s0.orders.filter((x) => x.st !== 'Cancelled' && x.pay.length && x.ex === o.ex)
    expect(orderToPaymentDays(s0, o.ex)).toBeCloseTo(others.reduce((s, x) => s + (x.pay[0].t - x.date) / DY, 0) / others.length, 5)
    expect(expected).toBeDefined()
  })
  it('first contact is the time from assignment to the first call by that owner', () => {
    const s0 = buildInitialState()
    const at = Date.now() - 100 * 6e4
    const lead = s0.leads[0]
    const s1 = { ...s0, assignments: [{ leadId: lead.id, ex: 'Arun Kumar', at, c: 0 }], calls: [{ id: 'z', leadId: lead.id, by: 'Arun Kumar', t: at + 15 * 6e4, secs: 0, out: 'Connected', note: 'x', ext: '' }] }
    expect(firstContactMs(s1, 'Arun Kumar')).toBe(15 * 6e4)
  })
  it('the funnel counts a lead at every stage it has reached, even if it skipped others', () => {
    const s0 = buildInitialState()
    const lead = s0.leads.find((l) => l.stage !== 'Negotiation')
    const s1 = reducer(s0, { type: 'UPDATE_STAGE', leadId: lead.id, to: 'Negotiation', by: 'Arun Kumar', details: [] })
    const before = Object.fromEntries(funnel(s0).map(([st, n]) => [st, n]))
    const after = Object.fromEntries(funnel(s1).map(([st, n]) => [st, n]))
    expect(after['Negotiation']).toBe(before['Negotiation'] + 1)
    expect(after['New Lead']).toBe(before['New Lead'])
  })
  it('the first funnel row is the base: 100%', () => {
    expect(funnel(buildInitialState())[0][2]).toBe(100)
  })
})
