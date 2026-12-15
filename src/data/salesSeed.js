import { DY } from '../utils/format'
import { INITIAL_INCENTIVES } from './sales'

// Demo orders. "d" = days from now (negative = past). pays = [daysAgo, amount, method].
const ROWS = [
  { c: 'Vikram Singh', ex: 'Rahul Kumar', course: 'MBA (Full-time)', amt: 450000, disc: 0, d: -40, due: -10, pays: [[-38, 450000, 'Bank transfer']], st: 'Completed' },
  { c: 'Sneha Kapoor', ex: 'Priya Sharma', course: 'B.Tech Counselling Package', amt: 180000, disc: 9000, d: -20, due: 10, pays: [[-18, 60000, 'UPI']], st: 'Processing' },
  { c: 'Rahul Kumar', ex: 'Arun Kumar', course: 'Data Science Certification', amt: 95000, disc: 0, d: -3, due: 27, pays: [], st: 'Confirmed' },
  { c: 'Amit Tiwari', ex: 'Arun Kumar', course: 'PGDM Marketing', amt: 320000, disc: 16000, d: -12, due: -2, pays: [[-11, 100000, 'Card']], st: 'Processing' },
  { c: 'Vikram Singh', ex: 'Rahul Kumar', course: 'Digital Marketing Diploma', amt: 60000, disc: 0, d: -9, due: 21, pays: [], st: 'Cancelled' },
  { c: 'Sneha Kapoor', ex: 'Priya Sharma', course: 'Test Prep Course', amt: 35000, disc: 3500, d: -60, due: -30, pays: [[-58, 31500, 'Cash']], st: 'Completed' },
]

export function buildOrders(now, leads) {
  return ROWS.map((r, i) => {
    const lead = leads.find((l) => l.name === r.c)
    return {
      id: 'ORD-' + (10241 + i), leadId: lead?.id || null, customer: r.c, ex: r.ex, course: r.course,
      date: now + r.d * DY, amt: r.amt, disc: r.disc, due: now + r.due * DY, st: r.st, note: '',
      pay: r.pays.map(([d, a, m], j) => ({ t: now + d * DY, a, m, r: 'RCPT-' + (7000 + i * 3 + j) })),
    }
  })
}
export const initialIncentives = () => INITIAL_INCENTIVES.map((r) => ({ ...r }))

export const seedPayouts = (now) => [
  { id: 'PAY-5001', ex: 'Arun Kumar', t: now - 62 * DY, amt: 1000, m: 'Bank transfer', r: 'NEFT48000011' },
  { id: 'PAY-5002', ex: 'Priya Sharma', t: now - 40 * DY, amt: 2000, m: 'Bank transfer', r: 'NEFT48000022' },
]
