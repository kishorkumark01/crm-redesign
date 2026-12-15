import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useCRM } from '../context/CRMContext'
import { STG, SN } from '../data/constants'
import { KpiRow, Table, Avatar } from '../components/common/ui'
import { nabs, ymd } from '../utils/format'
import { useActing, isExec, scopedLeads } from './shared'
import { Page } from './Page'

import { ActivityChart, PipelineChart } from '../components/common/Charts'
import { Plus, CalendarDays, ArrowRight, Clock3, CalendarClock, CircleCheck } from 'lucide-react'

const GROUPS = [
  ['New', 'New', 'var(--blue)'],
  ['Contacted', 'Contacted', 'var(--cyan)'],
  ['Interested', 'Interested', 'var(--violet)'],
  ['Follow-up', 'Follow-up', 'var(--amber)'],
  ['Converted', 'Orders', 'var(--teal)'],
  ['Lost', 'Lost', 'var(--muted)'],
]

export default function Dashboard() {
  const { state } = useCRM()
  // Brief skeleton on first paint only, while the KPI row lays out — no fake data, just a perceived-performance touch.
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 260)
    return () => clearTimeout(t)
  }, [])
  const { role: rk } = useParams()
  const me = useActing()
  const exec = isExec(rk)
  const now = Date.now(),
    today = ymd(now)
  const leads = scopedLeads(state, rk, me)
  const fu = state.followups.filter((f) => !f.done && (!exec || f.ex === me))
  const overdue = fu.filter((f) => f.due < now)
  const dueSoon = fu.filter((f) => f.due >= now).sort((a, b) => a.due - b.due)
  const meets = state.meetings
    .filter(
      (m) => m.start > now && !['Cancelled', 'Completed'].includes(m.status) && (!exec || m.exec === me),
    )
    .sort((a, b) => a.start - b.start)
  const callsToday = state.calls.filter((c) => ymd(c.t) === today && (!exec || c.by === me))
  const connected = callsToday.filter((c) => c.out === 'Connected').length
  const orders = state.leads.filter((l) => l.stage === 'Converted / Won' && (!exec || l.owner === me))
  const notif = state.notifications.filter((n) => !n.read && (!exec ? true : n.u === me)).length
  const hour = new Date().getHours()
  const greet = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'
  const uploadedToday = state.leads.filter((l) => ymd(l.createdAt) === today).length

  const kpis = exec
    ? [
        { label: 'My leads', value: leads.length },
        { label: 'Calls today', value: `${callsToday.length} · ${connected} connected` },
        { label: 'Follow-ups due', value: fu.length, tone: overdue.length ? 'w' : '' },
        { label: 'Orders', value: orders.length, tone: 'g' },
      ]
    : [
        { label: 'Uploaded today', value: uploadedToday },
        { label: 'Overdue follow-ups', value: overdue.length, tone: overdue.length ? 'w' : '' },
        { label: 'Calls today', value: `${callsToday.length} · ${connected} connected` },
        {
          label: 'Orders',
          value: state.leads.filter((l) => l.stage === 'Converted / Won').length,
          tone: 'g',
        },
      ]

  const counts = GROUPS.map(([k]) => leads.filter((l) => groupOf(l.stage) === k).length)
  const up = [
    ...overdue
      .slice(0, 3)
      .map((f) => ({
        late: true,
        name: leadName(state, f.leadId),
        t: `Overdue · ${f.task} · ${nabs(f.due)}`,
        to: `/${rk}/followups`,
      })),
    ...dueSoon
      .slice(0, 4)
      .map((f) => ({
        name: leadName(state, f.leadId),
        t: `${f.task} · ${nabs(f.due)}`,
        to: `/${rk}/followups`,
      })),
    ...meets
      .slice(0, 2)
      .map((m) => ({ name: m.lead, t: `Meeting · ${nabs(m.start)}`, to: `/${rk}/meetings` })),
  ].slice(0, 7)

  return (
    <Page
      title={`Good ${greet}, ${me === 'Business Owner' ? me : me.split(' ')[0]}`}
      sub={
        <>
          <CalendarDays size={15} />
          {`${new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}`}
        </>
      }
      actions={
        <Link className="btn p" state={{ add: true }} to={`/${rk}/leads`}>
          <Plus size={17} /> Add lead
        </Link>
      }
    >
      {ready ? (
        <KpiRow items={kpis} />
      ) : (
        <div className="grid k">
          {kpis.map((_, i) => (
            <div key={i} className="card kpi skel skel-kpi" />
          ))}
        </div>
      )}
      <div className="dashboard-panels">
        <ActivityChart leads={leads} calls={state.calls.filter((c) => !exec || c.by === me)} />
        <PipelineChart groups={GROUPS} counts={counts} rk={rk}>
          <CircleCheck size={16} /> {orders.length} converted {orders.length === 1 ? 'lead' : 'leads'} in view
        </PipelineChart>
      </div>
      <div className={exec ? '' : 'dashboard-panels bottom-panels'}>
        <div className="card upcoming">
          <div className="panel-head">
            <h2>Up next</h2>
            <Link to={`/${rk}/followups`}>
              Follow-ups <ArrowRight size={15} />
            </Link>
          </div>
          {up.length === 0 && <p className="sub">Nothing due. Open Leads to start new conversations.</p>}
          {up.map((i, k) => (
            <Link
              key={k}
              className={`todo ${i.late ? 'late' : ''}`}
              to={i.to}
              style={{ color: 'inherit', textDecoration: 'none' }}
            >
              <span>{i.t.startsWith('Meeting') ? <CalendarClock size={17} /> : <Clock3 size={17} />}</span>
              <div>
                <b>{i.name}</b>
                <small>{i.t}</small>
              </div>
            </Link>
          ))}
        </div>
        {!exec && (
          <div className="card team-today">
            <div className="panel-head">
              <h2>Team today</h2>
              <Link to={`/${rk}/team`}>
                View team <ArrowRight size={15} />
              </Link>
            </div>
            <Table
              head={['Executive', 'Leads', 'Calls today', 'Open follow-ups']}
              rows={state.users
                .filter((u) => u.role === 'Sales Executive')
                .map((u) => ({
                  cells: [
                    <span className="nm">
                      <Avatar name={u.name} />
                      {u.name}
                    </span>,
                    state.leads.filter((l) => l.owner === u.name).length,
                    state.calls.filter((c) => ymd(c.t) === today && c.by === u.name).length,
                    state.followups.filter((f) => !f.done && f.ex === u.name).length,
                  ],
                }))}
            />
          </div>
        )}
      </div>
      {notif > 0 && (
        <p className="sub" style={{ marginTop: 12 }}>
          <Link to={`/${rk}/alerts`}>{notif} unread notifications</Link>
        </p>
      )}
    </Page>
  )
}

function groupOf(stage) {
  const simple = STG[SN.indexOf(stage)]?.[2] || 'New'
  return {
    New: 'New',
    Contacted: 'Contacted',
    Interested: 'Interested',
    'Follow-up': 'Follow-up',
    Converted: 'Converted',
    Lost: 'Lost',
  }[simple]
}
function leadName(state, id) {
  return state.leads.find((l) => l.id === id)?.name || '—'
}
