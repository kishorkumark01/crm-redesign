// Exports the current, filtered rows of a screen as CSV or Excel. Used by Leads, Orders and Calls.
import { downloadCSV, downloadXLSX } from './csvUtils'
import { fD, fT } from './format'
import { calc } from '../data/sales'

export const leadRows = (leads) => [
  ['Name', 'Mobile', 'Email', 'Source', 'Stage', 'Owner', 'Course', 'Created'],
  ...leads.map((l) => [l.name, l.mobile || '', l.email || '', l.source, l.stage, l.owner === '—' ? 'Unassigned' : l.owner, l.course, fD(l.createdAt)]),
]
export const orderRows = (orders) => [
  ['Order', 'Customer', 'Executive', 'Course', 'Order date', 'Amount', 'Discount', 'Final value', 'Paid', 'Pending', 'Payment', 'Status'],
  ...orders.map((o) => { const x = calc(o); return [o.id, o.customer, o.ex, o.course, fD(o.date), o.amt, o.disc || 0, x.fin, x.paid, x.pend, x.ps, o.st] }),
]
export const callRows = (calls, leadName) => [
  ['When', 'Lead', 'Executive', 'Duration (sec)', 'Status', 'Notes'],
  ...calls.map((c) => [fD(c.t) + ' ' + fT(c.t), leadName(c.leadId), c.by, c.secs || 0, c.out, c.note || '']),
]

// Writes one file in the chosen format.
export function exportRows(kind, base, rows, sheet) {
  if (kind === 'xlsx') return downloadXLSX(base + '.xlsx', rows, sheet)
  return downloadCSV(base + '.csv', rows)
}
