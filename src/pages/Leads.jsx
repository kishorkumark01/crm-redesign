import { Phone, CalendarPlus, Send, NotebookPen, Workflow, UserRoundPlus } from "lucide-react"
import { useEffect, useMemo, useState } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import { useCRM } from '../context/CRMContext'
import { CALL_OUTCOMES, SGF, SGFD, SN, STG, XU, SOURCES, CRS, XP, PTH, stageColor } from '../data/constants'
import { Modal, StageTag, Table, Tag } from '../components/common/ui'
import { fD, fT, nabs, ymd, DY, nrel } from '../utils/format'
import { renderTemplate } from '../utils/templates'
import { useActing, executives, isExec, isOwnerOrMgr, scopedLeads } from './shared'
import { Page } from './Page'
import { exportRows, leadRows } from '../utils/exportUtils'

export default function Leads({ flash }) {
  const { state, dispatch } = useCRM()
  const { role: rk } = useParams()
  const me = useActing()
  const [q, setQ] = useState('')
  const [stageF, setStageF] = useState('all')
  const location = useLocation()
  // Opened from the pipeline: select the lead and open its stage form straight away
  const incoming = location.state || {}
  const [selId, setSelId] = useState(incoming.leadId || null)
  const [modal, setModal] = useState(incoming.to ? { type: 'stage', to: incoming.to } : null) // {type, ...}
  const [checked, setChecked] = useState({})
  useEffect(() => {
    if (incoming.leadId) {
      setStageF('all')
      setQ('')
      setSelId(incoming.leadId)
    }
    if (incoming.add) setModal({ type:'add' })
  }, [location.key])
  const base = scopedLeads(state, rk, me)
  const rows = useMemo(() => base.filter((l) =>
    (stageF === 'all' || l.stage === stageF) && (!q || l.name.toLowerCase().includes(q.toLowerCase()) || l.source.toLowerCase().includes(q.toLowerCase()))), [base, q, stageF])
  const lead = state.leads.find((l) => l.id === (selId || rows[0]?.id))
  const sel = lead && rows.some((r) => r.id === lead.id) ? lead : rows[0]
  const canAssign = isOwnerOrMgr(rk)
  const selectedIds = Object.keys(checked).filter((k) => checked[k])

  const bulkAssign = (ex) => {
    selectedIds.forEach((id) => dispatch({ type: 'ASSIGN_LEAD', leadId: id, owner: ex, by: me, reason: 'Bulk assignment' }))
    setChecked({}); flash(`${selectedIds.length} lead(s) assigned to ${ex}`)
  }

  return (
    <Page title={isExec(rk) ? 'My leads' : 'Leads'} sub={`${base.length} leads · pick a lead to call, message, update or review its history`}
      actions={<><button className="btn" onClick={() => exportRows('csv', 'leads', leadRows(rows), 'Leads')}>Export CSV</button><button className="btn" onClick={() => exportRows('xlsx', 'leads', leadRows(rows), 'Leads')}>Export Excel</button><button className="btn p" onClick={() => setModal({ type: 'add' })}>+ Add lead</button></>}>
      <div className="card mx-bar">
        <input placeholder="Search name or source" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search leads" />
        <select value={stageF} onChange={(e) => setStageF(e.target.value)} aria-label="Stage filter">
          <option value="all">All stages</option>{SN.map((s) => <option key={s}>{s}</option>)}
        </select>
        {canAssign && selectedIds.length > 0 && (
          <>
            <b>{selectedIds.length} selected</b>
            <select aria-label="Assign selected leads to" id="bulk-ex" defaultValue={executives(state)[0]}>{executives(state).map((e) => <option key={e}>{e}</option>)}</select>
            <button className="btn p" onClick={() => bulkAssign(document.getElementById('bulk-ex').value)}>Assign selected</button>
          </>
        )}
      </div>
      <div className="split">
        <div className="card lside">
          <div id="ll">
            {rows.length === 0 && <p className="sub" style={{ padding: 14 }}>No leads match. Clear the search or stage filter.</p>}
            {rows.map((l) => (
              <div key={l.id} className="lr">
                {canAssign && <input type="checkbox" checked={!!checked[l.id]} onChange={(e) => setChecked({ ...checked, [l.id]: e.target.checked })} aria-label={`Select ${l.name}`} />}
                <button className={`li ${sel?.id === l.id ? 'on' : ''}`} onClick={() => setSelId(l.id)}>
                  <b>{l.name}</b><small>{l.source} · {l.owner === '—' ? 'Unassigned' : l.owner}</small><StageTag stage={l.stage} />
                </button>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          {!sel ? <p className="sub">Select a lead to see details.</p> : <LeadPanel lead={sel} rk={rk} me={me} state={state} dispatch={dispatch} setModal={setModal} canAssign={canAssign} />}
        </div>
      </div>

      {modal?.type === 'add' && <AddLeadModal onClose={() => setModal(null)} me={me} rk={rk} dispatch={dispatch} flash={flash} state={state} />}
      {modal?.type === 'stage' && <StageModal lead={sel} state={state} dispatch={dispatch} me={me} to={modal.to} onClose={() => setModal(null)} flash={flash} />}
      {modal?.type === 'call' && <CallModal lead={sel} dispatch={dispatch} me={me} onClose={() => setModal(null)} flash={flash} />}
      {modal?.type === 'note' && <NoteModal lead={sel} dispatch={dispatch} me={me} onClose={() => setModal(null)} flash={flash} />}
      {modal?.type === 'assign' && <AssignModal lead={sel} state={state} dispatch={dispatch} me={me} onClose={() => setModal(null)} flash={flash} />}
      {modal?.type === 'meet' && <MeetModal lead={sel} state={state} dispatch={dispatch} me={me} rk={rk} onClose={() => setModal(null)} flash={flash} />}
      {modal?.type === 'msg' && <MessageModal lead={sel} state={state} dispatch={dispatch} me={me} onClose={() => setModal(null)} flash={flash} />}
    </Page>
  )
}

function StageStrip({ stage }) {
  const idx = PTH.indexOf(stage)
  return (
    <div className="sgp" title="Stage progress" style={{ margin: '4px 0 16px' }} aria-label={`Stage ${stage}`}>
      {PTH.map((x, j) => <i key={x} className={j <= idx ? 'on' : ''} style={j <= idx ? { background: stageColor(stage) } : undefined} title={x} />)}
    </div>
  )
}

function LeadPanel({ lead, rk, me, state, dispatch, setModal, canAssign }) {
  const hist = [
    ...(state.stageHistory[lead.id] || []).map((h) => ({ t: h.t, x: `Stage: ${h.from} → ${h.to}`, by: h.by, n: (h.d || []).map((d) => d[1]).join('; ') })),
    ...(state.ownerHistory[lead.id] || []).map((h) => ({ t: h.t, x: `Owner: ${h.from} → ${h.to}`, by: h.by, n: h.reason })),
  ].sort((a, b) => b.t - a.t)
  const calls = state.calls.filter((c) => c.leadId === lead.id)
  const notes = state.notes.filter((n) => n.leadId === lead.id)
  const meets = state.meetings.filter((m) => m.leadId === lead.id && m.status !== 'Cancelled')
  return (
    <div>
      <h2 style={{ margin: 0 }}>{lead.name}</h2>
      <p className="sub"><StageTag stage={lead.stage} /> · {lead.source} · Owner: {lead.owner === '—' ? 'Unassigned' : lead.owner} · Uploaded {fD(lead.createdAt)}</p>
      <StageStrip stage={lead.stage} />
      <div className="lacts">
        <button className="ab" onClick={() => setModal({ type: 'stage' })}><Workflow size={15}/>Update stage</button>
        <button className="ab" onClick={() => setModal({ type: 'call' })}><Phone size={15}/>Log call</button>
        <button className="ab" onClick={() => setModal({ type: 'note' })}><NotebookPen size={15}/>Add note</button>
        <button className="ab" onClick={() => setModal({ type: 'meet' })}><CalendarPlus size={15}/>Schedule meeting</button>
        <button className="ab" onClick={() => setModal({ type: 'msg' })}><Send size={15}/>Message</button>
        <button className="ab" onClick={() => dispatch({ type: 'TOGGLE_MUTE', leadId: lead.id })}>{state.mute[lead.id] ? 'Resume greetings' : 'Pause greetings'}</button>
        {canAssign && <button className="ab p" onClick={() => setModal({ type: 'assign' })}><UserRoundPlus size={15}/>{lead.owner === '—' ? 'Assign' : 'Reassign'}</button>}
        {isExec(rk) && <button className="ab" onClick={() => setModal({ type: 'stage', to: 'Converted / Won' })}>Create order</button>}
      </div>
      <div className="grid two">
        <div className="card" style={{ boxShadow: 'none' }}>
          <h2>Contact</h2>
          <p><small>Mobile</small><br /><b>{lead.mobile || '—'}</b></p>
          <p><small>Email</small><br /><b>{lead.email || '—'}</b></p>
          <p><small>Location</small><br /><b>{lead.location || '—'}</b></p>
          <p><small>Course interest</small><br /><b>{lead.course}</b></p>
        </div>
        <div className="card" style={{ boxShadow: 'none' }}>
          <h2>Recent calls & notes</h2>
          {calls.slice(0, 3).map((c) => <p key={c.id}><b>{c.out}</b> · {c.by} · {nrel(c.t)}<br /><small>{c.note}</small></p>)}
          {notes.slice(0, 3).map((n) => <p key={n.id}><b>Note</b> · {n.by}<br /><small>{n.text}</small></p>)}
          {calls.length + notes.length === 0 && <p className="sub">No calls or notes yet.</p>}
          {meets.length > 0 && <p><small>Next meeting</small><br /><b>{meets[0].title}</b> · {nabs(meets[0].start)}</p>}
        </div>
      </div>
      <h2 style={{ marginTop: 16 }}>History</h2>
      {hist.length === 0 && <p className="sub">No changes recorded yet.</p>}
      {hist.map((h, i) => (
        <div key={i} className="todo"><i /><div><b>{h.x}</b><small>{nabs(h.t)} · {h.by}{h.n ? ' · ' + h.n : ''}</small></div></div>
      ))}
    </div>
  )
}

function AddLeadModal({ onClose, me, rk, dispatch, flash, state }) {
  const [f, setF] = useState({ name: '', mobile: '', email: '', source: 'Manual Entry', course: CRS[0], owner: '—' })
  const [err, setErr] = useState('')
  const save = () => {
    if (!f.name.trim()) return setErr('Enter the lead name.')
    if (!/^[6-9]\d{9}$/.test(f.mobile.replace(/\D/g, '').slice(-10)) || f.mobile.replace(/\D/g, '').length < 10) return setErr('Enter a valid 10-digit mobile number.')
    if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email)) return setErr('Enter a valid email address.')
    dispatch({ type: 'ADD_LEAD', ...f, mobile: f.mobile.replace(/\D/g, '').slice(-10), by: me })
    flash('Lead added'); onClose()
  }
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  return (
    <Modal title="Add lead" onClose={onClose}>
      <label className="fl">Lead name<input value={f.name} onChange={set('name')} /></label>
      <label className="fl">Mobile<input value={f.mobile} onChange={set('mobile')} inputMode="numeric" /></label>
      <label className="fl">Email<input value={f.email} onChange={set('email')} /></label>
      <label className="fl">Source<select value={f.source} onChange={set('source')}>{SOURCES.map((s) => <option key={s}>{s}</option>)}</select></label>
      <label className="fl">Course<select value={f.course} onChange={set('course')}>{CRS.map((s) => <option key={s}>{s}</option>)}</select></label>
      {isOwnerOrMgr(rk) && <label className="fl">Assign to<select value={f.owner} onChange={set('owner')}><option>—</option>{executives(state).map((e) => <option key={e}>{e}</option>)}</select></label>}
      {err && <p className="sge" role="alert">{err}</p>}
      <div className="acts"><button className="btn p" onClick={save}>Save</button><button className="btn" onClick={onClose}>Cancel</button></div>
    </Modal>
  )
}

function StageModal({ lead, state, dispatch, me, to: initialTo, onClose, flash }) {
  const [to, setTo] = useState(initialTo || SN.find((s) => s !== lead.stage))
  const rules = state.stageRules[to] || {}
  const fields = (SGF[to] || []).map(([k]) => k)
  const exec = executives(state)
  const [v, setV] = useState({})
  const [err, setErr] = useState({})
  const fieldDef = SGFD(exec)
  const today = ymd(Date.now())
  const submit = () => {
    const e = {}
    fields.forEach((k) => { if (rules[k] && !String(v[k] ?? '').trim()) e[k] = `${fieldDef[k][0]} is required.` })
    if (fields.includes('sum') && v.sum && v.sum.length < state.minSummary) e.sum = `Add at least ${state.minSummary} characters (${v.sum.length} so far).`
    if (fields.includes('idate') && v.idate > today) e.idate = 'Interaction date can’t be in the future.'
    if (fields.includes('nfd') && v.nfd && v.nfd < today) e.nfd = 'Next follow-up date can’t be in the past.'
    if (fields.includes('oval') && v.oval && !(+v.oval > 0)) e.oval = 'Order value must be greater than ₹0.'
    if (to === 'Meeting Completed' && !state.meetings.some((m) => m.leadId === lead.id && m.status !== 'Cancelled' && m.status !== 'Completed')) e._ = 'There is no scheduled meeting for this lead. Schedule a meeting first.'
    setErr(e)
    if (Object.keys(e).length) return
    const details = fields.filter((k) => v[k]).map((k) => [fieldDef[k][0], v[k]])
    if (v.exec) dispatch({ type: 'ASSIGN_LEAD', leadId: lead.id, owner: v.exec, by: me, reason: 'Assigned from stage update' })
    if (to === 'Converted / Won' && v.oval) {
      // order is captured in the stage details (demo)
    }
    const order = to === 'Converted / Won' ? {
      course: lead.course, amt: +v.oval, disc: 0,
      payPct: { 'Paid in full': 1, 'Part payment received': 0.4, 'Payment pending': 0 }[v.pay] ?? 0,
      date: v.cdate ? new Date(v.cdate + 'T12:00').getTime() : Date.now(), note: v.odet || '',
    } : undefined
    dispatch({ type: 'UPDATE_STAGE', leadId: lead.id, to, by: me, details, order })
    if (to === 'Contacted' || to === 'Contact Attempted') {
      dispatch({ type: 'ADD_CALL', leadId: lead.id, by: me, out: v.att === 'Busy' ? 'Busy' : 'Connected', note: v.sum || v.notes || 'Logged via stage update' })
    }
    if (to === 'Follow-up Required' || to === 'Interested') {
      if (v.nfd) dispatch({ type: 'ADD_FOLLOWUP', leadId: lead.id, task: v.reason || 'Follow up on interest', ex: lead.owner === '—' ? me : lead.owner, due: new Date(v.nfd + 'T10:00').getTime() })
    }
    if (to === 'Meeting Completed') {
      const m = state.meetings.find((x) => x.leadId === lead.id && x.status !== 'Cancelled' && x.status !== 'Completed')
      if (m) dispatch({ type: 'COMPLETE_MEETING', id: m.id, res: v.outc, sum: v.sum, by: me })
    }
    flash(`${lead.name} moved to ${to}`)
    onClose()
  }
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value })
  return (
    <Modal title={`Update stage · ${lead.name}`} onClose={onClose} width={540}>
      <p className="sub"><StageTag stage={lead.stage} /> now. Choose the next stage and fill in the required details.</p>
      <label className="fl">Move to<select value={to} onChange={(e) => { setTo(e.target.value); setV({}); setErr({}) }}>
        {SN.map((s) => <option key={s} disabled={s === lead.stage}>{s}</option>)}
      </select></label>
      {err._ && <p className="sge" role="alert">{err._}</p>}
      {fields.length === 0 && <p className="sub">No additional information is required for this stage.</p>}
      {fields.map((k) => {
        const [label, type, opts] = fieldDef[k]
        const req = rules[k]
        return (
          <label key={k} className={`fl ${err[k] ? 'er' : ''}`}>
            {label} {req ? <span className="late">*</span> : <span className="mu">(optional)</span>}
            {type === 'select' ? <select value={v[k] ?? ''} onChange={set(k)}><option value="">Select…</option>{opts.map((o) => <option key={o}>{o}</option>)}</select>
              : type === 'textarea' ? <textarea rows={3} value={v[k] ?? ''} onChange={set(k)} />
              : <input type={type} value={v[k] ?? ''} onChange={set(k)} />}
            {err[k] && <small className="ferr late">{err[k]}</small>}
          </label>
        )
      })}
      <div className="acts"><button className="btn p" onClick={submit}><Workflow size={15}/>Update stage</button><button className="btn" onClick={onClose}>Cancel</button></div>
    </Modal>
  )
}

