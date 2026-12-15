import { nz, phn, eml } from './validation'

// Import field definitions: [key, label, required, aliases, help]
export const FD = [
  ['source_name', 'Source name', 1, ['source', 'lead source'], 'Where the lead came from'],
  ['candidate_name', 'Candidate name', 1, ['name', 'candidate', 'full name'], 'Full name of the candidate'],
  ['candidate_mobile_number', 'Mobile number', 1, ['mobile', 'phone', 'phone number', 'contact', 'mobile number'], '10-digit Indian mobile number'],
  ['educational_qualification', 'Educational qualification', 1, ['qualification', 'education', 'degree'], 'For example B.Tech or 12th Pass'],
  ['location', 'Location', 1, ['city', 'place'], 'City or town'],
  ['email_id', 'Email ID', 1, ['email', 'email address', 'mail'], 'A valid email address'],
  ['candidate_secondary_number', 'Secondary number', 0, ['secondary', 'alternate', 'alt', 'alternate mobile', 'secondary mobile'], 'Optional alternate mobile'],
]

export const TPL = [
  FD.map((f) => f[0]),
  ['Facebook Lead Ads', 'Ananya Iyer', '9847012345', 'B.Tech Computer Science', 'Coimbatore', 'ananya.iyer@gmail.com', '9446098765'],
  ['Pune Education Fair', 'Rohan Deshmukh', '9822456780', '12th Pass (Science)', 'Pune', 'rohan.d@outlook.com', ''],
]

export const autoMap = (h) => {
  const m = {}, u = new Set()
  FD.forEach((f) => {
    const k = [nz(f[0]), ...f[3]]
    let i = h.findIndex((x, j) => !u.has(j) && k.includes(nz(x)))
    if (i < 0) i = h.findIndex((x, j) => !u.has(j) && k.some((y) => y.length > 3 && nz(x).includes(y)))
    if (i >= 0) { m[f[0]] = i; u.add(i) }
  })
  return m
}

export function csvParse(t) {
  const r = []
  let a = [], c = '', q = 0
  t = t.replace(/^\uFEFF/, '')
  for (let i = 0; i < t.length; i++) {
    const h = t[i]
    if (q) {
      if (h === '"') { if (t[i + 1] === '"') { c += '"'; i++ } else q = 0 } else c += h
    } else if (h === '"') q = 1
    else if (h === ',') { a.push(c); c = '' }
    else if (h === '\n' || h === '\r') { if (h === '\r' && t[i + 1] === '\n') i++; a.push(c); c = ''; r.push(a); a = [] }
    else c += h
  }
  if (c !== '' || a.length) { a.push(c); r.push(a) }
  return r.filter((x) => x.some((v) => String(v).trim()))
}

export const csvString = (g) =>
  g.map((r) => r.map((v) => { v = String(v ?? ''); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v }).join(',')).join('\r\n')

export function download(name, blob) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 1500)
}
export const downloadCSV = (name, rows) => download(name, new Blob([csvString(rows)], { type: 'text/csv' }))
export async function downloadXLSX(name, rows, sheet = 'Data') {
  const XLSX = await import('xlsx')
  const w = XLSX.utils.book_new()
  const t = XLSX.utils.aoa_to_sheet(rows)
  t['!cols'] = (rows[0] || []).map(() => ({ wch: 24 }))
  XLSX.utils.book_append_sheet(w, t, sheet)
  XLSX.writeFile(w, name)
}

