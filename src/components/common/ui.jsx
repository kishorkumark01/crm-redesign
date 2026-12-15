import { useEffect, useState } from 'react'
import { Inbox } from 'lucide-react'
import { STG, SN, stageColor } from '../../data/constants'
import { kpiIcon } from '../../data/icons'
import { AC, initials } from '../../utils/format'

export function Modal({ title, onClose, children, width = 480 }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div className="ov" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="md" style={{ maxWidth: width }} role="dialog" aria-modal="true">
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  )
}

export function Tag({ children, color }) {
  return <span className="tag" style={{ '--c': color || 'var(--tx2)' }}>{children}</span>
}

export function StageTag({ stage }) {
  return <Tag color={stageColor(stage)}>{stage}</Tag>
}

export function Kpi({ label, value, tone = '', icon, index = 0 }) {
  const Icon = icon || kpiIcon(label)
  return (
    <div className={`card kpi ${tone}`} style={{ '--i': index }}>
      <span className="ki"><Icon size={18} strokeWidth={1.8} aria-hidden="true" /></span>
      <small>{label}</small>
      <b>{value}</b>
    </div>
  )
}

export function KpiRow({ items }) {
  return <div className="grid k">{items.map((i, idx) => <Kpi key={i.label} {...i} index={idx} />)}</div>
}

export function Table({ head, rows, empty = 'Nothing to show yet.' }) {
  return (
    <div className="card tbl">
      <div className="scroll">
        <table>
          <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={head.length}>
                <div className="empty-state">
                  <Inbox size={26} strokeWidth={1.5} aria-hidden="true" />
                  <p className="sub">{empty}</p>
                </div>
              </td></tr>
            ) : rows.map((r, i) => (
              <tr key={r.key ?? i}>{r.cells.map((c, j) => <td key={j}>{c}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function Avatar({ name }) {
  const bg = AC[(name.charCodeAt(0) + name.length) % 6]
  return <span className="ai" style={{ background: bg }}>{initials(name)}</span>
}

export function Toast() {
  return null
}

export function useToast() {
  const [msg, setMsg] = useState('')
  useEffect(() => {
    if (!msg) return
    const t = setTimeout(() => setMsg(''), 2200)
    return () => clearTimeout(t)
  }, [msg])
  return [msg, setMsg]
}

export function ToastBar({ msg }) {
  return msg ? <div className="toast" role="status">{msg}</div> : null
}

export { STG, SN }
