import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useCRM } from '../context/CRMContext'
import { STG, SN, stageColor } from '../data/constants'
import { KpiRow, Table, StageTag } from '../components/common/ui'
import { nabs, ymd } from '../utils/format'
import { useActing, isExec, scopedLeads, roleFromHash } from './shared'
import { Page } from './Page'

const GROUPS = [['New', 'New', '#9CA3AF'], ['Contacted', 'Contacted', '#3B82F6'], ['Interested', 'Interested', '#EF2026'], ['Follow-up', 'Follow-up', '#F59E0B'], ['Converted', 'Orders', '#16A34A'], ['Lost', 'Lost', '#CBD5E1']]

export default function Dashboard() {
  const { state } = useCRM()
  // Brief skeleton on first paint only, while the KPI row lays out — no fake data, just a perceived-performance touch.
  const [ready, setReady] = useState(false)
  useEffect(() => { const t = setTimeout(() => setReady(true), 260); return () => clearTimeout(t) }, [])
  const { role: rk } = useParams()
  const me = useActing()
  const exec = isExec(rk)
  const now = Date.now(), today = ymd(now)
  const leads = scopedLeads(state, rk, me)
  const fu = state.followups.filter((f) => !f.done && (!exec || f.ex === me))
  const overdue = fu.filter((f) => f.due < now)
  const dueSoon = fu.filter((f) => f.due >= now).sort((a, b) => a.due - b.due)
  const meets = state.meetings.filter((m) => m.start > now && !['Cancelled', 'Completed'].includes(m.status) && (!exec || m.exec === me)).sort((a, b) => a.start - b.start)
  const callsToday = state.calls.filter((c) => ymd(c.t) === today && (!exec || c.by === me))
  const connected = callsToday.filter((c) => c.out === 'Connected').length
  const orders = state.leads.filter((l) => l.stage === 'Converted / Won' && (!exec || l.owner === me))
  const notif = state.notifications.filter((n) => !n.read && (!exec ? true : n.u === me)).length
  const hour = new Date().getHours()
  const greet = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'
  const uploadedToday = state.leads.filter((l) => ymd(l.createdAt) === today).length

  const kpis = exec
    ? [{ label: 'My leads', value: leads.length }, { label: 'Calls today', value: `${callsToday.length} · ${connected} connected` }, { label: 'Follow-ups due', value: fu.length, tone: overdue.length ? 'w' : '' }, { label: 'Orders', value: orders.length, tone: 'g' }]
    : [{ label: 'Uploaded today', value: uploadedToday }, { label: 'Overdue follow-ups', value: overdue.length, tone: overdue.length ? 'w' : '' }, { label: 'Calls today', value: `${callsToday.length} · ${connected} connected` }, { label: 'Orders', value: state.leads.filter((l) => l.stage === 'Converted / Won').length, tone: 'g' }]

  const counts = GROUPS.map(([k]) => leads.filter((l) => groupOf(l.stage) === k).length)
  const total = counts.reduce((a, b) => a + b, 0) || 1
  const up = [
    ...overdue.slice(0, 3).map((f) => ({ late: true, name: leadName(state, f.leadId), t: `Overdue · ${f.task} · ${nabs(f.due)}`, to: `/${rk}/followups` })),
    ...dueSoon.slice(0, 4).map((f) => ({ name: leadName(state, f.leadId), t: `${f.task} · ${nabs(f.due)}`, to: `/${rk}/followups` })),
    ...meets.slice(0, 2).map((m) => ({ name: m.lead, t: `Meeting · ${nabs(m.start)}`, to: `/${rk}/meetings` })),
  ].slice(0, 7)

  return (
    <Page title={`Good ${greet}, ${me.split(' ')[0]}`} sub={`${new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })} · ${exec ? 'Here is what to do next' : 'Here is how your team is doing'}`}
      actions={<Link className="btn p" to={`/${rk}/leads`}>+ Add lead</Link>}>
      {ready ? <KpiRow items={kpis} /> : (
        <div className="grid k">{kpis.map((_, i) => <div key={i} className="card kpi skel skel-kpi" />)}</div>
      )}
      <div className="grid two" style={{ marginTop: 16 }}>
        <div className="card"><h2>Up next</h2>
          {up.length === 0 && <p className="sub">Nothing due. Open Leads to start new conversations.</p>}
          {up.map((i, k) => (
            <Link key={k} className={`todo ${i.late ? 'late' : ''}`} to={i.to} style={{ color: 'inherit', textDecoration: 'none' }}>
              <i /><div><b>{i.name}</b><small>{i.t}</small></div>
            </Link>
          ))}
        </div>
        <div className="card"><h2>Pipeline</h2>
          <div className="pbar">{GROUPS.map(([k, , c], i) => <Link key={k} to={`/${rk}/leads`} title={`${k}: ${counts[i]}`} style={{ width: `${counts[i] / total * 100}%`, background: c, display: 'block' }} />)}</div>
          {GROUPS.map(([k, label, c], i) => (
            <Link key={k} className="pl" to={`/${rk}/leads`}><span><i style={{ background: c }} />{label}</span><b>{counts[i]}</b></Link>
          ))}
          <p className="sub" style={{ marginTop: 12 }}>{orders.length} converted {orders.length === 1 ? 'lead' : 'leads'} in view</p>
        </div>
      </div>
      {!exec && (
        <div className="card" style={{ marginTop: 16 }}><h2>Team today</h2>
          <Table head={['Executive', 'Leads', 'Calls today', 'Open follow-ups']} rows={state.users.filter((u) => u.role === 'Sales Executive').map((u) => ({ cells: [u.name, state.leads.filter((l) => l.owner === u.name).length, state.calls.filter((c) => ymd(c.t) === today && c.by === u.name).length, state.followups.filter((f) => !f.done && f.ex === u.name).length] }))} />
        </div>
      )}
      {notif > 0 && <p className="sub" style={{ marginTop: 12 }}><Link to={`/${rk}/alerts`}>{notif} unread notifications</Link></p>}
    </Page>
  )
}

function groupOf(stage) {
  const simple = STG[SN.indexOf(stage)]?.[2] || 'New'
  return { New: 'New', Contacted: 'Contacted', Interested: 'Interested', 'Follow-up': 'Follow-up', Converted: 'Converted', Lost: 'Lost' }[simple]
}
function leadName(state, id) { return state.leads.find((l) => l.id === id)?.name || '—' }
