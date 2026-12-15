import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useCRM } from '../context/CRMContext'
import { CC, EVN, DL, VR, SOURCES } from '../data/constants'
import { Modal, Table, Tag, KpiRow } from '../components/common/ui'
import { downloadCSV } from '../utils/csvUtils'
import { ymd, fD, fT, nabs, nmin } from '../utils/format'
import { useActing, isExec, isOwnerOrMgr, executives } from './shared'
import { renderTemplate } from '../utils/templates'
import { Page } from './Page'

export function Team({ flash }) {
  const { state, dispatch } = useCRM()
  const { role: rk } = useParams()
  const [add, setAdd] = useState(false)
  const [view, setView] = useState('list')
  const boss = state.users.find((u) => u.role === 'Business Owner')
  const under = (id) => state.users.filter((u) => u.managerId === id && u.role !== 'Business Owner')
  const count = (name) => state.leads.filter((l) => l.owner === name).length
  const node = (u, depth) => (
    <div key={u.id} style={{ marginLeft: depth * 28 }}>
      <div className="row" style={{ padding: '10px 0' }}>
        <div><b>{u.name}</b><small>{u.role} · {u.status}{u.role === 'Sales Executive' ? ` · ${count(u.name)} leads` : ''}</small></div>
      </div>
      {under(u.id).map((c) => node(c, depth + 1))}
    </div>
  )
  const L = (u) => (u.managerId ? state.users.find((x) => x.id === u.managerId)?.name : '—')
  return (
    <Page title="Team" sub="Employees, roles and reporting lines" actions={<><button className="btn" onClick={() => exportRowsTeam(state)}>Export CSV</button><button className="btn p" onClick={() => setAdd(true)}>+ Invite employee</button></>}>
      <div className="chips">{[['list', 'List'], ['tree', 'Hierarchy']].map(([k, l]) => <button key={k} className={`chip ${view === k ? 'on' : ''}`} onClick={() => setView(k)}>{l}</button>)}</div>
      {view === 'tree' && boss && <div className="card">{node(boss, 0)}</div>}
      {view === 'list' && <Table head={['Name', 'Role', 'Reports to', 'Leads', 'Status', 'Change']} rows={state.users.map((u) => ({ key: u.id, cells: [
        <b>{u.name}</b>, u.role, L(u), state.leads.filter((l) => l.owner === u.name).length,
        <Tag color={u.status === 'Active' ? 'var(--ok)' : 'var(--warn)'}>{u.status}</Tag>,
        u.role === 'Business Owner' ? '—' : <>
          <select value={u.role} onChange={(e) => dispatch({ type: 'UPDATE_USER', id: u.id, patch: { role: e.target.value } })} aria-label={`Role of ${u.name}`}><option>Manager</option><option>Sales Executive</option></select>{' '}
          <select value={u.status} onChange={(e) => dispatch({ type: 'UPDATE_USER', id: u.id, patch: { status: e.target.value } })} aria-label={`Status of ${u.name}`}><option>Active</option><option>Pending</option><option>Inactive</option></select>
        </>,
      ] }))} />
      }
      {add && <InviteModal onClose={() => setAdd(false)} dispatch={dispatch} flash={flash} />}
    </Page>
  )
}
function exportRowsTeam(state) {
  downloadCSV('team.csv', [['Name', 'Role', 'Reports to', 'Email', 'Status', 'Leads'], ...state.users.map((u) => [u.name, u.role, u.managerId ? state.users.find((x) => x.id === u.managerId)?.name || '' : '', u.email || '', u.status, state.leads.filter((l) => l.owner === u.name).length])])
}
function InviteModal({ onClose, dispatch, flash }) {
  const [v, setV] = useState({ name: '', email: '', role: 'Sales Executive' })
  const [err, setErr] = useState('')
  const save = () => {
    if (!v.name.trim()) return setErr('Enter the full name.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email)) return setErr('Enter a valid email.')
    dispatch({ type: 'ADD_USER', ...v }); flash(`Invitation sent to ${v.email}`); onClose()
  }
  return (
    <Modal title="Invite employee" onClose={onClose}>
      <label className="fl">Full name<input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></label>
      <label className="fl">Email<input value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} /></label>
      <label className="fl">Role<select value={v.role} onChange={(e) => setV({ ...v, role: e.target.value })}><option>Sales Executive</option><option>Manager</option></select></label>
      {err && <p className="sge" role="alert">{err}</p>}
      <div className="acts"><button className="btn p" onClick={save}>Send invite</button><button className="btn" onClick={onClose}>Cancel</button></div>
    </Modal>
  )
}

