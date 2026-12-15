import { DY, uid, nowStr } from '../utils/format'
import { STG, SN, SIMPLE_TO_STAGE } from '../data/constants'
import { execEarnings } from '../data/sales'
import { DL, EVN, FR } from '../data/constants'
import { renderTemplate } from '../utils/templates'
import { hh, quietAdjust } from '../utils/format'
import { evaluateNotifications } from './notifications'
import { NS0 } from '../data/constants'

// Stages that need details (owner, order, meeting) can't be reached by a bulk move.
export const BULK_BLOCKED = ['Assigned', 'Converted / Won', 'Meeting Scheduled', 'Meeting Completed']
const simpleOf = (stage) => STG[SN.indexOf(stage)]?.[2] || 'New'
const stamp = () => Date.now()

function pushNotif(state, n) {
  // Lead and meeting notices respect the notification settings. Reminders are handled by the rule engine.
  const gate = n.cat === 'Lead Assignment' ? 'asg' : n.cat === 'Lead Status Update' ? 'sta' : n.kind && n.kind !== 'Reminder' ? 'mch' : null
  if (gate && state.ns && !state.ns[gate]) return state
  const id = state.counters.notif
  return {
    ...state,
    counters: { ...state.counters, notif: id + 1 },
    notifications: [{ id, t: stamp(), read: 0, ...n }, ...state.notifications],
  }
}