function CallModal({ lead, dispatch, me, onClose, flash }) {
  const [out, setOut] = useState('Connected')
  const [secs, setSecs] = useState(300)
  const [note, setNote] = useState('')
  const save = () => {
    if (!note.trim()) return flash('Add call notes before saving')
    dispatch({ type: 'ADD_CALL', leadId: lead.id, by: me, out, secs: +secs || 0, note: note.trim(), ext: '' })
    flash('Call logged'); onClose()
  }
  return (
    <Modal title={`Log call · ${lead.name}`} onClose={onClose}>
      <div className="chips">{CALL_OUTCOMES.map((c) => <button key={c} className={`chip ${out === c ? 'on' : ''}`} onClick={() => setOut(c)}>{c}</button>)}</div>
      <label className="fl">Duration (seconds)<input type="number" min="0" value={secs} onChange={(e) => setSecs(e.target.value)} /></label>
      <label className="fl">Notes<textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What was discussed?" /></label>
      <div className="acts"><button className="btn p" onClick={save}>Save call</button><button className="btn" onClick={onClose}>Cancel</button></div>
    </Modal>
  )
}

function NoteModal({ lead, dispatch, me, onClose, flash }) {
  const [text, setText] = useState('')
  return (
    <Modal title={`Add note · ${lead.name}`} onClose={onClose}>
      <label className="fl">Note<textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} /></label>
      <div className="acts"><button className="btn p" onClick={() => { if (!text.trim()) return flash('Write a note first'); dispatch({ type: 'ADD_NOTE', leadId: lead.id, by: me, text: text.trim() }); flash('Note added'); onClose() }}>Save note</button><button className="btn" onClick={onClose}>Cancel</button></div>
    </Modal>
  )
}

