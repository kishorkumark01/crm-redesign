import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useCRM } from '../context/CRMContext'
import { SN, SOURCES } from '../data/constants'
import { BULK_BLOCKED } from '../store/reducer'
import { KpiRow, Modal, StageTag, Table } from '../components/common/ui'
import { fD, fT, ymd } from '../utils/format'
import { executives, useActing } from './shared'
import { Page } from './Page'

// Lead bucket: every lead with filters. Managers can select leads and move them to another stage in bulk.
export default function Bucket({ flash }) {
  const { state, dispatch } = useCRM()
  const { role: rk } = useParams()
  const me = useActing()
  const mgr = rk === 'mg'
  const today = ymd(Date.now())
  const [f, setF] = useState({ when: 'all', source: 'all', stage: 'all', owner: 'all', kpi: 'all' })
  const [sel, setSel] = useState(new Set())
  const [hist, setHist] = useState(null)
  const [transfer, setTransfer] = useState(null)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const isToday = (l) => ymd(l.createdAt) === today
  const rows = useMemo(() => state.leads.filter((l) =>
    (f.when === 'all' || (f.when === 'today') === isToday(l)) &&
    (f.source === 'all' || l.source === f.source) &&
    (f.stage === 'all' || l.stage === f.stage) &&
    (f.owner === 'all' || (f.owner === '—' ? l.owner === '—' : l.owner === f.owner)) &&
    ({ all: 1, today: isToday(l), new: isToday(l) && l.stage === 'New Lead', asg: isToday(l) && l.stage === 'Assigned', con: isToday(l) && l.stage === 'Contacted', un: isToday(l) && l.owner === '—' }[f.kpi])
  ), [state.leads, f, today])
  const today_ = state.leads.filter(isToday)
  const won = state.leads.filter((l) => l.stage === 'Converted / Won').length
  const lost = state.leads.filter((l) => STG_LOST.includes(l.stage)).length
  const allSel = rows.length > 0 && rows.every((l) => sel.has(l.id))
  const toggle = (id) => { const n = new Set(sel); n.has(id) ? n.delete(id) : n.add(id); setSel(n) }
  const kpi = (k, label, value) => (
    <button key={k} className="card kpi" onClick={() => setF({ ...f, kpi: f.kpi === k ? 'all' : k })} style={{ textAlign: 'left', cursor: 'pointer', borderColor: f.kpi === k ? 'var(--pri)' : undefined }}>
      <small>{label}</small><b>{value}</b>
    </button>
  )
  const selected = state.leads.filter((l) => sel.has(l.id))
  const fromStages = [...new Set(selected.map((l) => l.stage))]
  return (
    <Page title="Lead bucket" sub={mgr ? 'Today’s uploads and your team’s leads. Select leads to move them between stages.' : 'Today’s uploads and every lead across the business. Read-only for owners.'}>
      <div className="grid k" style={{ marginBottom: 16 }}>
        {kpi('today', 'Uploaded today', today_.length)}
        {kpi('new', 'Still New Lead', today_.filter((l) => l.stage === 'New Lead').length)}
        {kpi('asg', 'Assigned', today_.filter((l) => l.stage === 'Assigned').length)}
        {kpi('con', 'Contacted', today_.filter((l) => l.stage === 'Contacted').length)}
        {kpi('un', 'Unassigned', today_.filter((l) => l.owner === '—').length)}
      </div>
      <KpiRow items={[{ label: 'Total leads', value: state.leads.length }, { label: 'Orders', value: won, tone: 'g' }, { label: 'Lost', value: lost }, { label: 'Order rate', value: (state.leads.length ? (won / state.leads.length * 100).toFixed(1) : 0) + '%' }]} />
      <div className="card mx-bar" style={{ marginTop: 16 }}>
        <select value={f.when} onChange={set('when')} aria-label="Uploaded"><option value="all">Uploaded: any date</option><option value="today">Today</option><option value="old">Earlier</option></select>
        <select value={f.source} onChange={set('source')} aria-label="Source"><option value="all">Source: all</option>{[...new Set(state.leads.map((l) => l.source))].map((s) => <option key={s}>{s}</option>)}</select>
        <select value={f.stage} onChange={set('stage')} aria-label="Stage"><option value="all">Stage: all</option>{SN.map((s) => <option key={s}>{s}</option>)}</select>
        <select value={f.owner} onChange={set('owner')} aria-label="Executive"><option value="all">Executive: all</option><option value="—">Unassigned</option>{executives(state).map((e) => <option key={e}>{e}</option>)}</select>
        <button className="btn" onClick={() => { setF({ when: 'all', source: 'all', stage: 'all', owner: 'all', kpi: 'all' }) }}>Clear filters</button>
      </div>
      {mgr && sel.size > 0 && (
        <div className="card mx-bar">
          <b>{sel.size} selected</b>
          <span className="sub">{fromStages.length > 1 ? 'Selected leads are in different stages. Only leads in the chosen stage will move.' : fromStages[0] ? `In ${fromStages[0]}` : ''}</span>
          <button className="btn p" onClick={() => setTransfer({ from: fromStages[0] || SN[0], to: SN.find((s) => !BULK_BLOCKED.includes(s) && s !== fromStages[0]), reason: '' })}>Transfer stage</button>
          <button className="btn" onClick={() => setSel(new Set())}>Clear selection</button>
        </div>
      )}
      <Table
        head={[...(mgr ? [<input type="checkbox" checked={allSel} onChange={() => setSel(allSel ? new Set() : new Set(rows.map((l) => l.id)))} aria-label="Select all" />] : []), 'Lead', 'Source', 'Stage', 'Owner', 'Uploaded', 'History']}
        empty="No leads match these filters."
        rows={rows.map((l) => ({ key: l.id, cells: [
          ...(mgr ? [<input type="checkbox" checked={sel.has(l.id)} onChange={() => toggle(l.id)} aria-label={`Select ${l.name}`} />] : []),
          <b>{l.name}</b>, l.source, <StageTag stage={l.stage} />, l.owner === '—' ? 'Unassigned' : l.owner,
          <>{fD(l.createdAt)} {isToday(l) && <span className="tag">Today</span>}</>,
          <button className="btn s" onClick={() => setHist(l.id)}>View</button>,
        ] }))} />

      {hist && <HistoryModal lead={state.leads.find((l) => l.id === hist)} state={state} onClose={() => setHist(null)} />}
      {transfer && <TransferModal t={transfer} setT={setTransfer} selected={selected} onClose={() => setTransfer(null)} onApply={(from, to, reason) => {
        dispatch({ type: 'BULK_TRANSFER', ids: [...sel], from, to, reason, by: me })
        const moved = selected.filter((l) => l.stage === from).length
        setTransfer(null); setSel(new Set())
        flash && flash(`${moved} lead(s) moved to ${to}`)
      }} />}
    </Page>
  )
}
const STG_LOST = ['Lost', 'Not Interested', 'Invalid Lead']