export function reducer(state, a) {
  switch (a.type) {
    case 'ADD_LEAD': {
      const id = 'L' + state.counters.lead
      const lead = { id, name: a.name, source: a.source, mobile: a.mobile || '', email: a.email || '', status: 'New', stage: a.owner && a.owner !== '—' ? 'Assigned' : 'New Lead', owner: a.owner || '—', course: a.course || 'B.Tech Foundation', createdAt: stamp(), secondary: '' }
      let s = { ...state, leads: [lead, ...state.leads], counters: { ...state.counters, lead: state.counters.lead + 1 }, stageHistory: { ...state.stageHistory, [id]: [] }, ownerHistory: { ...state.ownerHistory, [id]: [{ t: stamp(), from: '—', to: lead.owner, by: a.by, reason: 'Created manually' }] } }
      s = queueGreetings(s, 'created', lead)
      return pushNotif(s, { cat: 'Lead Assignment', title: 'New lead awaiting assignment', body: `${a.name} (${a.source}) has no owner yet`, leadId: id, u: a.by })
    }
    case 'IMPORT_LEADS': {
      const ids = a.rows.map((_, i) => 'L' + (state.counters.lead + i))
      const leads = a.rows.map((r, i) => ({ id: ids[i], name: r.name, source: r.source, mobile: r.mobile, email: r.email, status: 'New', stage: 'New Lead', owner: '—', course: r.qual, location: r.loc, createdAt: stamp(), secondary: r.sec || '' }))
      const sh = { ...state.stageHistory }, oh = { ...state.ownerHistory }
      ids.forEach((id) => { sh[id] = []; oh[id] = [{ t: stamp(), from: '—', to: '—', by: a.by, reason: 'Imported from ' + a.file }] })
      const hist = { id: 'imp' + state.counters.imp, source: a.source, file: a.file, when: nowStr(), by: a.by, total: a.total, imported: leads.length, dup: a.dup, failed: a.failed }
      let s = { ...state, leads: [...leads, ...state.leads], stageHistory: sh, ownerHistory: oh, importHistory: [hist, ...state.importHistory], counters: { ...state.counters, lead: state.counters.lead + leads.length, imp: state.counters.imp + 1 } }
      leads.forEach((l) => { s = queueGreetings(s, 'imported', l) })
      if (leads.length) s = pushNotif(s, { cat: 'Lead Assignment', title: `${leads.length} imported leads awaiting assignment`, body: 'Latest: ' + leads[0].name, leadId: ids[0], u: a.by })
      return s
    }
    case 'ASSIGN_LEAD': {
      const lead = state.leads.find((l) => l.id === a.leadId)
      if (!lead || lead.owner === a.owner) return state
      const old = lead.owner
      let s = {
        ...state,
        leads: state.leads.map((l) => (l.id === a.leadId ? { ...l, owner: a.owner, stage: l.stage === 'New Lead' ? 'Assigned' : l.stage, status: l.status === 'New' ? 'New' : l.status } : l)),
        ownerHistory: { ...state.ownerHistory, [a.leadId]: [{ t: stamp(), from: old, to: a.owner, by: a.by, reason: a.reason || 'Assigned' }, ...(state.ownerHistory[a.leadId] || [])] },
      }
      s = { ...s, assignments: [{ leadId: a.leadId, ex: a.owner, at: Date.now(), c: 0 }, ...s.assignments.filter((x) => x.leadId !== a.leadId)] }
      if (a.owner !== '—') s = queueGreetings(s, 'assigned', { ...lead, owner: a.owner })
      return pushNotif(s, { cat: 'Lead Assignment', title: 'New lead assigned', body: `${lead.name} is now assigned to ${a.owner}`, leadId: a.leadId, u: a.owner })
    }
    case 'UPDATE_STAGE': {
      const lead = state.leads.find((l) => l.id === a.leadId)
      if (!lead) return state
      const from = lead.stage
      const hist = { t: stamp(), from, to: a.to, by: a.by, d: a.details || [] }
      let s = {
        ...state,
        leads: state.leads.map((l) => (l.id === a.leadId ? { ...l, stage: a.to, status: simpleOf(a.to) } : l)),
        stageHistory: { ...state.stageHistory, [a.leadId]: [hist, ...(state.stageHistory[a.leadId] || [])] },
      }
      if (a.to === 'Converted / Won' || a.to === 'Meeting Scheduled' || a.to === 'Contacted') {
        // nothing extra here; outcome details already captured in history
      }
      if (a.order) s = addOrder(s, { leadId: a.leadId, customer: lead.name, ex: lead.owner !== '—' ? lead.owner : a.by, ...a.order })
      return pushNotif(s, { cat: 'Lead Status Update', title: `${lead.name} moved to ${a.to}`, body: `${from} → ${a.to} by ${a.by}`, leadId: a.leadId, u: lead.owner !== '—' ? lead.owner : a.by })
    }
    case 'SET_LEAD_STATUS': {
      // simple status (New/Contacted/Interested/Follow-up/Converted/Lost) mapped to a stage
      const to = SIMPLE_TO_STAGE[a.status]
      if (!to) return state
      return reducer(state, { type: 'UPDATE_STAGE', leadId: a.leadId, to, by: a.by, details: [['Source', 'Status update']] })
    }
    case 'ADD_CALL': {
      const lead = state.leads.find((l) => l.id === a.leadId)
      const call = { id: 'c' + state.counters.call, leadId: a.leadId, by: a.by, t: stamp(), secs: a.secs || 0, out: a.out, res: a.res, note: a.note || 'No notes', ext: a.ext || '' }
      let s = { ...state, calls: [call, ...state.calls], counters: { ...state.counters, call: state.counters.call + 1 } }
      if (a.out === 'Call Back Requested' || a.out === 'Call back later') {
        s = addFollowup(s, { leadId: a.leadId, task: 'Call back requested', ex: a.by, due: stamp() + 60 * 6e4 })
      }
      return s
    }
    case 'ADD_NOTE': {
      const n = { id: 'n' + state.counters.note, leadId: a.leadId, by: a.by, t: stamp(), text: a.text }
      return { ...state, notes: [n, ...state.notes], counters: { ...state.counters, note: state.counters.note + 1 } }
    }
    case 'ADD_FOLLOWUP': return addFollowup(state, a)
    case 'COMPLETE_FOLLOWUP': return { ...state, followups: state.followups.map((f) => (f.id === a.id ? { ...f, done: 1 } : f)), notifications: state.notifications.map((n) => (n.fid === a.id ? { ...n, read: 1, res: 1 } : n)) }
    case 'RESCHEDULE_FOLLOWUP': return { ...state, followups: state.followups.map((f) => (f.id === a.id ? { ...f, due: a.due, done: 0 } : f)) }
    case 'SCHEDULE_MEETING': {
      const id = 'm' + state.counters.meet
      const link = a.platform === 'teams' ? 'https://teams.microsoft.com/l/meetup-join/demo' : 'https://meet.google.com/demo-' + id.slice(1, 5) + '-link'
      const m = { id, exec: a.exec, lead: a.lead, leadId: a.leadId, title: a.title, purpose: a.purpose, pv: a.platform, start: a.start, dur: a.dur, status: 'Upcoming', link, code: '', rem: [60, 15], ch: ['email', 'whatsapp'], notes: a.notes || '', hist: [], log: [[stamp(), 'Scheduled by ' + a.by]], inv: [], sh: [[stamp(), '—', 'Scheduled', 'Meeting created', a.by]] }
      let s = { ...state, meetings: [m, ...state.meetings], counters: { ...state.counters, meet: state.counters.meet + 1 } }
      s = reducer(s, { type: 'UPDATE_STAGE', leadId: a.leadId, to: 'Meeting Scheduled', by: a.by, details: [['When', new Date(a.start).toLocaleString('en-IN')]] })
      return pushNotif(s, { cat: 'Meeting Reminder', kind: 'Scheduled', title: 'Meeting scheduled', body: `${a.title} with ${a.lead}`, mid: id, leadId: a.leadId, u: a.exec })
    }
    case 'RESCHEDULE_MEETING': {
      const m = state.meetings.find((x) => x.id === a.id)
      if (!m) return state
      const meetings = state.meetings.map((x) => (x.id === a.id ? { ...x, start: a.start, status: 'Rescheduled', hist: [...x.hist, [x.start, a.start, a.reason]], log: [[stamp(), 'Rescheduled · ' + a.reason], ...x.log] } : x))
      return pushNotif({ ...state, meetings }, { cat: 'Meeting Reminder', kind: 'Rescheduled', title: 'Meeting rescheduled', body: `${m.title} · ${a.reason}`, mid: a.id, leadId: m.leadId, u: m.exec })
    }
    case 'CANCEL_MEETING': {
      const m = state.meetings.find((x) => x.id === a.id)
      if (!m) return state
      const meetings = state.meetings.map((x) => (x.id === a.id ? { ...x, status: 'Cancelled', why: a.reason, log: [[stamp(), 'Cancelled · ' + a.reason], ...x.log] } : x))
      return pushNotif({ ...state, meetings }, { cat: 'Meeting Reminder', kind: 'Cancelled', title: 'Meeting cancelled', body: `${m.title} · ${a.reason}`, mid: a.id, leadId: m.leadId, u: m.exec })
    }
    case 'COMPLETE_MEETING': {
      const meetings = state.meetings.map((x) => (x.id === a.id ? { ...x, status: 'Completed', res: a.res, sum: a.sum, log: [[stamp(), 'Marked completed by ' + a.by], ...x.log] } : x))
      return { ...state, meetings }
    }
    case 'MARK_READ': return { ...state, notifications: state.notifications.map((n) => (n.id === a.id ? { ...n, read: a.read ?? 1 } : n)) }
    case 'MARK_ALL_READ': return { ...state, notifications: state.notifications.map((n) => ({ ...n, read: 1 })) }
    case 'ADD_USER': {
      const id = 'u' + state.counters.user
      return { ...state, users: [...state.users, { id, name: a.name, role: a.role, email: a.email, managerId: a.role === 'Sales Executive' ? (state.users.find((u) => u.role === 'Manager')?.id || null) : state.users.find((u) => u.role === 'Business Owner')?.id, status: 'Pending' }], counters: { ...state.counters, user: state.counters.user + 1 } }
    }
    case 'UPDATE_USER': return { ...state, users: state.users.map((u) => (u.id === a.id ? { ...u, ...a.patch } : u)) }
    case 'SAVE_ORG': return { ...state, org: { ...state.org, ...a.patch } }
    case 'TOGGLE_ALERT': return { ...state, org: { ...state.org, alerts: { ...state.org.alerts, [a.key]: state.org.alerts[a.key] ? 0 : 1 } } }
    case 'TOGGLE_RULE': return { ...state, rules: state.rules.map((r) => (r.id === a.id ? { ...r, on: r.on ? 0 : 1 } : r)) }
    case 'SAVE_TEMPLATE': {
      if (a.id) return { ...state, templates: state.templates.map((t) => (t.id === a.id ? { ...t, ...a.patch } : t)) }
      return { ...state, templates: [...state.templates, { id: 't' + Date.now(), ...a.patch }] }
    }
    case 'DELETE_TEMPLATE': return { ...state, templates: state.templates.filter((t) => t.id !== a.id), rules: state.rules.map((r) => (r.tpl === a.id ? { ...r, on: 0 } : r)) }
    case 'SEND_MESSAGE': {
      const m = { id: state.counters.msg, leadId: a.leadId, lead: a.lead, ch: a.ch, tpl: a.tpl, trig: a.trig || 'Manual greeting', st: 'Pending', t: nowStr(), by: a.by, sub: a.sub || '', text: a.text, hold: false, dueAt: quietAdjust(Date.now() + DL.Immediately, state.cfg.quiet), why: '' }
      return { ...state, messages: [m, ...state.messages], counters: { ...state.counters, msg: state.counters.msg + 1 } }
    }
    case 'TOGGLE_TASK': return { ...state, tasks: state.tasks.map((t) => (t.id === a.id ? { ...t, done: !t.done } : t)) }
    case 'REGISTER_USER': {
      // Stores a new account in the shared users array. Email must be unique (case-insensitive).
      if (state.users.some((u) => u.email.toLowerCase() === a.email.toLowerCase())) return state
      const id = 'u' + state.counters.user
      const manager = state.users.find((u) => u.role === 'Manager')
      const owner = state.users.find((u) => u.role === 'Business Owner')
      const managerId = a.role === 'Business Owner' ? null : a.role === 'Manager' ? owner?.id || null : manager?.id || owner?.id || null
      const user = { id, name: a.name, email: a.email, password: a.password, role: a.role, managerId, status: 'Pending', org: a.org }
      let s2 = { ...state, users: [...state.users, user], counters: { ...state.counters, user: state.counters.user + 1 } }
      if (a.role === 'Business Owner') s2 = { ...s2, org: { ...s2.org, name: a.org, email: a.email } }
      return s2
    }
    case 'LOGIN': {
      const u = state.users.find((x) => x.id === a.userId)
      return u ? { ...state, session: { id: u.id, name: u.name, role: u.role, email: u.email } } : state
    }
    case 'LOGOUT': return { ...state, session: null }
    case 'CREATE_ORDER': return addOrder(state, a)
    case 'TICK': {
      // Delivers queued messages whose time has come. Returns the same object when nothing changed.
      const now = Date.now()
      const due = (m) => m.st === 'Pending' && !m.hold && m.dueAt && m.dueAt <= now
      const s1 = state.messages.some(due) ? { ...state, messages: state.messages.map((m) => (due(m) ? finishMessage(m) : m)) } : state
      return state.ns.live ? evaluateNotifications(s1, now) : s1
    }
    case 'APPROVE_MESSAGE': return { ...state, messages: state.messages.map((m) => (m.id === a.id && m.hold ? { ...m, hold: false, dueAt: Date.now() + DL.Immediately, by: a.by } : m)) }
    case 'RETRY_MESSAGE': return { ...state, messages: state.messages.map((m) => (m.id === a.id && m.st === 'Failed' ? { ...m, st: 'Pending', retried: true, why: '', dueAt: Date.now() + DL.Immediately } : m)) }
    case 'BULK_TRANSFER': {
      // Moves the selected leads that are in stage `from` to stage `to`. Owners do not change.
      if (!a.reason || !a.reason.trim() || a.from === a.to || BULK_BLOCKED.includes(a.to)) return state
      const ids = new Set(a.ids)
      const now = Date.now()
      const moved = state.leads.filter((l) => ids.has(l.id) && l.stage === a.from)
      if (!moved.length) return state
      const mset = new Set(moved.map((l) => l.id))
      const stageHistory = { ...state.stageHistory }
      moved.forEach((l) => {
        stageHistory[l.id] = [{ t: now, from: a.from, to: a.to, by: a.by, d: [['Summary', 'Bulk transfer: ' + a.reason.trim()]] }, ...(state.stageHistory[l.id] || [])]
      })
      return {
        ...state,
        leads: state.leads.map((l) => (mset.has(l.id) ? { ...l, stage: a.to, status: simpleOf(a.to) } : l)),
        stageHistory,
        counters: { ...state.counters },
      }
    }
    case 'SET_NS': return evaluateNotifications({ ...state, ns: { ...state.ns, [a.key]: a.value } })
    case 'TOGGLE_NS': return evaluateNotifications({ ...state, ns: { ...state.ns, [a.key]: state.ns[a.key] ? 0 : 1 } })
    case 'TOGGLE_NS_MTR': {
      const has = state.ns.mtr.includes(a.r)
      return { ...state, ns: { ...state.ns, mtr: has ? state.ns.mtr.filter((x) => x !== a.r) : [...state.ns.mtr, a.r].sort((x, y) => y - x) } }
    }
    case 'RESET_NS': return { ...state, ns: { ...NS0, mtr: [...NS0.mtr] } }
    case 'TOGGLE_CFG': return { ...state, cfg: { ...state.cfg, [a.key]: state.cfg[a.key] ? 0 : 1 } }
    case 'TOGGLE_MUTE': return { ...state, mute: { ...state.mute, [a.leadId]: !state.mute[a.leadId] } }
    case 'RECORD_PAYMENT': {
      const o = state.orders.find((x) => x.id === a.id)
      if (!o || o.st === 'Cancelled' || !(a.amt > 0)) return state
      const paid = o.pay.reduce((t, p) => t + p.a, 0)
      const pend = Math.max(0, o.amt - (o.disc || 0) - paid)
      if (a.amt > pend) return state // never accept more than what is still owed
      const pay = { t: a.t || Date.now(), a: a.amt, m: a.method, r: a.ref || 'RCPT-' + (7000 + state.counters.order + o.pay.length) }
      return { ...state, orders: state.orders.map((x) => (x.id === a.id ? { ...x, pay: [...x.pay, pay], st: x.st === 'Confirmed' ? 'Processing' : x.st } : x)) }
    }
    case 'SET_ORDER_STATUS': return { ...state, orders: state.orders.map((x) => (x.id === a.id ? { ...x, st: a.st } : x)) }
    case 'RECORD_PAYOUT': {
      // A payout can never exceed what the executive has earned and not yet been paid.
      const e = execEarnings(state, a.ex)
      if (!(a.amt > 0) || a.amt > e.pend || !a.ref) return state
      const id = 'PAY-' + state.counters.payout
      const p = { id, ex: a.ex, t: a.t || Date.now(), amt: a.amt, m: a.mode, r: a.ref }
      return { ...state, payouts: [p, ...state.payouts], counters: { ...state.counters, payout: state.counters.payout + 1 } }
    }
    case 'SET_TARGET': return { ...state, incentiveSettings: { ...state.incentiveSettings, targets: { ...state.incentiveSettings.targets, [a.ex]: a.value } } }
    case 'TOGGLE_INCENTIVE': return { ...state, incentives: state.incentives.map((r) => (r.id === a.id ? { ...r, on: r.on ? 0 : 1 } : r)) }
    default: return state
  }
}

