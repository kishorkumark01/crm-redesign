import { useCRM } from '../context/CRMContext'
import { ROLE_OF_HASH } from '../data/navigation'

export const roleFromHash = (rk) => ROLE_OF_HASH[rk] || 'Business Owner'
// The signed-in account's name, taken from the session (not from a hard-coded map)
export const useActing = () => {
  const { state } = useCRM()
  return state.session?.name || ''
}
export const isExec = (rk) => roleFromHash(rk) === 'Sales Executive'
export const isOwnerOrMgr = (rk) => roleFromHash(rk) !== 'Sales Executive'
export const executives = (state) => state.users.filter((u) => u.role === 'Sales Executive').map((u) => u.name)
export const scopedLeads = (state, rk, me) => (isExec(rk) ? state.leads.filter((l) => l.owner === me) : state.leads)
export const leadName = (state, id) => state.leads.find((l) => l.id === id)?.name || '—'
