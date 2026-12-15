import { useId, useRef, useEffect, useState } from 'react'
import { Inbox, X } from 'lucide-react'
import { STG, SN, stageColor } from '../../data/constants'
import { kpiIcon } from '../../data/icons'
import { AC, initials } from '../../utils/format'

export function Modal({ title, onClose, children, width = 480 }) {
  const dialog = useRef(null)
  const id = useId()
  useEffect(() => {
    const previous = document.activeElement
    const el = dialog.current
    el.focus()
    function trap(e) {
      if (e.key !== 'Tab') return
      const controls = el.querySelectorAll(
        'button:enabled,input:enabled,select:enabled,textarea:enabled,a[href]',
      )
      const first = controls[0],
        last = controls[controls.length - 1]
      if (e.shiftKey && [el, first].includes(document.activeElement)) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    el.addEventListener('keydown', trap)
    return () => {
      el.removeEventListener('keydown', trap)
      previous?.focus()
    }
  }, [])
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div className="ov" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        className="md"
        style={{ maxWidth: width }}
        ref={dialog}
        tabIndex={-1}
        aria-labelledby={id}
        role="dialog"
        aria-modal="true"
      >
        <div className="dialog-title">
          <h2 id={id}>{title}</h2>
          <button type="button" className="ib" aria-label="Dismiss dialog" onClick={onClose}>
            <X size={19} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Tag({ children, color }) {
  return (
    <span className="tag" style={{ '--c': color || 'var(--tx2)' }}>
      {children}
    </span>
  )
}

export function StageTag({ stage }) {
  return <Tag color={stageColor(stage)}>{stage}</Tag>
}

export function Kpi({ label, value, tone = '', icon, index = 0 }) {
  const [number, detail] = String(value).split(' · ', 2)
  const Icon = icon || kpiIcon(label)
  return (
    <div className={`card kpi ${tone}`} style={{ '--i': index }}>
      <span className="ki">
        <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
      </span>
      <small>{label}</small>
      <b>{detail ? number : value}</b>
      {detail && <span className="detail">{detail}</span>}
    </div>
  )
}

export function KpiRow({ items }) {
  return (
    <div className="grid k">
      {items.map((i, idx) => (
        <Kpi key={i.label} {...i} index={idx} />
      ))}
    </div>
  )
}

export function Table({ head, rows, empty = 'Nothing to show yet.' }) {
  return (
    <div className="card tbl">
      <div className="scroll" tabIndex={0}>
        <table>
          <thead>
            <tr>
              {head.map((h) => (
                <th scope="col" key={h}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={head.length}>
                  <div className="empty-state">
                    <Inbox size={26} strokeWidth={1.5} aria-hidden="true" />
                    <p className="sub">{empty}</p>
                  </div>
                </td>
              </tr>
            ) : (
              rows.map((r, i) => (
                <tr key={r.key ?? i}>
                  {r.cells.map((c, j) => (
                    <td key={j}>{c}</td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function Avatar({ name }) {
  const bg = AC[(name.charCodeAt(0) + name.length) % 6]
  return (
    <span className="ai" style={{ '--avatar': bg }}>
      {initials(name)}
    </span>
  )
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
  return msg ? (
    <div className="toast" role="status">
      {msg}
    </div>
  ) : null
}

export { STG, SN }
