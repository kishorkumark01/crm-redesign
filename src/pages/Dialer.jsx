import { Phone } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useCRM } from '../context/CRMContext'
import { tfm } from '../utils/format'

// Simulated dialer. Nothing is dialled: it rings, connects with a live timer, then asks for the outcome.
// Each finished call is saved to the lead's call log like any other call.
const OUTCOMES = ['Connected', 'No Answer', 'Busy', 'Call Back Requested', 'Not Connected']
const mask = (m) => (m ? m.slice(0, 2) + 'XXXXX' + m.slice(-3) : '—')

export default function Dialer({ leads, me }) {
  const { dispatch } = useCRM()
  const [leadId, setLeadId] = useState(leads[0]?.id || '')
  const [phase, setPhase] = useState('idle') // idle | ringing | connected | wrap
  const [secs, setSecs] = useState(0)
  const [out, setOut] = useState('Connected')
  const [note, setNote] = useState('')
  const [reveal, setReveal] = useState(false)
  const [msg, setMsg] = useState('')
  const lead = leads.find((l) => l.id === leadId) || leads[0]
  const timer = useRef(null)

  useEffect(() => {
    if (phase === 'ringing') {
      timer.current = setTimeout(() => { setPhase('connected'); setSecs(0) }, 1800)
    }
    if (phase === 'connected') {
      timer.current = setInterval(() => setSecs((s) => s + 1), 1000)
    }
    return () => { clearTimeout(timer.current); clearInterval(timer.current) }
  }, [phase])

  // Leaving the page or changing lead ends any call in progress
  useEffect(() => () => { clearTimeout(timer.current); clearInterval(timer.current) }, [])

  const call = () => {
    if (!lead) return
    setMsg(''); setNote(''); setSecs(0); setOut('Connected'); setPhase('ringing')
  }
  const end = () => {
    clearInterval(timer.current)
    setOut(secs > 0 ? 'Connected' : 'No Answer')
    setPhase('wrap')
  }
  const save = () => {
    if (!lead) return
    if (!note.trim()) return setMsg('Add a short note about the call.')
    dispatch({ type: 'ADD_CALL', leadId: lead.id, by: me, out, secs, note: note.trim(), ext: '' })
    setPhase('idle'); setSecs(0); setNote(''); setMsg('Call saved to ' + lead.name + '’s history.')
  }
  const discard = () => { setPhase('idle'); setSecs(0); setMsg('') }

  if (leads.length === 0) return <div className="card"><h2>Dialer</h2><p className="sub">No leads to call yet.</p></div>
  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 220 }}>
          <h2 style={{ margin: 0 }}>Dialer</h2>
          <select value={lead?.id || ''} onChange={(e) => { setLeadId(e.target.value); if (phase === 'idle') setMsg('') }} disabled={phase !== 'idle' && phase !== 'wrap'} aria-label="Lead to call" style={{ marginTop: 8, width: '100%' }}>
            {leads.map((l) => <option key={l.id} value={l.id}>{l.name} · {l.stage}</option>)}
          </select>
          <p className="sub" style={{ margin: '6px 0 0' }}>
            {lead?.mobile ? (reveal ? lead.mobile : mask(lead.mobile)) : 'No number on file'}
            {lead?.mobile && <button className="btn s" style={{ marginLeft: 8 }} onClick={() => setReveal(!reveal)}>{reveal ? 'Hide' : 'Show number'}</button>}
          </p>
        </div>
        <div style={{ minWidth: 240 }}>
          {phase === 'idle' && <button className="btn g" style={{ width: '100%' }} onClick={call} disabled={!lead?.mobile}><Phone size={15}/> Call {lead?.name?.split(' ')[0]}</button>}
          {phase === 'ringing' && <><p style={{ margin: '0 0 8px', fontWeight: 600 }}>Ringing…</p><button className="btn d" style={{ width: '100%' }} onClick={discard}>Cancel</button></>}
          {phase === 'connected' && <><p style={{ margin: '0 0 8px', fontWeight: 600, color: 'var(--ok)' }}>Connected · {tfm(secs)}</p><button className="btn d" style={{ width: '100%' }} onClick={end}>End call</button></>}
          {phase === 'wrap' && <p className="sub" style={{ margin: 0 }}>Call ended after {tfm(secs)}. Record the outcome below.</p>}
        </div>
      </div>
      {phase === 'wrap' && (
        <div style={{ marginTop: 14, borderTop: '1px solid var(--bd)', paddingTop: 14 }}>
          <div className="chips">{OUTCOMES.map((o) => <button key={o} className={`chip ${out === o ? 'on' : ''}`} onClick={() => setOut(o)}>{o}</button>)}</div>
          <label className="fl">Call notes<textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What was discussed, and what happens next?" /></label>
          <div className="acts"><button className="btn p" onClick={save}>Save call</button><button className="btn" onClick={discard}>Discard</button></div>
        </div>
      )}
      {msg && <p className={msg.startsWith('Call saved') ? 'sub' : 'sge'} role="status" style={{ marginTop: 10 }}>{msg}</p>}
    </div>
  )
}
