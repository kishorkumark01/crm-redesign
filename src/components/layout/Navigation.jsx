import { useState, useEffect, useRef } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  ChevronDown,
  Search,
  ArrowUpRight,
  X,
  Users,
  ChartPie,
  BriefcaseBusiness,
  Settings2,
  CalendarRange,
  Inbox,
} from 'lucide-react'
import { NAV_ICON } from '../../data/icons'
import { scopedLeads } from '../../pages/shared'

const groups = [
  ['Lead tools', Inbox, ['bucket', 'import']],
  ['Activities', CalendarRange, ['calls', 'messages', 'tasks']],
  ['Sales', BriefcaseBusiness, ['sales', 'orders', 'sreports', 'cycle', 'incentives']],
  ['Analytics', ChartPie, ['monitor', 'reports', 'performance']],
  ['Preferences', Settings2, ['alerts', 'notiset', 'settings']],
]

export function Navigation({ nav, rk, view, unread, expand, close }) {
  const current = groups.find(([, , ids]) => ids.includes(view))?.[0]
  const [open, setOpen] = useState(current)
  useEffect(() => setOpen(current), [current, view])
  function item([id, label]) {
    const Icon = NAV_ICON[id]
    return (
      <NavLink key={id} to={`/${rk}/${id}`} title={label} aria-label={label} onClick={close}>
        <Icon size={18} />
        <span>{label}</span>
        {id === 'alerts' && unread > 0 && <b className="count">{unread}</b>}
      </NavLink>
    )
  }
  return (
    <nav className="sb-nav" aria-label="Workspace">
      <small>Workspace</small>
      {nav.filter(([id]) => !groups.some(([, , ids]) => ids.includes(id))).map(item)}
      <small>Modules</small>
      {groups.map(([label, Icon, ids]) => {
        const items = nav.filter(([id]) => ids.includes(id))
        if (!items.length) return null
        return (
          <div key={label}>
            <button
              aria-label={label}
              title={label}
              aria-expanded={open === label}
              className={current === label ? 'selected' : ''}
              onClick={() => {
                const expanding = expand()
                setOpen(open === label && !expanding ? null : label)
              }}
            >
              <Icon size={18} />
              <span>{label}</span>
              <ChevronDown size={15} />
            </button>
            {open === label && <div className="nested">{items.map(item)}</div>}
          </div>
        )
      })}
    </nav>
  )
}

export function WorkspaceSearch({ nav, rk, state, me }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const navigate = useNavigate()
  const close = () => {
    setOpen(false)
    setQ('')
  }
  useEffect(() => {
    function shortcut(e) {
      if (ref.current?.closest('[inert]') || document.querySelector('[aria-modal=true]')) return
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen(true)
        ref.current.focus()
      }
      if (e.key === 'Escape') close()
    }
    document.addEventListener('keydown', shortcut)
    return () => document.removeEventListener('keydown', shortcut)
  }, [])
  const match = (name) => name.toLowerCase().includes(q.trim().toLowerCase())
  const results = open
    ? [
        ...nav.filter(([, name]) => match(name)).map(([id, name]) => ({ id, name, Icon: NAV_ICON[id] })),
        ...scopedLeads(state, rk, me)
          .filter((l) => match(l.name))
          .map((l) => ({ id: 'leads', name: l.name, leadId: l.id, Icon: Users })),
      ]
    : []
  function go({ id, leadId }) {
    navigate(`/${rk}/${id}`, { state: leadId ? { leadId } : null })
    close()
    ref.current.blur()
  }
  return (
    <div
      className={`finder ${open ? 'searching' : ''}`}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) close()
      }}
    >
      <Search size={17} />
      <input
        ref={ref}
        aria-label="Search workspace"
        placeholder="Search leads and pages"
        value={q}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQ(e.target.value)
          setOpen(true)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && results.length) go(results[0])
        }}
      />
      {open ? (
        <button className="ib" aria-label="Close search" onClick={close}>
          <X size={16} />
        </button>
      ) : (
        <kbd>Ctrl K</kbd>
      )}
      {open && (
        <div className="results">
          {!results.length && <p className="sub">No matching leads or pages</p>}
          {results.map((r) => (
            <button key={r.leadId || r.id} onClick={() => go(r)}>
              <r.Icon size={16} />
              {r.name}
              <small>{r.leadId || 'Page'}</small>
              <ArrowUpRight size={14} />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
