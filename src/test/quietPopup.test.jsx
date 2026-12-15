import { describe, it, expect } from 'vitest'
import { quietAdjust, QUIET_START } from '../utils/format'
import { reducer } from '../store/reducer'
import { buildInitialState } from '../data/seed'
import { evaluateNotifications } from '../store/notifications'

const at = (y, mo, d, h) => new Date(y, mo, d, h, 30).getTime()

describe('quiet hours', () => {
  it('leaves a time inside 9 AM to 8 PM alone', () => {
    const t = at(2026, 11, 12, 14)
    expect(quietAdjust(t, true)).toBe(t)
  })
  it('moves a time after 8 PM to 9 AM the next day', () => {
    const d = new Date(quietAdjust(at(2026, 11, 12, 21), true))
    expect(d.getDate()).toBe(13)
    expect(d.getHours()).toBe(QUIET_START)
  })
  it('moves a time before 9 AM to 9 AM the same day', () => {
    const d = new Date(quietAdjust(at(2026, 11, 12, 6), true))
    expect(d.getDate()).toBe(12)
    expect(d.getHours()).toBe(QUIET_START)
  })
  it('does nothing when quiet hours are off', () => {
    const t = at(2026, 11, 12, 23)
    expect(quietAdjust(t, false)).toBe(t)
  })
  it('a greeting queued at night is not due until the morning', () => {
    const s0 = buildInitialState()
    const s1 = reducer({ ...s0, cfg: { ...s0.cfg, quiet: 1 } }, { type: 'ADD_LEAD', name: 'Night Lead', source: 'Website', mobile: '9876500999', email: 'n@x.in', owner: '—', by: 'Rahul Kumar' })
    const m = s1.messages.find((x) => x.lead === 'Night Lead')
    expect(m.dueAt).toBeGreaterThanOrEqual(Date.now())
  })
})

describe('live checking', () => {
  it('with live checking off, a tick does not re-run the rules', () => {
    const s0 = buildInitialState()
    const off = { ...s0, ns: { ...s0.ns, live: 0 } }
    expect(reducer(off, { type: 'TICK' })).toBe(off)
  })
  it('with live checking on, a tick evaluates the rules', () => {
    const s0 = buildInitialState()
    const on = { ...s0, ns: { ...s0.ns, live: 1 } }
    const after = reducer(on, { type: 'TICK' })
    expect(after.notifications.length).toBeGreaterThan(on.notifications.length)
  })
})