function AssignModal({ lead, state, dispatch, me, onClose, flash }) {
  const [ex, setEx] = useState(executives(state)[0])
  const [reason, setReason] = useState('Workload balancing')
  return (
    <Modal title={lead.owner === '—' ? 'Assign lead' : 'Reassign lead'} onClose={onClose}>
      <p className="sub">{lead.name} · currently {lead.owner === '—' ? 'unassigned' : lead.owner}</p>
      <label className="fl">Sales executive<select value={ex} onChange={(e) => setEx(e.target.value)}>{executives(state).map((e) => <option key={e}>{e}</option>)}</select></label>
      <label className="fl">Reason<select value={reason} onChange={(e) => setReason(e.target.value)}>{['Workload balancing', 'Executive unavailable', 'Better skill match', 'No response from executive'].map((r) => <option key={r}>{r}</option>)}</select></label>
      <div className="acts"><button className="btn p" onClick={() => { dispatch({ type: 'ASSIGN_LEAD', leadId: lead.id, owner: ex, by: me, reason }); flash(`Assigned to ${ex}`); onClose() }}>Assign</button><button className="btn" onClick={onClose}>Cancel</button></div>
    </Modal>
  )
}

function MeetModal({ lead, state, dispatch, me, rk, onClose, flash }) {
  const [v, setV] = useState({ title: `${CRS[0].split(' ')[0]} counselling with ${lead.name.split(' ')[0]}`, purpose: XU[0], platform: 'meet', date: ymd(Date.now() + DY), time: '11:00', dur: 30, notes: '' })
  const [err, setErr] = useState('')
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value })
  const save = () => {
    const start = new Date(v.date + 'T' + v.time).getTime()
    const exec = lead.owner !== '—' ? lead.owner : me
    if (!v.title.trim()) return setErr('Add a meeting title.')
    if (!(start > Date.now())) return setErr('Choose a time in the future.')
    const clash = state.meetings.find((m) => m.exec === exec && m.status !== 'Cancelled' && m.status !== 'Completed' && start < m.start + m.dur * 6e4 && m.start < start + v.dur * 6e4)
    if (clash) return setErr(`${exec} already has “${clash.title}” at that time.`)
    dispatch({ type: 'SCHEDULE_MEETING', lead: lead.name, leadId: lead.id, exec, by: me, title: v.title, purpose: v.purpose, platform: v.platform, start, dur: +v.dur, notes: v.notes })
    flash('Meeting scheduled · invitation sent'); onClose()
  }
  return (
    <Modal title="Schedule meeting" onClose={onClose} width={560}>
      <label className="fl">Candidate<input value={lead.name} readOnly /></label>
      <label className="fl">Meeting title<input value={v.title} onChange={set('title')} /></label>
      <label className="fl">Purpose<select value={v.purpose} onChange={set('purpose')}>{XU.map((x) => <option key={x}>{x}</option>)}</select></label>
      <label className="fl">Platform<select value={v.platform} onChange={set('platform')}><option value="meet">{XP.meet}</option><option value="teams">{XP.teams}</option></select></label>
      <div className="mx-g">
        <label className="fl">Date<input type="date" min={ymd(Date.now())} value={v.date} onChange={set('date')} /></label>
        <label className="fl">Time<input type="time" value={v.time} onChange={set('time')} /></label>
        <label className="fl">Duration<select value={v.dur} onChange={set('dur')}>{[15, 30, 45, 60].map((x) => <option key={x} value={x}>{x} min</option>)}</select></label>
      </div>
      <label className="fl">Agenda and notes<textarea rows={2} value={v.notes} onChange={set('notes')} /></label>
      {err && <p className="sge" role="alert">{err}</p>}
      <div className="acts"><button className="btn p" onClick={save}><CalendarPlus size={15}/>Schedule meeting</button><button className="btn" onClick={onClose}>Cancel</button></div>
    </Modal>
  )
}

function MessageModal({ lead, state, dispatch, me, onClose, flash }) {
  const [tid, setTid] = useState(state.templates[0]?.id)
  const tpl = state.templates.find((t) => t.id === tid)
  const text = tpl ? renderTemplate(tpl.body, lead, state) : ''
  const sub = tpl?.sub ? renderTemplate(tpl.sub, lead, state) : ''
  const send = () => {
    dispatch({ type: 'SEND_MESSAGE', leadId: lead.id, lead: lead.name, ch: tpl.ch, tpl: tpl.name, by: me, sub, text })
    flash('Message sent'); onClose()
  }
  return (
    <Modal title={`Message · ${lead.name}`} onClose={onClose} width={560}>
      <label className="fl">Template<select value={tid} onChange={(e) => setTid(e.target.value)}>{state.templates.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.ch})</option>)}</select></label>
      <div className="pv">{sub && <><small>Subject</small><div><b>{sub}</b></div></>}<div className="mb">{text}</div></div>
      <div className="acts"><button className="btn p" onClick={send}>Send message</button><button className="btn" onClick={onClose}>Cancel</button></div>
    </Modal>
  )
}
