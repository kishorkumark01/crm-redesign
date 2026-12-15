// Static configuration ported from the original HTML app (labels, stage model, templates).
export const SOURCES = ['Facebook', 'Instagram', 'Website', 'Google Forms', 'WhatsApp', 'Manual Entry']
export const SIMPLE_STATUS = ['New', 'Contacted', 'Interested', 'Follow-up', 'Converted', 'Lost']
export const CRS = ['B.Tech Foundation', 'MBA Preparatory', 'Data Analytics Diploma', 'BCA Bridge Program', 'Nursing Foundation']

export const XP = { meet: 'Google Meet', teams: 'Microsoft Teams' }
export const XU = ['Initial counselling', 'Course demo', 'Fee & scholarship discussion', 'Campus visit planning', 'Document verification', 'Admission closure', 'Follow-up discussion']
export const XST = ['Scheduled', 'Invitation Sent', 'Confirmed', 'Rescheduled', 'In Progress', 'Completed', 'Cancelled', 'Missed']
export const XR = [[1440, '1 day before'], [60, '1 hour before'], [15, '15 minutes before']]
export const XRS = ['Candidate requested', 'Executive unavailable', 'Technical issue', 'Other']
export const XO = { Interested: 'var(--ok)', 'Needs follow-up': 'var(--warn)', 'Not interested': 'var(--bad)', Converted: 'var(--ok)', 'No decision': 'var(--muted)' }
export const CALL_OUTCOMES = ['Connected', 'No answer', 'Busy', 'Call back later']
export const TSTA = ['Connected', 'Not Connected', 'Busy', 'No Answer', 'Call Back Requested', 'Invalid Number']
export const TSC = { Connected: 'var(--ok)', 'Not Connected': 'var(--muted)', Busy: 'var(--warn)', 'No Answer': 'var(--amber)', 'Call Back Requested': 'var(--muted)', 'Invalid Number': 'var(--bad)' }

// Notification categories: [colour, icon]
export const NC = {
  'Follow-up Reminder': ['var(--blue)', 'followups'],
  'Missed Deadline': ['var(--bad)', 'alerts'],
  'Meeting Reminder': ['var(--brand)', 'meetings'],
  'Lead Assignment': ['var(--teal)', 'leads'],
  'Lead Status Update': ['var(--ok)', 'tasks'],
  'Manager Alert': ['var(--warn)', 'performance'],
}

// Stage model: [name, colour, simple status]
export const STG = [
  ['New Lead', 'var(--blue)', 'New'], ['Assigned', 'var(--tx2)', 'New'], ['Contact Attempted', 'var(--warn)', 'New'], ['Contacted', 'var(--muted)', 'Contacted'],
  ['Interested', 'var(--teal)', 'Interested'], ['Follow-up Required', 'var(--amber)', 'Follow-up'], ['Meeting Scheduled', 'var(--cyan)', 'Interested'],
  ['Meeting Completed', 'var(--teal)', 'Interested'], ['Proposal / Counselling Completed', 'var(--muted)', 'Interested'], ['Negotiation', 'var(--violet)', 'Interested'],
  ['Converted / Won', 'var(--ok)', 'Converted'], ['Lost', 'var(--bad)', 'Lost'], ['Not Interested', 'var(--muted)', 'Lost'], ['Invalid Lead', 'var(--muted)', 'Lost'],
]
export const SN = STG.map((s) => s[0])
export const PTH = SN.slice(0, 11).filter((s) => s !== 'Contact Attempted')
export const stageColor = (s) => STG[SN.indexOf(s)]?.[1] || 'var(--muted)'
export const SIMPLE_TO_STAGE = { Contacted: 'Contacted', Interested: 'Interested', 'Follow-up': 'Follow-up Required', Converted: 'Converted / Won', Lost: 'Lost' }