/** Validate mapped rows. `existing` = {m:{mobile:name}, e:{email:name}} built from the shared leads array. */
export function validateRows(rows, map, existing) {
  const sm = {}, se = {}
  return rows.map((r, k) => {
    const g = (f) => (map[f] == null ? '' : String(r[map[f]] ?? '').trim())
    const o = { n: k + 2, src: g('source_name'), name: g('candidate_name'), mob: g('candidate_mobile_number'), qual: g('educational_qualification'), loc: g('location'), email: g('email_id'), sec: g('candidate_secondary_number'), errs: [], dup: '' }
    ;[['src', 'source name'], ['name', 'candidate name'], ['mob', 'mobile number'], ['qual', 'qualification'], ['loc', 'location'], ['email', 'email']].forEach(([a, l]) => { if (!o[a]) o.errs.push('Missing ' + l) })
    o.pm = o.mob && phn(o.mob)
    if (o.mob && !o.pm) o.errs.push('Invalid mobile number')
    if (o.email && !eml(o.email)) o.errs.push('Invalid email')
    if (o.sec && !phn(o.sec)) o.errs.push('Invalid secondary number')
    o.le = o.email.toLowerCase()
    if (!o.errs.length) {
      if (existing.m[o.pm]) o.dup = 'Mobile already in CRM (' + existing.m[o.pm] + ')'
      else if (existing.e[o.le]) o.dup = 'Email already in CRM (' + existing.e[o.le] + ')'
      else if (sm[o.pm]) o.dup = 'Same mobile as row ' + sm[o.pm]
      else if (se[o.le]) o.dup = 'Same email as row ' + se[o.le]
      if (!o.dup) { sm[o.pm] = o.n; se[o.le] = o.n }
    }
    o.st = o.errs.length ? 'fail' : o.dup ? 'dup' : 'ok'
    return o
  })
}

export function sampleRows() {
  const N = ['Aarav Mehta', 'Diya Nair', 'Karthik Subramanian', 'Ishita Joshi', 'Rohan Deshmukh', 'Ananya Iyer', 'Vihaan Patil', 'Meera Reddy', 'Aditya Kulkarni', 'Kavya Menon', 'Arjun Bhatt', 'Sanya Gupta', 'Harsh Vardhan', 'Pooja Chavan', 'Nikhil Rao', 'Tanvi Shah', 'Siddharth Jain', 'Lakshmi Priya', 'Yash Agarwal', 'Riya Malhotra', 'Manish Yadav', 'Shruti Pawar', 'Devansh Khanna', 'Anjali Thakur', 'Rajesh Pillai', 'Swati Mishra', 'Varun Saxena', 'Divya Bhosale', 'Kunal Sinha', 'Neelam Rathod', 'Omkar Gaikwad', 'Pallavi Naik', 'Suresh Babu', 'Aishwarya Hegde', 'Mohit Chauhan', 'Bhavna Soni']
  const Q = ['B.Tech Computer Science', '12th Pass (Science)', 'B.Com', 'MBA Marketing', 'BCA', 'B.Sc Nursing', 'Diploma in Mechanical', 'BBA', 'M.Tech', '12th Pass (Commerce)']
  const L = ['Pune', 'Mumbai', 'Coimbatore', 'Nashik', 'Chennai', 'Hyderabad', 'Nagpur', 'Bengaluru', 'Kolhapur', 'Ahmedabad']
  const D = ['gmail.com', 'outlook.com', 'yahoo.in', 'gmail.com'], P = ['98', '97', '91', '70']
  const r = N.map((n, i) => {
    const m = P[i % 4] + String(10000000 + (i * 7654321) % 89999999).padStart(8, '0')
    return [i % 5 === 4 ? 'Google Ads – B.Tech' : 'Pune Education Expo', n, i % 6 === 2 ? '+91 ' + m : m, Q[i % 10], L[(i * 3) % 10], n.toLowerCase().replace(' ', '.') + '@' + D[i % 4], i % 3 === 0 ? '9' + String(100000000 + (i * 3571913) % 899999999) : '']
  })
  r[1][5] = ''; r[5][2] = '98765'; r[9][5] = 'kavya.menon.gmail.com'; r[12][1] = ''; r[16][2] = r[3][2]; r[20][5] = r[7][5]
  r[24][2] = '+91 98765 43210'; r[27][5] = 'priya.sharma@outlook.com'; r[28][3] = ''; r[28][4] = ''; r[31][6] = '12345'
  return [['Source', 'Candidate Name', 'Mobile', 'Qualification', 'City', 'Email ID', 'Alternate Mobile'], ...r]
}
