// Notification rule engine (ported from the original). Pure: returns the same state object when nothing is new.
import { NM, fT, nabs, nmin, ymd } from '../utils/format'
import { XP } from '../data/constants'

export function evaluateNotifications(state, now = Date.now()) {
  const ns = state.ns
  if (!ns || !ns.on) return state
  const keys = { ...state.notifKeys }
  const out = []
  let id = state.counters.notif
  const add = (n, key) => {
    if (keys[key]) return
    keys[key] = 1
    out.push({ id: id++, read: 0, ...n, t: n.t ?? now })
  }
  const leadOf = (leadId) => state.leads.find((l) => l.id === leadId)?.name || '—'
  const mgr = state.users.find((u) => u.role === 'Manager')?.name

  // Follow-ups: reminder before the deadline, missed deadline, and escalation to the manager
  state.followups.filter((f) => !f.done).forEach((f) => {
    const d = f.due - now
    if (ns.fu && d > 0 && d <= ns.fub * NM) {
      add({ u: f.ex, cat: 'Follow-up Reminder', title: 'Follow-up due in ' + nmin(d), body: f.task + ' · deadline ' + fT(f.due), leadId: f.leadId, fid: f.id, t: Math.min(now, f.due - ns.fub * NM) }, 'r' + f.id + '/' + f.due)
    }
    if (ns.miss && d <= 0 && -d >= ns.grace * NM) {
      add({ u: f.ex, cat: 'Missed Deadline', title: 'Follow-up deadline missed', body: f.task + ' was due ' + nabs(f.due) + ' · overdue by ' + nmin(-d), leadId: f.leadId, fid: f.id, t: f.due + ns.grace * NM }, 'm' + f.id + '/' + f.due)
    }
    if (ns.mgr && mgr && d <= 0 && -d >= ns.esc * NM) {
      add({ u: mgr, cat: 'Manager Alert', kind: 'Overdue lead', title: 'Overdue follow-up with ' + leadOf(f.leadId), body: f.ex + ' missed “' + f.task + '” ' + nmin(-d) + ' ago', leadId: f.leadId, fid: f.id, t: f.due + ns.esc * NM }, 'e' + f.id + '/' + f.due)
    }
  })

  // Meetings: one reminder at the closest threshold that has passed; larger thresholds are marked as done
  if (ns.mt) {
    state.meetings.filter((m) => (m.status === 'Upcoming' || m.status === 'Rescheduled') && m.start > now).forEach((m) => {
      const passed = ns.mtr.filter((r) => m.start - r * NM <= now).sort((a, b) => a - b)[0]
      if (passed == null) return
      const base = 'mt' + m.id + '/' + m.start + '/'
      ns.mtr.forEach((r) => { if (r > passed) keys[base + r] = 1 })
      add({ u: m.exec, cat: 'Meeting Reminder', kind: 'Reminder', title: m.title + ' starts in ' + nmin(m.start - now), body: m.purpose + ' · ' + XP[m.pv] + ' · ' + fT(m.start), leadId: m.leadId, mid: m.id, t: Math.min(now, m.start - passed * NM) }, base + passed)
    })
  }

  // Leads assigned but not contacted (no call logged after assignment)
  if (ns.mgr && mgr) {
    state.assignments.forEach((a) => {
      if (state.calls.some((c) => c.leadId === a.leadId && c.t >= a.at)) return
      if (now - a.at < ns.unc * NM) return
      add({ u: mgr, cat: 'Manager Alert', kind: 'Not contacted', title: leadOf(a.leadId) + ' not contacted within ' + nmin(ns.unc * NM), body: 'Assigned to ' + a.ex + ' ' + nmin(now - a.at) + ' ago with no call logged', leadId: a.leadId, t: a.at + ns.unc * NM }, 'u' + a.leadId + '/' + a.at)
    })
  }

  // Daily summary for the manager
  if (ns.dig && mgr) {
    const pending = state.followups.filter((f) => !f.done)
    const overdue = [...new Set(pending.filter((f) => f.due < now).map((f) => leadOf(f.leadId)))]
    add({ u: mgr, cat: 'Manager Alert', kind: 'Summary', title: pending.length + ' pending activities, ' + overdue.length + ' overdue lead' + (overdue.length === 1 ? '' : 's'), body: overdue.length ? 'Overdue: ' + overdue.slice(0, 4).join(', ') + (overdue.length > 4 ? ' +' + (overdue.length - 4) + ' more' : '') : 'No overdue leads right now', t: now - 5 * NM }, 'dg' + ymd(now))
  }

  if (out.length === 0 && Object.keys(keys).length === Object.keys(state.notifKeys).length) return state
  out.sort((a, b) => b.t - a.t)
  return { ...state, notifKeys: keys, notifications: [...out, ...state.notifications], counters: { ...state.counters, notif: id } }
}
