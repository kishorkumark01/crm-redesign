import { DY, NM, xat, xsn, fD, fT, hh, uid, nowStr } from '../utils/format'
import { buildOrders, initialIncentives, seedPayouts } from './salesSeed'
import { INITIAL_SETTINGS } from './sales'
import { CRS, XP, STG, SN, PTH, SIMPLE_TO_STAGE, XO, NS0, defaultStageRules, initialChannels, initialTemplates, initialRules } from './constants'

const rnd = (n, a) => a[Math.floor(Math.random() * a.length)] || a[0]
const xr = (a, n) => [...Array(n)].map(() => a[Math.random() * a.length | 0]).join('')
const AZ = 'abcdefghijklmnopqrstuvwxyz', AN = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'
export const genLink = (p) => p === 'meet'
  ? (c => [`https://meet.google.com/${c}`, c])(xr(AZ, 3) + '-' + xr(AZ, 4) + '-' + xr(AZ, 3))
  : [`https://teams.microsoft.com/l/meetup-join/19%3ameeting_${xr(AN, 22)}%40thread.v2/0`, [3, 3, 3, 2].map((n) => xr('0123456789', n)).join(' ') + ' · passcode ' + xr(AN, 6)]

export const courseFor = (name) => (name === 'Rahul Kumar' ? CRS[0] : CRS[hh(name) % 5])

export function buildMeeting(seq, ex, ld, ti, pu, pv, s, du, st, why) {
  const [l, c] = genLink(pv), cr = Math.min(Date.now(), s) - 2 * DY
  const m = { id: 'm' + seq, exec: ex, lead: ld, title: ti, purpose: pu, pv, start: s, dur: du, status: st, link: l, code: c, rem: [60, 15], ch: ['email', 'whatsapp'], notes: '', hist: [], log: [[cr, 'Scheduled by ' + ex]], inv: ['email', 'whatsapp'].map((ch) => ({ ch, st: 'Delivered', kind: 'Invitation', t: cr })) }
  if (st === 'Rescheduled') { m.hist.push([s - DY, s, why]); m.log.push([cr + DY / 2, 'Rescheduled from ' + fD(s - DY) + ' ' + fT(s - DY) + ' · ' + why]) }
  if (st === 'Completed') { m.out = why; m.log.push([s + du * 6e4, 'Marked completed · ' + why]) }
  if (st === 'Cancelled') { m.why = why; m.log.push([cr + DY, 'Cancelled · ' + why]) }
  return m
}

