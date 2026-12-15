import { Phone } from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useCRM } from '../context/CRMContext'
import { CALL_OUTCOMES, XRS, XST, XU, XP, XR, TSC } from '../data/constants'
import { Modal, Table, Tag, KpiRow } from '../components/common/ui'
import { DY, fD, fT, nabs, ymd, nrel, tfm } from '../utils/format'
import { useActing, executives, isExec, scopedLeads } from './shared'
import { Page } from './Page'
import { exportRows, callRows } from '../utils/exportUtils'
import Dialer from './Dialer'

const statusOf = (m, now) => {
  if (m.status === 'Completed' || m.status === 'Cancelled') return m.status
  if (m.start + m.dur * 6e4 < now) return 'Missed'
  if (m.start <= now && now < m.start + m.dur * 6e4) return 'In Progress'
  return m.status === 'Rescheduled' ? 'Rescheduled' : m.status === 'Upcoming' ? 'Upcoming' : m.status
}
const Badge = ({ s }) => <span className="tag" style={{ '--c': { Upcoming: 'var(--blue)', Rescheduled: 'var(--warn)', Completed: 'var(--ok)', Cancelled: 'var(--muted)', Missed: 'var(--bad)', 'In Progress': 'var(--cyan)' }[s] || 'var(--muted)' }}>{s}</span>

export function FollowUps() {
  const { state, dispatch } = useCRM()
  const { role: rk } = useParams()
  const me = useActing(), exec = isExec(rk)
  const [resch, setResch] = useState(null)
  const now = Date.now()
  const list = state.followups.filter((f) => !exec || f.ex === me).sort((a, b) => a.done - b.done || a.due - b.due)
  const cls = (f) => (f.done ? 'Completed' : f.due < now ? 'Missed' : 'Upcoming')
  const L = (id) => state.leads.find((l) => l.id === id)?.name || '—'
  return (
    <Page title={exec ? 'Follow-ups' : 'Follow-up monitoring'} sub="Due soon, upcoming and missed deadlines">
      <KpiRow items={[{ label: 'Missed', value: list.filter((f) => cls(f) === 'Missed').length, tone: 'w' }, { label: 'Upcoming', value: list.filter((f) => cls(f) === 'Upcoming').length }, { label: 'Completed', value: list.filter((f) => f.done).length, tone: 'g' }]} />
      <div style={{ height: 16 }} />
      <Table head={['Lead', 'Task', 'Deadline', ...(exec ? [] : ['Executive']), 'Status', 'Actions']} rows={list.map((f) => ({ key: f.id, cells: [
        <b>{L(f.leadId)}</b>, f.task, <>{fD(f.due)} · {fT(f.due)}<br /><small className={cls(f) === 'Missed' ? 'late' : 'mu'}>{f.done ? 'Completed' : f.due < now ? 'Missed' : 'in ' + Math.max(1, Math.round((f.due - now) / 6e4)) + ' min'}</small></>,
        ...(exec ? [] : [f.ex]), <Tag color={cls(f) === 'Missed' ? 'var(--bad)' : cls(f) === 'Completed' ? 'var(--ok)' : 'var(--blue)'}>{cls(f)}</Tag>,
        f.done ? '—' : <><button className="btn s g" onClick={() => dispatch({ type: 'COMPLETE_FOLLOWUP', id: f.id })}>Mark completed</button>{' '}<button className="btn s" onClick={() => setResch(f)}>Reschedule</button></>,
      ] }))} />
      {resch && <ReschedFollow f={resch} onClose={() => setResch(null)} dispatch={dispatch} />}
    </Page>
  )
}
function ReschedFollow({ f, onClose, dispatch }) {
  const [d, setD] = useState(ymd(Date.now() + DY))
  const [t, setT] = useState('10:00')
  return (
    <Modal title="Reschedule follow-up" onClose={onClose}>
      <label className="fl">New date<input type="date" min={ymd(Date.now())} value={d} onChange={(e) => setD(e.target.value)} /></label>
      <label className="fl">New time<input type="time" value={t} onChange={(e) => setT(e.target.value)} /></label>
      <div className="acts"><button className="btn p" onClick={() => { dispatch({ type: 'RESCHEDULE_FOLLOWUP', id: f.id, due: new Date(d + 'T' + t).getTime() }); onClose() }}>Reschedule</button><button className="btn" onClick={onClose}>Cancel</button></div>
    </Modal>
  )
}