// Queues automatic greetings for an event, using the enabled rules and their templates.
function queueGreetings(state, ev, lead) {
  if (!state.cfg.auto || state.mute[lead.id]) return state
  const add = state.rules.filter((r) => r.on && r.ev === ev).reduce((acc, r) => {
    const t = state.templates.find((x) => x.id === r.tpl)
    const ch = t && state.channels[t.ch]
    if (!t || !ch || !ch.on) return acc
    acc.push({ id: state.counters.msg + acc.length, leadId: lead.id, lead: lead.name, ch: t.ch, tpl: t.name, trig: EVN[ev], st: 'Pending', t: nowStr(), by: 'Automation', why: '', sub: renderTemplate(t.sub, lead, state), text: renderTemplate(t.body, lead, state), hold: !!state.cfg.review, dueAt: quietAdjust(Date.now() + (DL[r.dl] || DL.Immediately), state.cfg.quiet) })
    return acc
  }, [])
  if (!add.length) return state
  return { ...state, messages: [...add, ...state.messages], counters: { ...state.counters, msg: state.counters.msg + add.length } }
}

// Simulated delivery. Some messages fail for a reason specific to the channel, as in the original.
function finishMessage(m) {
  const fail = !m.retried && hh(m.lead + m.ch) % 6 === 0
  return { ...m, st: fail ? 'Failed' : 'Delivered', why: fail ? FR[m.ch] : '', t: nowStr() }
}

function addOrder(state, a) {
  const n = state.counters.order
  const fin = a.amt - (a.disc || 0)
  const date = a.date || Date.now()
  const pay = a.payPct > 0 ? [{ t: date, a: Math.round(fin * a.payPct), m: 'UPI', r: 'RCPT-' + (7000 + n) }] : []
  const o = { id: 'ORD-' + n, leadId: a.leadId || null, customer: a.customer, ex: a.ex, course: a.course, date, amt: a.amt, disc: a.disc || 0, due: date + 30 * DY, st: a.st || (pay.length ? 'Processing' : 'Confirmed'), note: a.note || '', pay }
  return { ...state, orders: [o, ...state.orders], counters: { ...state.counters, order: n + 1 } }
}

function addFollowup(state, a) {
  const id = 'f' + state.counters.follow
  const f = { id, leadId: a.leadId, task: a.task, ex: a.ex, due: a.due, done: 0 }
  return { ...state, followups: [f, ...state.followups], counters: { ...state.counters, follow: state.counters.follow + 1 } }
}
