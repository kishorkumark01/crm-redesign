import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useCRM } from '../context/CRMContext'
import { PTH, stageColor } from '../data/constants'
import { DY, inr } from '../utils/format'
import { useActing, scopedLeads } from './shared'
import { Page } from './Page'

// Kanban board of the lead pipeline. Dropping a card on a stage opens that stage's form in Leads,
// so the same required-field rules apply as elsewhere.
export default function Pipeline() {
  const { state } = useCRM()
  const { role: rk } = useParams()
  const me = useActing()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [over, setOver] = useState(null)
  const leads = scopedLeads(state, rk, me).filter((l) => !q || l.name.toLowerCase().includes(q.toLowerCase()))
  const now = Date.now()
  const drop = (stage, e) => {
    e.preventDefault()
    setOver(null)
    const leadId = e.dataTransfer.getData('text/plain')
    const lead = state.leads.find((l) => l.id === leadId)
    if (!lead || lead.stage === stage) return
    navigate(`/${rk}/leads`, { state: { leadId, to: stage } })
  }
  return (
    <Page title="Pipeline" sub="Drag a lead to a stage to update it. The stage form opens so you can add the details it needs.">
      <div className="card mx-bar">
        <input placeholder="Search name" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search pipeline" />
        <span className="sub">{leads.length} leads</span>
      </div>
      <div className="board" tabIndex={0} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, overflowX: 'auto', paddingBottom: 8 }}>
        {PTH.map((stage) => {
          const col = leads.filter((l) => l.stage === stage)
          const value = col.reduce((s, l) => s + (state.orders.find((o) => o.leadId === l.id && o.st !== 'Cancelled')?.amt || 0), 0)
          return (
            <div key={stage} onDragOver={(e) => { e.preventDefault(); setOver(stage) }} onDragLeave={() => setOver(null)} onDrop={(e) => drop(stage, e)}
              style={{ minWidth: 220, flex: '0 0 220px', background: over === stage ? 'var(--soft)' : 'var(--panel)', border: '1px solid var(--bd)', borderRadius: 16, padding: 10, borderTop: `4px solid ${stageColor(stage)}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
                <b style={{ fontSize: 13 }}>{stage}</b><span className="sub">{col.length}</span>
              </div>
              {value > 0 && <small className="sub">Orders {inr(value)}</small>}
              {col.length === 0 && (
                <p className="sub" style={{ fontSize: 12, margin: 0, padding: '12px 0', textAlign: 'center', border: '1px dashed var(--edge)', borderRadius: 10 }}>
                  Drop a lead here
                </p>
              )}
              {col.map((l) => (
                <div key={l.id} role="button" tabIndex={0} onKeyDown={e=>{if(e.key==='Enter') e.currentTarget.click()}} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', l.id)}
                  onClick={() => navigate(`/${rk}/leads`, { state: { leadId: l.id } })}
                  style={{ background: 'var(--card)', border: '1px solid var(--bd)', borderRadius: 12, padding: '10px 12px', marginTop: 8, cursor: 'grab', boxShadow: '0 1px 2px rgba(0,0,0,.04)' }}>
                  <b style={{ display: 'block', fontSize: 13 }}>{l.name}</b>
                  <small className="sub">{l.source} · {l.owner === '—' ? 'Unassigned' : l.owner}</small>
                  <small className="sub" style={{ display: 'block' }}>{Math.max(0, Math.floor((now - l.createdAt) / DY))} days old</small>
                </div>
              ))}
            </div>
          )
        })}
      </div>
    </Page>
  )
}
