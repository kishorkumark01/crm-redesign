import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useCRM } from '../context/CRMContext'
import { SOURCES } from '../data/constants'
import { KpiRow, Table, Tag } from '../components/common/ui'
import { DY, fD, ymd } from '../utils/format'
import { executives, useActing } from './shared'
import { Page } from './Page'

// Management view of all leads: totals, sources, team performance and leads still without an owner.
export default function Monitor() {
  const { state, dispatch } = useCRM()
  const { role: rk } = useParams()
  const me = useActing()
  const now = Date.now(), today = ymd(now)
  const [pick, setPick] = useState({})
  const execs = executives(state)
  const L = state.leads
  const unassigned = L.filter((l) => l.owner === '—').sort((a, b) => b.createdAt - a.createdAt)
  const converted = L.filter((l) => l.stage === 'Converted / Won').length
  const openFu = state.followups.filter((f) => !f.done)
  const overdue = openFu.filter((f) => f.due < now)
  const meetings = state.meetings.filter((m) => m.start > now && !['Cancelled', 'Completed'].includes(m.status))
  const callsToday = state.calls.filter((c) => ymd(c.t) === today)
  const rate = L.length ? Math.round((converted / L.length) * 100) : 0
  const bySource = SOURCES.map((s) => [s, L.filter((l) => l.source === s).length]).filter((x) => x[1] > 0)
  const maxSrc = Math.max(1, ...bySource.map((x) => x[1]))
  const team = execs.map((ex) => {
    const ls = L.filter((l) => l.owner === ex)
    const calls = state.calls.filter((c) => c.by === ex)
    return {
      ex, leads: ls.length, calls: calls.length, connected: calls.filter((c) => c.out === 'Connected').length,
      meetings: state.meetings.filter((m) => m.exec === ex && m.status === 'Completed').length,
      overdue: overdue.filter((f) => f.ex === ex).length,
      conv: ls.length ? Math.round((ls.filter((l) => l.stage === 'Converted / Won').length / ls.length) * 100) : 0,
    }
  })
  const assign = (leadId) => {
    const ex = pick[leadId] || execs[0]
    if (ex) dispatch({ type: 'ASSIGN_LEAD', leadId, owner: ex, by: me, reason: 'Assigned from monitoring' })
  }
  return (
    <Page title="Lead monitoring" sub="All leads, follow-ups and team activity in one place">
      <KpiRow items={[
        { label: 'Total leads', value: L.length },
        { label: 'Unassigned', value: unassigned.length, tone: unassigned.length ? 'w' : '' },
        { label: 'Calls today', value: callsToday.length },
        { label: 'Pending follow-ups', value: openFu.length },
        { label: 'Overdue follow-ups', value: overdue.length, tone: overdue.length ? 'w' : '' },
        { label: 'Meetings ahead', value: meetings.length },
        { label: 'Conversion', value: rate + '%', tone: 'g' },
      ]} />
      <div className="grid two" style={{ marginTop: 16 }}>
        <div className="card"><h2>Leads by source</h2>
          {bySource.length === 0 && <p className="sub">No leads yet.</p>}
          {bySource.map(([s, n]) => (
            <div key={s} className="row" style={{ display: 'block' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><b>{s}</b><span>{n}</span></div>
              <div style={{ height: 8, background: 'var(--bd)', borderRadius: 4, marginTop: 6 }}>
                <div style={{ width: `${(n / maxSrc) * 100}%`, height: 8, borderRadius: 4, background: 'linear-gradient(90deg,var(--blue),var(--cyan))' }} />
              </div>
            </div>
          ))}
        </div>
        <div className="card"><h2>Unassigned leads</h2>
          {unassigned.length === 0 && <p className="sub">Every lead has an owner.</p>}
          {unassigned.slice(0, 8).map((l) => (
            <div key={l.id} className="row">
              <div><b>{l.name}</b><small>{l.source} · added {fD(l.createdAt)}</small></div>
              <select value={pick[l.id] || execs[0] || ''} onChange={(e) => setPick({ ...pick, [l.id]: e.target.value })} aria-label={`Assign ${l.name} to`}>
                {execs.map((x) => <option key={x}>{x}</option>)}
              </select>
              <button className="btn s p" onClick={() => assign(l.id)}>Assign</button>
            </div>
          ))}
          {unassigned.length > 8 && <small className="sub">+{unassigned.length - 8} more. Use Leads to assign them in bulk.</small>}
        </div>
      </div>
      <div className="card" style={{ marginTop: 16 }}><h2>Team performance</h2>
        <Table head={['Executive', 'Leads', 'Calls', 'Connected', 'Meetings done', 'Overdue follow-ups', 'Conversion']} empty="No executives yet." rows={team.map((t) => ({ key: t.ex, cells: [
          <b>{t.ex}</b>, t.leads, t.calls, t.connected, t.meetings,
          t.overdue ? <Tag color="var(--bad)">{t.overdue}</Tag> : 0, t.conv + '%',
        ] }))} />
      </div>
    </Page>
  )
}