function TransferModal({ t, setT, selected, onClose, onApply }) {
  const [err, setErr] = useState('')
  const inFrom = selected.filter((l) => l.stage === t.from).length
  const dests = SN.filter((s) => !BULK_BLOCKED.includes(s) && s !== t.from)
  const go = () => {
    if (t.to === t.from) return setErr('Choose a different destination stage.')
    if (!t.reason.trim()) return setErr('Enter a reason for this transfer.')
    if (inFrom === 0) return setErr(`None of the selected leads are in “${t.from}”.`)
    onApply(t.from, t.to, t.reason)
  }
  return (
    <Modal title="Transfer stage" onClose={onClose} width={520}>
      <label className="fl">From stage<select value={t.from} onChange={(e) => setT({ ...t, from: e.target.value, to: dests.find((s) => s !== e.target.value) || t.to })}>{SN.map((s) => <option key={s}>{s}</option>)}</select></label>
      <label className="fl">To stage<select value={t.to} onChange={(e) => setT({ ...t, to: e.target.value })}>{dests.map((s) => <option key={s}>{s}</option>)}</select></label>
      <label className="fl">Reason<input value={t.reason} onChange={(e) => setT({ ...t, reason: e.target.value })} placeholder="Why these leads are moving" /></label>
      <p className="sub" style={{ fontSize: 13 }}>{inFrom} of {selected.length} selected lead(s) are in “{t.from}” and will move. Owners do not change. Stages that need an owner, order or meeting are not offered here; use the lead’s own form for those.</p>
      {err && <p className="sge" role="alert">{err}</p>}
      <div className="acts"><button className="btn p" onClick={go}>Transfer {inFrom} lead(s)</button><button className="btn" onClick={onClose}>Cancel</button></div>
    </Modal>
  )
}

function HistoryModal({ lead, state, onClose }) {
  if (!lead) return null
  const stages = state.stageHistory[lead.id] || []
  const owners = state.ownerHistory[lead.id] || []
  return (
    <Modal title={`${lead.name} · history`} onClose={onClose} width={680}>
      <h2>Stage changes</h2>
      {stages.length === 0 ? <p className="sub">No stage changes yet.</p> : stages.map((h, i) => (
        <div key={i} className="todo"><i /><div><b>{h.from} → {h.to}</b><small>{fD(h.t)} {fT(h.t)} · {h.by}{h.d?.length ? ' · ' + h.d.map((x) => x[1]).join('; ') : ''}</small></div></div>
      ))}
      <h2 style={{ marginTop: 14 }}>Ownership</h2>
      {owners.length === 0 ? <p className="sub">No owner changes yet.</p> : owners.map((h, i) => (
        <div key={i} className="todo"><i /><div><b>{h.from === '—' ? 'Unassigned' : h.from} → {h.to === '—' ? 'Unassigned' : h.to}</b><small>{fD(h.t)} {fT(h.t)} · {h.by} · {h.reason}</small></div></div>
      ))}
    </Modal>
  )
}
