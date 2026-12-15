// {{placeholder}} rendering for greeting templates. Values come from the lead and shared state.
import { courseFor } from '../data/seed'

export function renderTemplate(text, lead, state) {
  const exec = lead.owner && lead.owner !== '—' ? lead.owner : 'our admissions team'
  const v = { candidate_name: lead.name, sales_executive_name: exec, company_name: state.company, course_name: lead.course || courseFor(lead.name), lead_name: lead.name, executive_name: exec, course_or_product: lead.course || 'our programmes' }
  return String(text || '').replace(/\{\{\s*(\w+)\s*\}\}/g, (m, k) => (v[k] ?? m))
}
