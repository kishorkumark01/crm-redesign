import { describe, it, expect } from 'vitest'
import { reducer } from '../store/reducer'
import { buildInitialState } from '../data/seed'
import { evaluateNotifications } from '../store/notifications'

const NM = 6e4
const withFollowup = (s, dueOffsetMin, ex = 'Arun Kumar') => reducer(s, { type: 'ADD_FOLLOWUP', leadId: s.leads[0].id, task: 'Test call', ex, due: Date.now() + dueOffsetMin * NM })

describe('notification rule engine', () => {
  it('a follow-up due within the reminder window notifies the executive once', () => {
    const s0 = buildInitialState()
    const s1 = withFollowup({ ...s0, ns: { ...s0.ns, fub: 30 } }, 10)
    const s2 = evaluateNotifications(s1)
    const reminders = s2.notifications.filter((n) => n.cat === 'Follow-up Reminder' && n.u === 'Arun Kumar' && n.body.includes('Test call'))
    expect(reminders.length).toBe(1)
    expect(evaluateNotifications(s2)).toBe(s2) // no duplicate on the next tick
  })

  it('a follow-up due far in the future does not notify yet', () => {
    const s0 = buildInitialState()
    const s1 = withFollowup({ ...s0, ns: { ...s0.ns, fub: 30 } }, 500)
    expect(evaluateNotifications(s1).notifications.some((n) => n.body?.includes('Test call'))).toBe(false)
  })

  it('a missed follow-up after the grace period notifies once', () => {
    const s0 = buildInitialState()
    const s1 = withFollowup({ ...s0, ns: { ...s0.ns, miss: 1, grace: 0 } }, -5)
    const fid = s1.followups[0].id
    const s2 = evaluateNotifications(s1)
    expect(s2.notifications.filter((n) => n.cat === 'Missed Deadline' && n.fid === fid).length).toBe(1)
    expect(evaluateNotifications(s2)).toBe(s2)
  })

  it('lead assignment notices are switched off by the settings', () => {
    const s0 = buildInitialState()
    const lead = s0.leads.find((l) => l.owner === '—') || s0.leads[0]
    const s1 = reducer({ ...s0, ns: { ...s0.ns, asg: 0 } }, { type: 'ASSIGN_LEAD', leadId: lead.id, owner: 'Priya Sharma', by: 'Rahul Kumar' })
    const created = s1.notifications.filter((n) => !s0.notifications.includes(n))
    expect(created.filter((n) => n.cat === 'Lead Assignment').length).toBe(0)
    const s2 = reducer({ ...s0, ns: { ...s0.ns, asg: 1 } }, { type: 'ASSIGN_LEAD', leadId: lead.id, owner: 'Priya Sharma', by: 'Rahul Kumar' })
    expect(s2.notifications.filter((n) => !s0.notifications.includes(n) && n.cat === 'Lead Assignment').length).toBe(1)
  })

  it('a lead not contacted after the set time raises a manager alert', () => {
    const s0 = buildInitialState()
    const lead = s0.leads[0]
    const s1 = { ...s0, calls: [], assignments: [{ leadId: lead.id, ex: 'Arun Kumar', at: Date.now() - 60 * NM, c: 0 }] }
    const s2 = evaluateNotifications({ ...s1, ns: { ...s1.ns, mgr: 1, unc: 30 } })
    expect(s2.notifications.some((n) => n.kind === 'Not contacted' && n.title.includes(lead.name))).toBe(true)
  })

  it('a contacted lead does not raise the alert', () => {
    const s0 = buildInitialState()
    const lead = s0.leads[0]
    const s1 = { ...s0, calls: [{ id: 'cx', leadId: lead.id, by: 'Arun Kumar', t: Date.now() - 10 * NM, secs: 0, out: 'Connected', note: '', ext: '' }], assignments: [{ leadId: lead.id, ex: 'Arun Kumar', at: Date.now() - 60 * NM, c: 0 }] }
    const s2 = evaluateNotifications({ ...s1, ns: { ...s1.ns, mgr: 1, unc: 30 } })
    expect(s2.notifications.some((n) => n.kind === 'Not contacted' && n.title.includes(lead.name))).toBe(false)
  })

  it('meeting reminders fire at the closest threshold that has passed', () => {
    const s0 = buildInitialState()
    const m = { ...s0.meetings[0], status: 'Upcoming', start: Date.now() + 20 * NM, dur: 30, exec: 'Arun Kumar' }
    const s1 = evaluateNotifications({ ...s0, meetings: [m], ns: { ...s0.ns, mt: 1, mtr: [1440, 60, 15] }, notifications: [] })
    const r = s1.notifications.filter((n) => n.mid === m.id)
    expect(r.length).toBe(1)
    expect(r[0].title).toMatch(/starts in/)
  })
})