// Stage form fields [label, type, options?]
export const SGFD = (exe) => ({
  exec: ['Assign to executive', 'select', exe],
  itype: ['Interaction type', 'select', ['Call', 'WhatsApp', 'Email', 'Meeting', 'SMS']],
  idate: ['Interaction date', 'date'],
  att: ['Attempt result', 'select', ['No answer', 'Busy', 'Switched off', 'Call back requested']],
  sum: ['Discussion summary', 'textarea'],
  outc: ['Outcome', 'select', Object.keys(XO)],
  ilevel: ['Interest level', 'select', ['High', 'Medium', 'Low']],
  reqs: ['Requirements', 'textarea'],
  nfd: ['Next follow-up date', 'date'],
  reason: ['Reason for follow-up', 'select', ['Candidate asked for time', 'Waiting for parents’ decision', 'Needs fee clarification', 'Documents pending', 'Callback requested', 'Comparing other institutes']],
  notes: ['Notes', 'textarea'],
  mdate: ['Meeting date', 'date'], mtime: ['Meeting time', 'time'], mplat: ['Platform', 'select', ['Google Meet', 'Microsoft Teams']], mpur: ['Meeting purpose', 'select', XU],
  fb: ['Client feedback', 'textarea'],
  odet: ['Order details', 'textarea'], oval: ['Order value (₹)', 'number'],
  pay: ['Payment status', 'select', ['Paid in full', 'Part payment received', 'Payment pending']],
  cdate: ['Conversion date', 'date'],
  lreason: ['Reason', 'select', ['Fee too high', 'Chose another institute', 'Not reachable', 'Postponed to next year', 'Location issue', 'Other']],
  lrem: ['Remarks', 'textarea'],
  nreason: ['Reason', 'select', ['Not interested in the course', 'Enquired by mistake', 'Already enrolled elsewhere', 'Other']],
  ireason: ['Reason', 'select', ['Wrong number', 'Duplicate lead', 'Fake or test entry', 'Outside service area']],
  ev: ['Expected deal value (₹)', 'number'],
})
// Per stage: [fieldKey, requiredByDefault]
export const SGF = {
  'New Lead': [], Assigned: [['exec', 1]], 'Contact Attempted': [['itype', 1], ['idate', 1], ['att', 1], ['notes', 0]],
  Contacted: [['itype', 1], ['idate', 1], ['sum', 1], ['outc', 1]], Interested: [['ilevel', 1], ['reqs', 1], ['nfd', 1]],
  'Follow-up Required': [['reason', 1], ['notes', 1], ['nfd', 1]], 'Meeting Scheduled': [['mdate', 1], ['mtime', 1], ['mplat', 1], ['mpur', 1]],
  'Meeting Completed': [['outc', 1], ['sum', 1], ['fb', 1]], 'Proposal / Counselling Completed': [['sum', 1], ['notes', 0]], Negotiation: [['sum', 1], ['ev', 0]],
  'Converted / Won': [['odet', 1], ['oval', 1], ['pay', 1], ['cdate', 1]], Lost: [['lreason', 1], ['lrem', 1]],
  'Not Interested': [['nreason', 1], ['lrem', 0]], 'Invalid Lead': [['ireason', 1], ['lrem', 0]],
}
export const defaultStageRules = () => Object.fromEntries(STG.map((s) => [s[0], Object.fromEntries(SGF[s[0]])]))