export function Messages() {
  const { state, dispatch } = useCRM()
  const { role: rk } = useParams()
  const me = useActing()
  const [tab, setTab] = useState('log')
  const [edit, setEdit] = useState(null)
  const [f, setF] = useState('all')
  const list = state.messages.filter((m) => f === 'all' || m.ch === f)
  const pending = state.messages.filter((m) => m.st === 'Pending' && m.hold).length
  const paused = state.leads.filter((l) => state.mute[l.id])
  const tag = (m) => (m.hold ? <Tag color="var(--warn)">Awaiting review</Tag> : m.st === 'Delivered' ? <Tag color="var(--ok)">Delivered</Tag> : m.st === 'Failed' ? <Tag color="var(--bad)">Failed</Tag> : <Tag color="var(--blue)">Sending…</Tag>)
  return (
    <Page title="Messages & greetings" sub="Greeting templates, automation rules and the message log"
      actions={tab === 'tpl' ? <button className="btn p" onClick={() => setEdit({ id: null, name: '', ch: 'whatsapp', sub: '', body: '' })}>+ New template</button> : null}>
      <div className="chips">{[['log', 'Message log'], ['auto', 'Automation'], ['tpl', 'Templates'], ['rules', 'Automation rules'], ['chan', 'Channels']].map(([k, l]) => <button key={k} className={`chip ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}>{l}{k === 'log' && pending ? ` (${pending} to review)` : ''}</button>)}</div>
      {tab === 'log' && (<>
        <div className="chips">{['all', ...Object.keys(CC)].map((c) => <button key={c} className={`chip ${f === c ? 'on' : ''}`} onClick={() => setF(c)}>{c === 'all' ? 'All channels' : c}</button>)}</div>
        <Table head={['Lead', 'Channel', 'Template', 'Trigger', 'Status', 'Time', 'By', 'Action']} empty="No messages yet." rows={list.slice(0, 60).map((m) => ({ key: m.id, cells: [m.lead, <Tag color={CC[m.ch]}>{m.ch}</Tag>, m.tpl, m.trig, <>{tag(m)}{m.why && <><br /><small className="late">{m.why}</small></>}</>, m.t, m.by,
          <>
            {m.hold && rk !== 'se' && <button className="btn s p" onClick={() => dispatch({ type: 'APPROVE_MESSAGE', id: m.id, by: me })}>Approve &amp; send</button>}
            {m.st === 'Failed' && <button className="btn s" onClick={() => dispatch({ type: 'RETRY_MESSAGE', id: m.id })}>Retry</button>}
          </>] }))} />
      </>)}
      {tab === 'auto' && (
        <div className="grid two">
          <div className="card"><h2>Automatic greetings</h2>
            <Toggle label="Send greetings automatically" sub="Runs when leads are created, imported or assigned" on={state.cfg.auto} onClick={() => dispatch({ type: 'TOGGLE_CFG', key: 'auto' })} />
            <Toggle label="Quiet hours" sub="Only send between 9 AM and 8 PM; anything else waits until 9 AM" on={state.cfg.quiet} onClick={() => dispatch({ type: 'TOGGLE_CFG', key: 'quiet' })} />
            <Toggle label="Manager review before sending" sub="Automatic messages wait for approval in the log" on={state.cfg.review} onClick={() => dispatch({ type: 'TOGGLE_CFG', key: 'review' })} />
            <div className="acts">
              <button className="btn" onClick={() => dispatch({ type: 'ADD_LEAD', name: ['Pooja Hegde', 'Kiran Bose', 'Aman Sethi', 'Lavanya Iyer'][state.counters.lead % 4], source: 'Website', mobile: '98' + String(10000000 + (state.counters.lead * 7919) % 89999999), email: 'demo' + state.counters.lead + '@example.com', owner: '—', by: me })}>Simulate: new website lead</button>
            </div>
            <p className="sub" style={{ fontSize: 12 }}>Simulated lead creation fires the “created” rules, exactly as a real lead would.</p>
          </div>
          <div className="card"><h2>Paused for these leads</h2>
            {paused.length === 0 && <p className="sub">No lead has automatic greetings paused. Pause one from its lead panel in Leads.</p>}
            {paused.map((l) => <div key={l.id} className="row"><div><b>{l.name}</b><small>{l.source}</small></div><button className="btn s" onClick={() => dispatch({ type: 'TOGGLE_MUTE', leadId: l.id })}>Resume</button></div>)}
          </div>
        </div>
      )}
      {tab === 'tpl' && <div className="grid pl">{state.templates.map((t) => (
        <div key={t.id} className="card"><Tag color={CC[t.ch]}>{t.ch}</Tag><h3 style={{ marginTop: 8 }}>{t.name}</h3>{t.sub && <small className="mu">Subject: {t.sub}</small>}<div className="cl" style={{ margin: '8px 0 12px' }}>{t.body}</div>
          <div className="acts" style={{ margin: 0 }}><button className="btn s" onClick={() => setEdit(t)}>Edit</button><button className="btn s d" onClick={() => dispatch({ type: 'DELETE_TEMPLATE', id: t.id })}>Delete</button></div></div>
      ))}</div>}
      {tab === 'rules' && <Table head={['When', 'Channel', 'Template', 'Timing', 'Active']} rows={state.rules.map((r) => { const t = state.templates.find((x) => x.id === r.tpl); return { key: r.id, cells: ['When: ' + EVN[r.ev], t ? <Tag color={CC[t.ch]}>{t.ch}</Tag> : '—', t ? t.name : 'Template deleted', r.dl, <button type="button" className={`tgl ${r.on ? 'on' : ''}`} role="switch" aria-label={EVN[r.ev]} aria-checked={!!r.on} onClick={() => dispatch({ type: 'TOGGLE_RULE', id: r.id })} /> ] } })} />}
      {tab === 'chan' && <div className="grid pl">{Object.entries(state.channels).map(([k, c]) => <div key={k} className="card"><Tag color={CC[k]}>{c.s}</Tag><p className="sub">{c.conn ? 'Connected (demo)' : 'Not connected'} · {c.on ? 'Enabled' : 'Disabled'}</p>{Object.entries(c.f).map(([l, v]) => <label key={l} className="fl">{l}<input defaultValue={v} /></label>)}</div>)}</div>}
      {edit && <TemplateModal t={edit} onClose={() => setEdit(null)} dispatch={dispatch} state={state} />}
    </Page>
  )
}
function Toggle({ label, sub, on, onClick }) {
  return <div className="row"><div><b>{label}</b><small>{sub}</small></div><button type="button" className={`tgl ${on ? 'on' : ''}`} role="switch" aria-checked={!!on} aria-label={label} onClick={onClick} /></div>
}
function TemplateModal({ t, onClose, dispatch, state }) {
  const [v, setV] = useState(t)
  const sample = state.leads[0]
  const preview = renderTemplate(v.body, sample, state)
  const save = () => { if (!v.name.trim() || !v.body.trim()) return; dispatch({ type: 'SAVE_TEMPLATE', id: t.id, patch: { name: v.name, ch: v.ch, sub: v.sub, body: v.body } }); onClose() }
  return (
    <Modal title={t.id ? 'Edit template' : 'New template'} onClose={onClose} width={560}>
      <label className="fl">Template name<input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></label>
      <label className="fl">Channel<select value={v.ch} onChange={(e) => setV({ ...v, ch: e.target.value })}>{Object.keys(CC).map((k) => <option key={k}>{k}</option>)}</select></label>
      {v.ch === 'email' && <label className="fl">Subject<input value={v.sub} onChange={(e) => setV({ ...v, sub: e.target.value })} /></label>}
      <label className="fl">Message<textarea rows={5} value={v.body} onChange={(e) => setV({ ...v, body: e.target.value })} /></label>
      <div className="chips">{VR.map((x) => <button key={x} className="chip" onClick={() => setV({ ...v, body: v.body + `{{${x}}}` })}>+ {x}</button>)}</div>
      <div className="pv"><div className="mb">{preview}</div></div>
      <div className="acts"><button className="btn p" onClick={save}>Save template</button><button className="btn" onClick={onClose}>Cancel</button></div>
    </Modal>
  )
}

export function Reports({ flash }) {
  const { state } = useCRM()
  const { role: rk } = useParams()
  const exec = isExec(rk)
  const sources = SOURCES.map((s) => { const ls = state.leads.filter((l) => l.source === s); const conv = ls.filter((l) => l.stage === 'Converted / Won').length; return [s, ls.length, conv, ls.length ? Math.round(conv / ls.length * 100) + '%' : '0%'] }).filter((r) => r[1] > 0)
  const stageRows = ['New Lead', 'Assigned', 'Contacted', 'Interested', 'Follow-up Required', 'Meeting Scheduled', 'Converted / Won', 'Lost'].map((s) => [s, state.leads.filter((l) => l.stage === s).length])
  return (
    <Page title="Reports" sub="Lead sources and stage funnel from the live data"
      actions={<><button className="btn" onClick={() => window.print()}>Print / save as PDF</button><button className="btn" onClick={() => downloadCSV('lead_source_report.csv', [['Source', 'Leads', 'Converted', 'Rate'], ...sources])}>Export CSV</button></>}>
      <div className="grid two">
        <div className="card"><h2>Lead source report</h2><Table head={['Source', 'Leads', 'Converted', 'Rate']} rows={sources.map((r) => ({ cells: r }))} /></div>
        <div className="card"><h2>Stage funnel</h2><Table head={['Stage', 'Leads']} rows={stageRows.map((r) => ({ cells: r }))} /></div>
      </div>
      {!exec && <p className="sub" style={{ marginTop: 12 }}>{state.leads.length} total leads · {state.calls.length} calls logged · {state.meetings.length} meetings</p>}
    </Page>
  )
}

export function Settings({ flash }) {
  const { state, dispatch } = useCRM()
  const [org, setOrg] = useState({ ...state.org })
  const set = (k) => (e) => setOrg({ ...org, [k]: e.target.value })
  return (
    <Page title="Organization settings" sub="Profile and notifications">
      <div className="grid two">
        <div className="card"><h2>Organization profile</h2>
          <label className="fl">Organization name<input value={org.name} onChange={set('name')} /></label>
          <label className="fl">Business email<input value={org.email} onChange={set('email')} /></label>
          <label className="fl">Phone<input value={org.phone} onChange={set('phone')} /></label>
          <label className="fl">City<input value={org.city} onChange={set('city')} /></label>
          <div className="acts"><button className="btn p" onClick={() => { dispatch({ type: 'SAVE_ORG', patch: org }); flash('Changes saved') }}>Save changes</button></div>
        </div>
        <div className="card"><h2>Notifications</h2>
          {[['lead', 'New lead alerts'], ['follow', 'Follow-up reminders'], ['meeting', 'Meeting reminders'], ['weekly', 'Weekly report email']].map(([k, l]) => (
            <div key={k} className="row"><div><b>{l}</b></div><button type="button" className={`tgl ${state.org.alerts[k] ? 'on' : ''}`} role="switch" aria-label={l} aria-checked={!!state.org.alerts[k]} onClick={() => dispatch({ type: 'TOGGLE_ALERT', key: k })} /></div>
          ))}
        </div>
      </div>
    </Page>
  )
}

export function Alerts() {
  const { state, dispatch } = useCRM()
  const { role: rk } = useParams()
  const me = useActing()
  const exec = isExec(rk)
  const now = Date.now()
  const [cat, setCat] = useState('all')
  const list = state.notifications.filter((n) => (!exec || n.u === me) && (cat === 'all' || n.cat === cat))
  const mine = state.notifications.filter((n) => !exec || n.u === me)
  const missed = state.followups.filter((f) => !f.done && f.due < now && (!exec || f.ex === me)).sort((a, b) => a.due - b.due)
  const L = (id) => state.leads.find((l) => l.id === id)?.name || '—'
  const cats = ['Follow-up Reminder', 'Missed Deadline', 'Meeting Reminder', 'Lead Assignment', 'Lead Status Update', 'Manager Alert']
  return (
    <Page title="Notifications" sub="Reminders, deadlines, meetings and lead activity"
      actions={<><button className="btn" onClick={() => dispatch({ type: 'MARK_ALL_READ' })}>Mark all read</button>{!exec && <Link className="btn" to={`/${rk}/notiset`} style={{ textDecoration: 'none' }}>Rules</Link>}</>}>
      <KpiRow items={[
        { label: 'Unread', value: mine.filter((n) => !n.read).length },
        { label: 'Missed deadlines', value: missed.length, tone: missed.length ? 'w' : '' },
        { label: 'Meeting updates', value: mine.filter((n) => n.cat === 'Meeting Reminder').length },
        { label: exec ? 'Lead updates' : 'Manager alerts', value: exec ? mine.filter((n) => n.cat === 'Lead Assignment' || n.cat === 'Lead Status Update').length : mine.filter((n) => n.cat === 'Manager Alert').length },
      ]} />
      {missed.length > 0 && (
        <div className="card miss" style={{ marginTop: 16 }}><h2>Missed follow-up deadlines</h2>
          {missed.map((f) => (
            <div key={f.id} className="row"><div><b>{L(f.leadId)}</b><small>{f.task} · was due {nabs(f.due)} · <span className="late">overdue by {nmin(now - f.due)}</span>{!exec ? ' · ' + f.ex : ''}</small></div>
              <button className="btn s g" onClick={() => dispatch({ type: 'COMPLETE_FOLLOWUP', id: f.id })}>Mark completed</button></div>
          ))}
        </div>
      )}
      <div className="chips" style={{ marginTop: 16 }}>
        <button className={`chip ${cat === 'all' ? 'on' : ''}`} onClick={() => setCat('all')}>All</button>
        {cats.map((c) => <button key={c} className={`chip ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>{c}</button>)}
      </div>
      <div className="card nl2">
        {list.length === 0 && <p className="sub" style={{ padding: 24, margin: 0 }}>No notifications here.</p>}
        {list.map((n) => (
          <div key={n.id} role="button" tabIndex={0} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click() } }} className={`nt ${n.read ? '' : 'un'}`} onClick={() => dispatch({ type: 'MARK_READ', id: n.id, read: n.read ? 0 : 1 })}>
            <div className="nb2"><div className="nh"><b>{n.title}</b>{n.kind && <Tag color="var(--pri)">{n.kind}</Tag>}</div><div className="nbd">{n.body}</div><small>{n.cat} · {nabs(n.t)}</small></div>
            <small>{n.read ? 'Read' : 'Unread'}</small>
          </div>
        ))}
      </div>
    </Page>
  )
}