export function buildInitialState() {
  const now = Date.now()
  const users = [
    { id: 'u1', name: 'Business Owner', role: 'Business Owner', managerId: null, status: 'Active', email: 'admin@abceducation.in' },
    { id: 'u2', name: 'Rahul Kumar', role: 'Manager', managerId: 'u1', status: 'Active', email: 'rahul@abceducation.in' },
    { id: 'u3', name: 'Arun Kumar', role: 'Sales Executive', managerId: 'u2', status: 'Active', email: 'arun@abceducation.in' },
    { id: 'u4', name: 'Priya Sharma', role: 'Sales Executive', managerId: 'u2', status: 'Active', email: 'priya@abceducation.in' },
    { id: 'u5', name: 'Sneha Kapoor', role: 'Sales Executive', managerId: 'u2', status: 'Active', email: 'sneha@abceducation.in' },
  ]
  users.forEach((u) => { u.password = 'password123' })
  const contact = {
    'Rahul Kumar': ['9876543210', 'rahul.kumar@gmail.com'], 'Priya Sharma': ['9822012345', 'priya.sharma@outlook.com'], 'Amit Tiwari': ['9923456781', 'amit.tiwari@gmail.com'],
    'Sneha Kapoor': ['9890123456', 'sneha.kapoor@yahoo.com'], 'Vikram Singh': ['9765432109', 'vikram.singh@gmail.com'], 'Neha Verma': ['9545678901', 'neha.verma@gmail.com'],
  }
  const raw = [['Rahul Kumar', 'Facebook', 'New', 'Arun Kumar'], ['Priya Sharma', 'Instagram', 'Contacted', 'Sneha Kapoor'], ['Amit Tiwari', 'Website', 'Interested', 'Arun Kumar'],
    ['Sneha Kapoor', 'Google Forms', 'Follow-up', 'Priya Sharma'], ['Vikram Singh', 'WhatsApp', 'Converted', 'Rahul Kumar'], ['Neha Verma', 'Manual Entry', 'New', '—'],
    ['Tara Menon', 'Instagram', 'Contacted', 'Arun Kumar'], ['Kabir Anand', 'Facebook', 'New', 'Priya Sharma'], ['Isha Rao', 'Website', 'New', 'Sneha Kapoor']]
  const ageDays = [0, 1, 3, 5, 8, 0]
  const leads = raw.map(([name, source, status, owner], i) => {
    const c = contact[name] || ['9' + String(800000000 + (hh(name) * 7919) % 99999999).padStart(9, '0').slice(0, 9), name.toLowerCase().replace(/[^a-z]+/g, '.') + '@gmail.com']
    const createdAt = i < 6 ? now - ageDays[i] * DY - i * 6e5 : now - (6 + i % 20) * DY
    return { id: 'L' + (1001 + i), name, source, status, owner, mobile: c[0], email: c[1], course: courseFor(name), createdAt, stage: '', secondary: '' }
  })
  leads.forEach((o) => {
    o.stage = o.owner !== '—' && o.status === 'New' ? 'Assigned' : SIMPLE_TO_STAGE[o.status] || 'New Lead'
  })
  const NG = 'Rahul Kumar'
  const stageHistory = {}, ownerHistory = {}
  leads.forEach((o) => {
    const s = o.stage
    const P = PTH.includes(s) ? PTH.slice(0, PTH.indexOf(s) + 1) : ['New Lead', 'Assigned', 'Contacted', s]
    const own = o.owner !== '—' ? o.owner : NG, H = []
    for (let i = P.length - 1; i >= 1; i--) H.push({ t: now - (P.length - i) * DY * 0.8 - i * 36e5, from: P[i - 1], to: P[i], by: i === 1 ? NG : own, d: [['Summary', i === 1 ? 'Lead assigned by manager' : 'Stage updated after follow-up']] })
    stageHistory[o.id] = H
    ownerHistory[o.id] = [{ t: o.createdAt, from: '—', to: o.owner, by: NG, reason: o.owner === '—' ? 'Uploaded, not yet assigned' : 'Initial assignment' }]
  })
  const byName = (n) => leads.find((l) => l.name === n)?.id

  // calls (seed from original "interaction" + telecalling logs)
  const calls = []
  let ci = 0
  const csS = (c) => ({ 'No answer': 'No Answer', 'Call back later': 'Call Back Requested' }[c] || c)
  ;[['Rahul Kumar', 'Arun Kumar', -9, 11, 5, 6, 'Connected', 'First call. Interested in the evening batch and asked about fees.'], ['Rahul Kumar', 'Arun Kumar', -5, 16, 40, 0, 'No answer', 'Left a voicemail and sent a WhatsApp.'],
    ['Rahul Kumar', 'Arun Kumar', -4, 10, 15, 8, 'Connected', 'Agreed to a counselling meeting. Wants EMI details.'], ['Amit Tiwari', 'Arun Kumar', -8, 12, 0, 7, 'Connected', 'Asked about the Pune campus visit and B.Tech fee.'],
    ['Amit Tiwari', 'Arun Kumar', -2, 15, 30, 4, 'Call back later', 'Asked to be called after the weekend.'], ['Sneha Kapoor', 'Priya Sharma', -12, 10, 20, 5, 'Connected', 'Discussed scholarship eligibility.'],
    ['Vikram Singh', 'Priya Sharma', -7, 11, 0, 9, 'Connected', 'Agreed to a demo session.'], ['Vikram Singh', 'Rahul Kumar', -5, 9, 30, 3, 'Connected', 'Confirmed the admission documents list.'],
    ['Priya Sharma', 'Sneha Kapoor', -6, 14, 0, 6, 'Connected', 'Shared the brochure and course dates.'], ['Neha Verma', 'Rahul Kumar', -1, 17, 10, 2, 'Busy', 'Asked to be called tomorrow.']]
    .forEach((a) => calls.push({ id: 'c' + ++ci, leadId: byName(a[0]), by: a[1], t: xat(a[2], a[3], a[4]), secs: a[5] * 60, out: csS(a[6]), note: a[7], ext: '' }))
  ;[['Tara Menon', 'Arun Kumar', 50, 0, 'No Answer', '', 'Rang out twice'], ['Kabir Anand', 'Priya Sharma', 85, 0, 'Busy', '', 'Line busy, retry later'], ['Neha Verma', 'Rahul Kumar', 1500, 0, 'Invalid Number', '', 'Number not in service'],
    ['Isha Rao', 'Sneha Kapoor', 1600, 95, 'Connected', 'Interested', 'Asked about hostel fees and intake dates'], ['Sneha Kapoor', 'Priya Sharma', 2900, 140, 'Call Back Requested', 'Needs follow-up', 'Asked to call after 6 PM'],
    ['Vikram Singh', 'Rahul Kumar', 4400, 260, 'Connected', 'Converted', 'Confirmed admission and fee plan'], ['Amit Tiwari', 'Arun Kumar', 300, 210, 'Connected', 'Interested', 'Wants a campus visit this week'], ['Priya Sharma', 'Sneha Kapoor', 3000, 0, 'Not Connected', '', 'Network unreachable']]
    .forEach(([L, by, m, s, st, res, note]) => calls.push({ id: 'c' + ++ci, leadId: byName(L), by, t: now - m * NM, secs: s, out: st, res: res || undefined, note, ext: '' }))
  const EXT = { 'Arun Kumar': '101', 'Priya Sharma': '102', 'Sneha Kapoor': '103', 'Rahul Kumar': '100' }
  calls.forEach((c) => { c.ext = EXT[c.by] })

  const notes = [['Rahul Kumar', 'Arun Kumar', -9, 11, 20, 'Prefers the evening batch. Parents will fund the course, fee is the main concern.'], ['Amit Tiwari', 'Arun Kumar', -3, 17, 0, 'Strong interest in placements. Comparing fees with a competing institute.'],
    ['Sneha Kapoor', 'Priya Sharma', -11, 16, 0, 'Eligible for the merit scholarship once 12th marks are verified.'], ['Vikram Singh', 'Rahul Kumar', -6, 17, 30, 'Admission confirmed. Orientation details sent.']]
    .map((a, i) => ({ id: 'n' + (i + 1), leadId: byName(a[0]), by: a[1], t: xat(a[2], a[3], a[4]), text: a[5] }))

  // meetings
  let seq = 500
  const mt = (...a) => buildMeeting(seq++, ...a)
  const meetings = [
    mt('Arun Kumar', 'Amit Tiwari', 'Campus visit planning', 'Campus visit planning', 'teams', xsn(40), 30, 'Upcoming'), mt('Arun Kumar', 'Rahul Kumar', 'B.Tech Foundation counselling', 'Initial counselling', 'meet', xat(1, 11), 45, 'Upcoming'),
    mt('Arun Kumar', 'Sneha Kapoor', 'Scholarship discussion', 'Fee & scholarship discussion', 'meet', xat(3, 15), 60, 'Rescheduled', 'Candidate requested'), mt('Arun Kumar', 'Rahul Kumar', 'Fee structure walkthrough', 'Fee & scholarship discussion', 'teams', xat(8, 10, 30), 30, 'Upcoming'),
    mt('Arun Kumar', 'Amit Tiwari', 'Course demo', 'Course demo', 'teams', xat(-3, 16), 45, 'Completed', 'Interested, wants a campus visit'), mt('Arun Kumar', 'Rahul Kumar', 'Initial counselling', 'Initial counselling', 'meet', xat(-7, 11, 30), 30, 'Completed', 'Asked about the evening batch'),
    mt('Arun Kumar', 'Sneha Kapoor', 'Initial counselling', 'Initial counselling', 'teams', xat(-10, 12), 30, 'Cancelled', 'Candidate requested'), mt('Arun Kumar', 'Amit Tiwari', 'Document verification', 'Document verification', 'meet', xat(-1, 14), 30, 'Upcoming'),
    mt('Priya Sharma', 'Vikram Singh', 'Demo call', 'Course demo', 'meet', xat(1, 11), 30, 'Upcoming'), mt('Priya Sharma', 'Vikram Singh', 'Onboarding kickoff', 'Admission closure', 'teams', xat(6, 14), 60, 'Upcoming'),
    mt('Priya Sharma', 'Vikram Singh', 'Initial counselling', 'Initial counselling', 'meet', xat(-5, 10), 30, 'Completed', 'Moved to admission stage'), mt('Priya Sharma', 'Sneha Kapoor', 'Fee discussion', 'Fee & scholarship discussion', 'teams', xat(-2, 17), 30, 'Rescheduled', 'Executive unavailable'),
    mt('Sneha Kapoor', 'Priya Sharma', 'Brochure walkthrough', 'Course demo', 'meet', xsn(200), 30, 'Upcoming'), mt('Sneha Kapoor', 'Priya Sharma', 'Admission closure call', 'Admission closure', 'teams', xat(4, 12), 45, 'Upcoming'),
    mt('Sneha Kapoor', 'Priya Sharma', 'Scholarship briefing', 'Fee & scholarship discussion', 'meet', xat(-8, 11), 45, 'Cancelled', 'Candidate requested'), mt('Rahul Kumar', 'Neha Verma', 'New lead introduction', 'Initial counselling', 'meet', xat(2, 10), 30, 'Upcoming'),
    mt('Rahul Kumar', 'Vikram Singh', 'Final admission review', 'Admission closure', 'teams', xat(-6, 16), 45, 'Completed', 'Admission confirmed'),
  ].map((m) => ({ ...m, leadId: byName(m.lead) }))
  const XD = [['Interested', 'Walked through the B.Tech curriculum and labs. Amit asked detailed questions on placements and hostels.', 'Hostel within 2 km of campus. Interested in the CSE specialisation. No evening batch needed.', 'Liked the learning portal demo. Found the placement record convincing.', 'Annual fee feels high compared with a competing institute.', [['Share the fee and scholarship sheet', 1], ['Book a campus visit for next week', 0], ['Send hostel options', 0]]],
    ['Needs follow-up', 'Initial counselling on the B.Tech Foundation programme. Reviewed eligibility and batch timings.', 'Evening batch, EMI payment option, wants a friend to join the same batch.', 'Clear explanation of the syllabus. Wants his parents on the next call.', 'Unsure about the four-year commitment.', [['Call back with the EMI plan', 1], ['Schedule a call with parents', 0], ['Send syllabus PDF', 0]]], 0,
    ['Converted', 'Reviewed documents and the fee receipt. Confirmed batch allotment and orientation date.', 'Orientation details by email and a hostel allotment letter.', 'Very happy with the process and counsellor support.', 'None raised.', [['Send admission confirmation email', 1], ['Share the orientation schedule', 1]]]]
  let di = 0
  meetings.filter((m) => m.status === 'Completed').forEach((m) => {
    const d = XD[di++]
    if (d) { [m.res, m.sum, m.req, m.fb, m.obj] = d; m.act = d[5].map((a) => ({ t: a[0], done: !!a[1] })) } else m.res = 'Interested'
    m.nt = m.sum ? [[m.start + m.dur * 6e4 + 9e5, m.exec, 'Follow up within two days while interest is high.']] : []
  })
  meetings.forEach((m) => {
    if (['Rahul Kumar', 'Vikram Singh'].includes(m.lead) && m.status === 'Upcoming' && m.start > now && m.exec !== 'Rahul Kumar') m.conf = 1
    const c = m.log[0][0]
    m.sh = [[c, '—', 'Scheduled', 'Meeting created', m.exec], [c + 6e4, 'Scheduled', 'Invitation Sent', 'Email and WhatsApp invitation delivered', 'System']]
    let p = 'Invitation Sent'
    const P = (t, s, w, b) => { m.sh.push([t, p, s, w, b || m.exec]); p = s }
    if (m.conf) P(c + DY / 3, 'Confirmed', 'Candidate confirmed on WhatsApp', 'Candidate')
    m.hist.forEach((h) => P(c + DY / 2, 'Rescheduled', 'Moved from ' + fD(h[0]) + ' ' + fT(h[0]) + ' · ' + h[2]))
    if (m.status === 'Completed') { P(m.start, 'In Progress', 'Meeting started', 'System'); P(m.start + m.dur * 6e4, 'Completed', 'Marked completed') }
    if (m.status === 'Cancelled') P(c + DY, 'Cancelled', m.why)
  })

  const followups = [['Rahul Kumar', 'Call back about fees', 'Arun Kumar', 50], ['Amit Tiwari', 'Confirm campus visit', 'Arun Kumar', 240], ['Tara Menon', 'Send fee structure', 'Arun Kumar', -35],
    ['Sneha Kapoor', 'Discuss scholarship', 'Priya Sharma', -2880], ['Priya Sharma', 'Share brochure', 'Sneha Kapoor', 1500], ['Kabir Anand', 'First call and eligibility check', 'Priya Sharma', -300], ['Vikram Singh', 'Onboarding call', 'Rahul Kumar', -4300, 1]]
    .map(([L, task, ex, off, done], i) => ({ id: 'f' + i, leadId: byName(L), task, ex, due: now + off * NM, done: done ? 1 : 0 }))
  const assignments = [{ leadId: byName('Kabir Anand'), ex: 'Priya Sharma', at: now - 95 * NM, c: 0 }, { leadId: byName('Isha Rao'), ex: 'Sneha Kapoor', at: now - 18 * NM, c: 0 }]

  const nm = (t, l) => (meetings.find((m) => m.title === t && m.lead === l) || {}).id
  const notifications = [['Arun Kumar', 'Lead Assignment', 'New lead assigned', 'Tara Menon (Instagram) is now yours. Make first contact soon.', 'Tara Menon', 70, 0], ['Arun Kumar', 'Lead Status Update', 'Amit Tiwari moved to Interested', 'Status changed Contacted → Interested by Arun Kumar', 'Amit Tiwari', 190, 1],
    ['Arun Kumar', 'Meeting Reminder', 'Meeting rescheduled', 'Scholarship discussion moved to a new slot · Candidate requested', 'Sneha Kapoor', 1500, 1, 'Rescheduled', nm('Scholarship discussion', 'Sneha Kapoor')],
    ['Arun Kumar', 'Meeting Reminder', 'Meeting cancelled', 'Initial counselling cancelled · Candidate requested', 'Sneha Kapoor', 2900, 1, 'Cancelled', nm('Initial counselling', 'Sneha Kapoor')],
    ['Rahul Kumar', 'Lead Assignment', 'New lead awaiting assignment', 'Neha Verma (Manual Entry) has no owner yet', 'Neha Verma', 130, 0], ['Rahul Kumar', 'Lead Status Update', 'Vikram Singh moved to Converted', 'Status changed Interested → Converted by Rahul Kumar', 'Vikram Singh', 1500, 1]]
    .map(([u, cat, title, body, L, m, read, kind, mid], i) => ({ id: i + 1, u, cat, title, body, leadId: byName(L), t: now - m * NM, read, kind, mid }))

  const channels = initialChannels(), templates = initialTemplates()
  const company = 'ABC Education Institute'
  const render = (t, L) => {
    const o = leads.find((x) => x.name === L) || {}
    const v = { candidate_name: L, sales_executive_name: o.owner && o.owner !== '—' ? o.owner : 'our admissions team', company_name: company, course_name: courseFor(L) }
    return (t || '').replace(/\{\{\s*(\w+)\s*\}\}/g, (m, k) => v[k] ?? m)
  }
  let mid = 100
  const messages = [['Neha Verma', 'whatsapp', 'w1', 'Lead created', 'Failed', '27 Nov 2026, 09:14', 'Automation', 'Number not on WhatsApp'], ['Neha Verma', 'email', 'e1', 'Lead created', 'Delivered', '27 Nov 2026, 09:14'],
    ['Rahul Kumar', 'email', 'e2', 'Lead assigned', 'Delivered', '26 Nov 2026, 11:10'], ['Rahul Kumar', 'whatsapp', 'w2', 'Lead assigned', 'Delivered', '26 Nov 2026, 11:05'],
    ['Vikram Singh', 'email', 'e2', 'Manual greeting', 'Delivered', '25 Nov 2026, 16:20', 'Rahul Kumar'], ['Rahul Kumar', 'email', 'e1', 'Lead created', 'Delivered', '25 Nov 2026, 10:42'], ['Rahul Kumar', 'whatsapp', 'w1', 'Lead created', 'Delivered', '25 Nov 2026, 10:42'],
    ['Sneha Kapoor', 'messenger', 'm1', 'Lead created', 'Failed', '24 Nov 2026, 17:03', 'Automation', 'Messenger not linked'], ['Sneha Kapoor', 'email', 'e1', 'Lead created', 'Delivered', '24 Nov 2026, 17:03'],
    ['Priya Sharma', 'whatsapp', 'w2', 'Lead assigned', 'Delivered', '24 Nov 2026, 15:20'], ['Priya Sharma', 'instagram', 'i1', 'Lead created', 'Delivered', '24 Nov 2026, 12:31'], ['Priya Sharma', 'whatsapp', 'w1', 'Lead created', 'Delivered', '24 Nov 2026, 12:31'],
    ['Amit Tiwari', 'whatsapp', 'w1', 'Lead created', 'Sent', '23 Nov 2026, 14:08'], ['Amit Tiwari', 'email', 'e1', 'Lead created', 'Delivered', '23 Nov 2026, 14:08'], ['Vikram Singh', 'whatsapp', 'w1', 'Lead created', 'Delivered', '20 Nov 2026, 10:00']]
    .map((x) => { const t = templates.find((y) => y.id === x[2]); return { id: mid++, leadId: byName(x[0]), lead: x[0], ch: x[1], tpl: t.name, trig: x[3], st: x[4], t: x[5], by: x[6] || 'Automation', why: x[7], sub: render(t.sub, x[0]), text: render(t.body, x[0]) } })

  const importHistory = [['Facebook Lead Ads', 'fb_leads_nov.csv', '24 Nov 2026, 10:12', 'Business Owner', 312, 284, 19, 9], ['Pune Education Fair', 'pune_fair_leads.xlsx', '21 Nov 2026, 16:40', 'Rahul Kumar', 148, 131, 11, 6],
    ['Google Ads – B.Tech', 'gads_btech_oct.csv', '12 Nov 2026, 09:05', 'Rahul Kumar', 96, 90, 4, 2], ['Website Forms', 'webform_export.xlsx', '03 Nov 2026, 14:22', 'Business Owner', 205, 188, 12, 5], ['Instagram Lead Ads', 'ig_leads_oct.csv', '28 Oct 2026, 11:30', 'Rahul Kumar', 174, 160, 9, 5]]
    .map((x, i) => ({ id: 'imp' + i, source: x[0], file: x[1], when: x[2], by: x[3], total: x[4], imported: x[5], dup: x[6], failed: x[7] }))

  return {
    orders: buildOrders(now, leads), incentives: initialIncentives(), incentiveSettings: INITIAL_SETTINGS(), payouts: seedPayouts(now),
    company, users, leads, stageHistory, ownerHistory, calls, notes, meetings, followups, assignments, notifications, notifKeys: {},
    messages, templates, rules: initialRules(), channels, mute: {}, cfg: { auto: 1, review: 0, quiet: 0, company },
    importHistory, stageRules: defaultStageRules(), minSummary: 15, ns: { ...NS0, mtr: [...NS0.mtr] },
    counters: { lead: 1001 + leads.length, user: 6, msg: mid, meet: seq, call: ci + 1, note: 5, notif: notifications.length + 1, follow: followups.length + 1, imp: 5, order: 10247, payout: 5003 },
    org: { name: company, email: 'admin@abceducation.in', phone: '+91 20 4000 1234', city: 'Pune, Maharashtra', alerts: { lead: 1, follow: 1, meeting: 1, weekly: 0 } },
    integrations: [['Facebook Lead Ads', 'Active'], ['Instagram Lead Ads', 'Active'], ['Google Forms', 'Active'], ['Website Forms', 'Active'], ['WhatsApp Business', 'Pending'], ['CSV / Excel import', 'Active']].map(([name, status], i) => ({ id: 'int' + i, name, status })),
    audit: [], support: [],
  }
}
