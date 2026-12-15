import { describe, it, expect } from 'vitest'
import { reducer } from '../store/reducer'
import { buildInitialState } from '../data/seed'

const addLead = (s, extra = {}) => reducer(s, { type: 'ADD_LEAD', name: 'Greeting Test', source: 'Website', mobile: '9876500111', email: 'g@test.in', owner: '—', by: 'Rahul Kumar', ...extra })
const newLeadMessages = (s) => s.messages.filter((m) => m.lead === 'Greeting Test')

describe('automatic greetings', () => {
  it('a new lead queues the greetings for enabled "created" rules', () => {
    const s = addLead(buildInitialState())
    const msgs = newLeadMessages(s)
    expect(msgs.length).toBe(2) // rules r1 (WhatsApp) and r2 (email) are on
    expect(msgs.every((m) => m.st === 'Pending' && m.trig === 'Lead created')).toBe(true)
    expect(msgs[0].text).toContain('Greeting Test')
  })

  it('no greetings are queued when automation is switched off', () => {
    const s0 = buildInitialState()
    const s1 = addLead({ ...s0, cfg: { ...s0.cfg, auto: 0 } })
    expect(newLeadMessages(s1).length).toBe(0)
  })

  it('no greetings are queued for a lead whose greetings are paused', () => {
    const s0 = buildInitialState()
    const s1 = addLead(s0)
    const lead = s1.leads[0]
    const paused = reducer(s1, { type: 'TOGGLE_MUTE', leadId: lead.id })
    const s2 = reducer(paused, { type: 'ASSIGN_LEAD', leadId: lead.id, owner: 'Arun Kumar', by: 'Rahul Kumar' })
    expect(s2.messages.filter((m) => m.leadId === lead.id && m.trig === 'Lead assigned').length).toBe(0)
  })

  it('assignment queues "assigned" greetings', () => {
    const s0 = addLead(buildInitialState())
    const lead = s0.leads.find((l) => l.name === 'Greeting Test')
    const s1 = reducer(s0, { type: 'ASSIGN_LEAD', leadId: lead.id, owner: 'Arun Kumar', by: 'Rahul Kumar' })
    expect(s1.messages.filter((m) => m.leadId === lead.id && m.trig === 'Lead assigned').length).toBeGreaterThan(0)
  })

  it('with manager review on, automatic messages are held until approved', () => {
    const s0 = buildInitialState()
    const s1 = addLead({ ...s0, cfg: { ...s0.cfg, review: 1 } })
    const m = newLeadMessages(s1)[0]
    expect(m.hold).toBe(true)
    const later = { ...s1, messages: s1.messages.map((x) => ({ ...x, dueAt: 0 })) }
    expect(reducer(later, { type: 'TICK' }).messages.find((x) => x.id === m.id).st).toBe('Pending')
    const approved = reducer(s1, { type: 'APPROVE_MESSAGE', id: m.id, by: 'Rahul Kumar' })
    expect(approved.messages.find((x) => x.id === m.id).hold).toBe(false)
  })

  it('a queued message is delivered once its time has passed', () => {
    const s1 = addLead(buildInitialState())
    const due = { ...s1, messages: s1.messages.map((m) => (m.lead === 'Greeting Test' ? { ...m, dueAt: Date.now() - 1 } : m)) }
    const after = reducer(due, { type: 'TICK' })
    const delivered = after.messages.filter((m) => m.lead === 'Greeting Test')
    expect(delivered.every((m) => m.st === 'Delivered' || m.st === 'Failed')).toBe(true)
  })

  it('TICK returns the same state once nothing new is due', () => {
    const s0 = buildInitialState()
    const settled = reducer(s0, { type: 'TICK' }) // first tick may add alerts for seeded overdue items
    expect(reducer(settled, { type: 'TICK' })).toBe(settled)
  })

  it('a failed message can be retried and then goes out', () => {
    const s0 = buildInitialState()
    const failed = { ...s0, messages: s0.messages.map((m) => (m.st === 'Failed' ? { ...m, retried: false } : m)) }
    const m = failed.messages.find((x) => x.st === 'Failed')
    const retried = reducer(failed, { type: 'RETRY_MESSAGE', id: m.id })
    const r = retried.messages.find((x) => x.id === m.id)
    expect(r.st).toBe('Pending')
    const done = reducer({ ...retried, messages: retried.messages.map((x) => (x.id === m.id ? { ...x, dueAt: Date.now() - 1 } : x)) }, { type: "TICK" })
    expect(done.messages.find((x) => x.id === m.id).st).toBe('Delivered')
  })
})