export function Meetings() {
  const { state, dispatch } = useCRM()
  const { role: rk } = useParams()
  const me = useActing(), exec = isExec(rk)
  const [tab, setTab] = useState('list')
  const [action, setAction] = useState(null)
  const now = Date.now()
  const list = state.meetings.filter((m) => !exec || m.exec === me).sort((a, b) => a.start - b.start)
  const L = (id) => state.leads.find((l) => l.id === id)?.name || '—'
  return (
    <Page title={exec ? 'My meetings' : 'Meetings'} sub="Google Meet and Teams meetings with leads">
      <div className="chips">{[['list', 'List'], ['cal', 'Upcoming by day']].map(([k, l]) => <button key={k} className={`chip ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}>{l}</button>)}</div>
      <KpiRow items={[{ label: 'Today', value: list.filter((m) => ymd(m.start) === ymd(now) && m.status !== 'Cancelled').length }, { label: 'Coming up', value: list.filter((m) => m.start > now && !['Cancelled', 'Completed'].includes(m.status)).length }, { label: 'Completed', value: list.filter((m) => m.status === 'Completed').length, tone: 'g' }, { label: 'Missed', value: list.filter((m) => statusOf(m, now) === 'Missed').length, tone: 'w' }]} />
      <div style={{ height: 16 }} />
      {tab === 'list' ? (
        <Table head={['When', 'Meeting', ...(exec ? [] : ['Executive']), 'Candidate', 'Platform', 'Status', 'Actions']} empty="No meetings yet." rows={list.map((m) => ({ key: m.id, cells: [
          <><b>{fD(m.start)}</b><br /><small>{fT(m.start)} – {fT(m.start + m.dur * 6e4)}</small></>, <><b>{m.title}</b><br /><small className="mu">{m.purpose}</small></>,
          ...(exec ? [] : [m.exec]), L(m.leadId), <Tag color={m.pv === 'teams' ? 'var(--violet)' : 'var(--ok)'}>{XP[m.pv]}</Tag>, <Badge s={statusOf(m, now)} />,
          <>{m.status !== 'Cancelled' && m.status !== 'Completed' && <><button className="btn s" onClick={() => setAction({ type: 'resch', m })}>Reschedule</button>{' '}<button className="btn s d" onClick={() => setAction({ type: 'cancel', m })}>Cancel</button>{' '}<button className="btn s g" onClick={() => setAction({ type: 'done', m })}>Complete</button></>}</>,
        ] }))} />
      ) : (
        <Calendar list={list} />
      )}
      {action?.type === 'resch' && <ReschMeet m={action.m} dispatch={dispatch} onClose={() => setAction(null)} />}
      {action?.type === 'cancel' && <CancelMeet m={action.m} dispatch={dispatch} onClose={() => setAction(null)} />}
      {action?.type === 'done' && <DoneMeet m={action.m} dispatch={dispatch} me={me} onClose={() => setAction(null)} />}
    </Page>
  )
}
function Calendar({ list }) {
  const days = {}
  list.forEach((m) => { (days[ymd(m.start)] ??= []).push(m) })
  const keys = Object.keys(days).sort()
  if (!keys.length) return <p className="sub">No meetings to show.</p>
  return keys.map((k) => (
    <div key={k} className="card" style={{ marginBottom: 12 }}><h2>{fD(new Date(k + 'T00:00').getTime())} · {days[k].length} meeting(s)</h2>
      {days[k].map((m) => <div key={m.id} className="row"><div><b>{fT(m.start)} · {m.title}</b><small>{m.lead} · {m.exec} · {m.dur} min</small></div><Tag>{XP[m.pv]}</Tag></div>)}
    </div>
  ))
}
function ReschMeet({ m, dispatch, onClose }) {
  const [d, setD] = useState(ymd(Math.max(m.start, Date.now()) + DY))
  const [t, setT] = useState(new Date(m.start).toTimeString().slice(0, 5))
  const [r, setR] = useState(XRS[0])
  return (
    <Modal title="Reschedule meeting" onClose={onClose}>
      <p className="sub">{m.title} with {m.lead}. Currently {fD(m.start)} {fT(m.start)}.</p>
      <label className="fl">New date<input type="date" min={ymd(Date.now())} value={d} onChange={(e) => setD(e.target.value)} /></label>
      <label className="fl">New time<input type="time" value={t} onChange={(e) => setT(e.target.value)} /></label>
      <label className="fl">Reason<select value={r} onChange={(e) => setR(e.target.value)}>{XRS.map((x) => <option key={x}>{x}</option>)}</select></label>
      <div className="acts"><button className="btn p" onClick={() => { const s = new Date(d + 'T' + t).getTime(); if (!(s > Date.now())) return; dispatch({ type: 'RESCHEDULE_MEETING', id: m.id, start: s, reason: r }); onClose() }}>Reschedule</button><button className="btn" onClick={onClose}>Cancel</button></div>
    </Modal>
  )
}
function CancelMeet({ m, dispatch, onClose }) {
  const [r, setR] = useState(XRS[0])
  return (
    <Modal title="Cancel meeting" onClose={onClose}>
      <p className="sub">{m.title} with {m.lead}.</p>
      <label className="fl">Reason<select value={r} onChange={(e) => setR(e.target.value)}>{XRS.map((x) => <option key={x}>{x}</option>)}</select></label>
      <div className="acts"><button className="btn d" onClick={() => { dispatch({ type: 'CANCEL_MEETING', id: m.id, reason: r }); onClose() }}>Cancel meeting</button><button className="btn" onClick={onClose}>Keep meeting</button></div>
    </Modal>
  )
}
function DoneMeet({ m, dispatch, me, onClose }) {
  const [res, setRes] = useState('Interested')
  const [sum, setSum] = useState('')
  return (
    <Modal title="Complete meeting" onClose={onClose}>
      <label className="fl">Outcome<select value={res} onChange={(e) => setRes(e.target.value)}>{['Interested', 'Needs follow-up', 'Not interested', 'Converted', 'No decision'].map((x) => <option key={x}>{x}</option>)}</select></label>
      <label className="fl">Discussion summary<textarea rows={3} value={sum} onChange={(e) => setSum(e.target.value)} /></label>
      <div className="acts"><button className="btn p" onClick={() => { dispatch({ type: 'COMPLETE_MEETING', id: m.id, res, sum, by: me }); onClose() }}>Save outcome</button><button className="btn" onClick={onClose}>Cancel</button></div>
    </Modal>
  )
}

export function Calls() {
  const { state, dispatch } = useCRM()
  const { role: rk } = useParams()
  const me = useActing(), exec = isExec(rk)
  const [outF, setOutF] = useState('all')
  const [ex, setEx] = useState('all')
  const now = Date.now()
  const L = (id) => state.leads.find((l) => l.id === id)?.name || '—'
  const list = state.calls.filter((c) => (!exec || c.by === me) && (outF === 'all' || c.out === outF) && (exec || ex === 'all' || c.by === ex))
  const connected = list.filter((c) => c.out === 'Connected').length
  const talk = list.reduce((s, c) => s + (c.secs || 0), 0)
  const leads = scopedLeads(state, rk, me)
  const [makeFor, setMakeFor] = useState(leads[0]?.id || '')
  const [log, setLog] = useState(null)
  return (
    <Page title={exec ? 'My call log' : 'Call activity'} sub="Every call, its status, duration and outcome"
      actions={<><button className="btn" onClick={() => exportRows('csv', 'calls', callRows(list, L), 'Calls')}>Export CSV</button><button className="btn" onClick={() => exportRows('xlsx', 'calls', callRows(list, L), 'Calls')}>Export Excel</button><button className="btn g" onClick={() => setLog(makeFor || leads[0]?.id)}><Phone size={15}/> Log a call</button></>}>
      <Dialer leads={leads} me={me} />
      <KpiRow items={[{ label: 'Total calls', value: list.length }, { label: 'Connected', value: connected, tone: 'g' }, { label: 'Connect rate', value: (list.length ? Math.round(connected / list.length * 100) : 0) + '%' }, { label: 'Talk time', value: tfm(talk) }]} />
      <div className="card mx-bar" style={{ marginTop: 16 }}>
        <select aria-label="Call outcome" value={outF} onChange={(e) => setOutF(e.target.value)}><option value="all">All outcomes</option>{['Connected', 'No Answer', 'Busy', 'Call Back Requested', 'Not Connected', 'Invalid Number'].map((x) => <option key={x}>{x}</option>)}</select>
        {!exec && <select aria-label="Executive" value={ex} onChange={(e) => setEx(e.target.value)}><option value="all">All executives</option>{executives(state).map((x) => <option key={x}>{x}</option>)}</select>}
      </div>
      <Table head={['When', 'Lead', 'Executive', 'Duration', 'Status', 'Notes']} empty="No calls match these filters." rows={list.slice(0, 60).map((c) => ({ key: c.id, cells: [<>{fD(c.t)}<br /><small className="mu">{fT(c.t)} · {nrel(c.t)}</small></>, L(c.leadId), c.by, c.secs ? tfm(c.secs) : '—', <Tag color={TSC[c.out] || 'var(--muted)'}>{c.out}</Tag>, c.note || '—'] }))} />
      {log && <LogCall leadId={log} leads={leads} onClose={() => setLog(null)} dispatch={dispatch} me={me} />}
    </Page>
  )
}
function LogCall({ leadId, leads, onClose, dispatch, me }) {
  const [id, setId] = useState(leadId)
  const [out, setOut] = useState('Connected')
  const [note, setNote] = useState('')
  return (
    <Modal title="Log a call" onClose={onClose}>
      <label className="fl">Lead<select value={id} onChange={(e) => setId(e.target.value)}>{leads.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select></label>
      <div className="chips">{CALL_OUTCOMES.map((c) => <button key={c} className={`chip ${out === c ? 'on' : ''}`} onClick={() => setOut(c)}>{c}</button>)}</div>
      <label className="fl">Notes<textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} /></label>
      <div className="acts"><button className="btn p" disabled={!id || !note.trim()} onClick={() => { dispatch({ type: 'ADD_CALL', leadId: id, by: me, out, note: note.trim() }); onClose() }}>Save call</button><button className="btn" onClick={onClose}>Cancel</button></div>
    </Modal>
  )
}

export function Tasks() {
  const { state, dispatch } = useCRM()
  return (
    <Page title="My tasks" sub={`${state.tasks.filter((t) => t.done).length} completed`}>
      <div className="card">
        {state.tasks.map((t) => (
          <div key={t.id} className="row">
            <div>{t.done ? <s>✅ {t.text}</s> : <>⬜ {t.text}</>}</div>
            {!t.done && <button className="btn s g" onClick={() => dispatch({ type: 'TOGGLE_TASK', id: t.id })}>Mark completed</button>}
          </div>
        ))}
      </div>
    </Page>
  )
}

export function Performance() {
  const { state } = useCRM()
  const { role: rk } = useParams()
  const me = useActing(), exec = isExec(rk)
  const people = exec ? state.users.filter((u) => u.name === me) : state.users.filter((u) => u.role === 'Sales Executive')
  const rows = people.map((u) => {
    const ls = state.leads.filter((l) => l.owner === u.name)
    const calls = state.calls.filter((c) => c.by === u.name)
    const conv = ls.filter((l) => l.stage === 'Converted / Won').length
    const meets = state.meetings.filter((m) => m.exec === u.name && m.status === 'Completed').length
    return { cells: [u.name, ls.length, calls.length, calls.filter((c) => c.out === 'Connected').length, meets, conv, ls.length ? Math.round(conv / ls.length * 100) + '%' : '0%'] }
  })
  return (
    <Page title={exec ? 'My performance' : 'Team performance'} sub="Calls, meetings and conversions from the shared data">
      <Table head={['Executive', 'Leads', 'Calls', 'Connected', 'Meetings done', 'Orders', 'Conversion']} rows={rows} />
    </Page>
  )
}