// Greeting channels / templates / rules
export const CC = { email: 'var(--blue)', whatsapp: 'var(--ok)', instagram: 'var(--rose)', messenger: 'var(--blue)' }
export const FR = { email: 'Mailbox unavailable', whatsapp: 'Number not on WhatsApp', instagram: 'No Instagram handle on file', messenger: 'Messenger not linked' }
export const EVN = { created: 'Lead created', imported: 'Lead imported', assigned: 'Lead assigned' }
export const DL = { Immediately: 900, 'After 5 minutes': 4000, 'After 1 hour': 7000 }
export const SC = { Pending: 'Pending', Sent: 'New', Delivered: 'Active', Failed: 'Failed' }
export const VR = ['candidate_name', 'sales_executive_name', 'company_name', 'course_name']
export const initialChannels = () => ({
  email: { s: 'Email', pri: 1, on: 1, conn: 1, f: { 'From name': 'ABC Education Admissions', 'From address': 'admissions@abceducation.in', 'Reply-to': 'counsellors@abceducation.in' } },
  whatsapp: { s: 'WhatsApp', pri: 1, on: 1, conn: 1, f: { 'Business number': '+91 20 4000 1234', 'Display name': 'ABC Education' } },
  instagram: { s: 'Instagram', pri: 0, on: 1, conn: 1, f: { 'Instagram handle': '@abceducation' } },
  messenger: { s: 'Messenger', pri: 0, on: 0, conn: 0, f: { 'Facebook page': 'ABC Education Institute' } },
})
export const initialTemplates = () => [
  { id: 'e1', name: 'Welcome email', ch: 'email', sub: 'Welcome to {{company_name}}, {{candidate_name}}', body: 'Hi {{candidate_name}},\n\nThank you for your interest in {{course_name}} at {{company_name}}. A counsellor will reach out shortly to answer your questions and walk you through admissions.\n\nWarm regards,\nTeam {{company_name}}' },
  { id: 'e2', name: 'Counsellor introduction', ch: 'email', sub: 'Meet {{sales_executive_name}}, your admissions counsellor', body: 'Hi {{candidate_name}},\n\n{{sales_executive_name}} from {{company_name}} will be your point of contact for {{course_name}}. Reply to this email anytime or expect a call today.\n\nBest,\n{{company_name}}' },
  { id: 'e3', name: 'Event follow-up email', ch: 'email', sub: 'Thanks for connecting with {{company_name}}', body: 'Hi {{candidate_name}},\n\nWe received your details at a recent event and would love to tell you more about {{course_name}}. Reply to book a free counselling session.\n\n{{company_name}}' },
  { id: 'w1', name: 'Welcome message', ch: 'whatsapp', body: "Hi {{candidate_name}} 👋 Thanks for your interest in {{course_name}} at {{company_name}}. We'll call you shortly. Reply here if you have any questions!" },
  { id: 'w2', name: 'Counsellor introduction', ch: 'whatsapp', body: "Hello {{candidate_name}}, this is {{sales_executive_name}} from {{company_name}}. I'll be guiding you on {{course_name}}. When is a good time to talk today?" },
  { id: 'w3', name: 'Brochure share', ch: 'whatsapp', body: 'Hi {{candidate_name}}, great to connect! Here is the {{course_name}} brochure from {{company_name}}. Shall we schedule a quick call?' },
  { id: 'i1', name: 'Instagram welcome', ch: 'instagram', body: 'Hey {{candidate_name}}! Thanks for reaching out to {{company_name}} 🎓 Want details on {{course_name}}? Reply YES and we\'ll share fees and dates.' },
  { id: 'm1', name: 'Messenger welcome', ch: 'messenger', body: 'Hi {{candidate_name}}, welcome to {{company_name}}! {{sales_executive_name}} will help you with {{course_name}}. Message us anytime.' },
]
export const initialRules = () => [
  { id: 'r1', ev: 'created', tpl: 'w1', dl: 'Immediately', on: 1 }, { id: 'r2', ev: 'created', tpl: 'e1', dl: 'Immediately', on: 1 },
  { id: 'r3', ev: 'created', tpl: 'i1', dl: 'Immediately', on: 0 }, { id: 'r4', ev: 'assigned', tpl: 'w2', dl: 'Immediately', on: 1 },
  { id: 'r5', ev: 'assigned', tpl: 'e2', dl: 'After 5 minutes', on: 1 }, { id: 'r6', ev: 'imported', tpl: 'e3', dl: 'After 1 hour', on: 1 },
]
export const NS0 = { on: 1, toast: 1, live: 1, fu: 1, fub: 60, miss: 1, grace: 0, mt: 1, mtr: [1440, 60, 15], mch: 1, asg: 1, sta: 1, mgr: 1, unc: 30, esc: 120, dig: 1 }