export function NotificationRules({ flash }) {
  const { state, dispatch } = useCRM()
  const { role: rk } = useParams()
  const ns = state.ns
  const set = (key, value) => dispatch({ type: 'SET_NS', key, value: +value })
  const toggle = (key) => dispatch({ type: 'TOGGLE_NS', key })
  const row = (label, sub, control) => <div className="row"><div><b>{label}</b><small>{sub}</small></div>{control}</div>
  const sw = (key, label) => <button type="button" className={`tgl ${ns[key] ? 'on' : ''}`} role="switch" aria-checked={!!ns[key]} aria-label={label} onClick={() => toggle(key)} />
  const sel = (key, opts, label) => <select value={ns[key]} onChange={(e) => set(key, e.target.value)} aria-label={label} disabled={!ns.on}>{opts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
  const FUB = [[5, '5 minutes'], [15, '15 minutes'], [30, '30 minutes'], [60, '1 hour'], [1440, '1 day']]
  const GR = [[0, 'Immediately'], [15, '15 minutes'], [30, '30 minutes'], [60, '1 hour']]
  const UNC = [[15, '15 minutes'], [30, '30 minutes'], [60, '1 hour'], [120, '2 hours'], [240, '4 hours']]
  const ESC = [[60, '1 hour'], [120, '2 hours'], [240, '4 hours'], [1440, '1 day']]
  const simulate = (kind) => {
    const exec = rk === 'se' ? state.users.find((u) => u.role === 'Sales Executive' && u.name === state.session?.name)?.name : null
    const lead = state.leads.find((l) => !exec || l.owner === exec) || state.leads[0]
    const ex = lead?.owner && lead.owner !== '—' ? lead.owner : 'Arun Kumar'
    if (!lead) return
    if (kind === 'fu') dispatch({ type: 'ADD_FOLLOWUP', leadId: lead.id, task: 'Simulated follow-up call', ex, due: Date.now() + Math.max(1, ns.fub - 3) * 6e4 })
    if (kind === 'fm') dispatch({ type: 'ADD_FOLLOWUP', leadId: lead.id, task: 'Simulated overdue call', ex, due: Date.now() - (ns.grace + 2) * 6e4 })
    if (kind === 'asg') dispatch({ type: 'ASSIGN_LEAD', leadId: lead.id, owner: ex, by: 'Rahul Kumar', reason: 'Simulated' })
    if (kind === 'st') dispatch({ type: 'UPDATE_STAGE', leadId: lead.id, to: 'Contacted', by: ex })
    flash('Simulated. Check the bell in a moment.')
  }
  return (
    <Page title="Notification rules" sub="Choose which reminders and alerts are sent. Everything runs in your browser as a simulation."
      actions={<><button className="btn" onClick={() => { dispatch({ type: 'RESET_NS' }); flash('Defaults restored') }}>Restore defaults</button></>}>
      <div className="card" style={{ marginBottom: 16 }}>
        {row('In-app notifications', 'Master switch for all reminders and alerts', sw('on', 'In-app notifications'))}
        {row('Pop-up alerts', 'Show a short pop-up when a new notification arrives', sw('toast', 'Pop-up alerts'))}
        {row('Live checking', 'Check deadlines and reminders every second while the app is open. Off: only when you change a setting', sw('live', 'Live checking'))}
      </div>
      <div className="grid two">
        <div className="card"><h2>Follow-ups</h2>
          {row('Follow-up reminders', 'Tell the executive before a deadline', <div style={{ display: 'flex', gap: 8 }}>{sw('fu', 'Follow-up reminders')}{sel('fub', FUB, 'Remind before deadline')}</div>)}
          {row('Missed deadlines', 'Flag follow-ups that are overdue', <div style={{ display: 'flex', gap: 8 }}>{sw('miss', 'Missed deadlines')}{sel('grace', GR, 'Mark as missed after')}</div>)}
        </div>
        <div className="card"><h2>Meetings</h2>
          {row('Meeting reminders', 'Remind the executive before a meeting', sw('mt', 'Meeting reminders'))}
          <div className="chips" style={{ margin: '8px 0 12px' }}>{[[1440, '1 day before'], [60, '1 hour before'], [15, '15 minutes before']].map(([r, t]) => <button key={r} className={`chip ${ns.mtr.includes(r) ? 'on' : ''}`} onClick={() => dispatch({ type: 'TOGGLE_NS_MTR', r })} disabled={!ns.mt}>{t}</button>)}</div>
          {row('Meeting changes', 'Tell the executive when a meeting is scheduled, moved or cancelled', sw('mch', 'Meeting changes'))}
        </div>
        <div className="card"><h2>Leads</h2>
          {row('Lead assigned', 'Notify the executive when a lead is assigned', sw('asg', 'Lead assigned'))}
          {row('Lead status change', 'Notify the owner when a lead moves stage', sw('sta', 'Lead status change'))}
        </div>
        <div className="card"><h2>Manager alerts</h2>
          {row('Manager alerts', 'Escalations and summaries for the manager', sw('mgr', 'Manager alerts'))}
          {row('Lead not contacted', 'Alert when an assigned lead has no call after', sel('unc', UNC, 'Not contacted after'))}
          {row('Escalate overdue follow-ups', 'Alert the manager when a follow-up is this overdue', sel('esc', ESC, 'Escalate after'))}
          {row('Daily summary', 'One summary of pending work each day', sw('dig', 'Daily summary'))}
        </div>
      </div>
      {rk !== 'se' && (
        <div className="card" style={{ marginTop: 16 }}><h2>Try it</h2>
          <p className="sub">Each button creates sample activity, and the rules above decide what is sent.</p>
          <div className="chips">
            <button className="chip" onClick={() => simulate('fu')}>Follow-up due soon</button>
            <button className="chip" onClick={() => simulate('fm')}>Follow-up missed</button>
            <button className="chip" onClick={() => simulate('asg')}>Lead assigned</button>
            <button className="chip" onClick={() => simulate('st')}>Lead status change</button>
          </div>
        </div>
      )}
    </Page>
  )
}
