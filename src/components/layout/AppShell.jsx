import { useEffect, useRef, useState } from 'react'
import { NavLink, useNavigate, useParams } from 'react-router-dom'
import { Menu, X, Sun, Moon, LogOut, ChevronsLeft, ChevronsRight, Bell } from 'lucide-react'
import { NAV_ICON } from '../../data/icons'
import { useCRM } from '../../context/CRMContext'
import { NAV, ROLE_OF_HASH } from '../../data/navigation'
import { initials } from '../../utils/format'
import { ToastBar } from '../common/ui'

const Ic = ({ n, size = 18 }) => { const C = NAV_ICON[n] || NAV_ICON.dashboard; return <C size={size} strokeWidth={1.8} aria-hidden="true" /> }

export default function AppShell({ children, toast }) {
  const { role: rk, view } = useParams()
  const role = ROLE_OF_HASH[rk] || 'Business Owner'
  const nav = NAV[role]
  const { state, dispatch } = useCRM()
  const navigate = useNavigate()
  const signOut = () => { dispatch({ type: 'LOGOUT' }); navigate('/auth/login', { replace: true }) }
  const [menu, setMenu] = useState(false)
  const [bell, setBell] = useState(false)
  const [collapsed, setCollapsed] = useState(() => { try { return localStorage.getItem('lf.sbCollapsed') === '1' } catch { return false } })
  const actingName = state.session?.name || ''
  const unread = state.notifications.filter((n) => !n.read && (n.u === actingName || role === 'Business Owner')).length

  const toggleCollapsed = () => setCollapsed((c) => { const n = !c; try { localStorage.setItem('lf.sbCollapsed', n ? '1' : '0') } catch {} return n })

  // Pop-up for a new notification that is visible to this user
  const visible = state.notifications.filter((n) => role === 'Business Owner' || n.u === actingName)
  const topId = visible[0]?.id
  const seen = useRef(null)
  const [pop, setPop] = useState(null)
  useEffect(() => {
    if (seen.current === null) { seen.current = topId ?? 0; return }
    const fresh = visible.find((n) => n.id > seen.current && !n.read)
    seen.current = topId ?? seen.current
    if (fresh && state.ns?.on && state.ns?.toast) setPop(fresh)
  }, [topId])
  useEffect(() => {
    if (!pop) return
    const t = setTimeout(() => setPop(null), 4500)
    return () => clearTimeout(t)
  }, [pop])

  useEffect(() => setMenu(false), [view, rk])
  useEffect(() => { document.body.classList.toggle('nav-open', menu) }, [menu])
  useEffect(() => { document.body.classList.toggle('sb-collapsed', collapsed) }, [collapsed])

  return (
    <>
      <aside id="sb" className={collapsed ? 'cl' : ''}>
        <div className="logo">
          <span className="mk" role="img" aria-label="Let'z Fly Technologies" />
          <b className="logo-text">Let&#39;z Fly</b>
          <button className="ib sb-pin" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={toggleCollapsed}>
            {collapsed ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}
          </button>
        </div>
        <nav className="sb-nav">
          {nav.map(([id, label, icon]) => (
            <NavLink key={id} to={`/${rk}/${id}`} className={({ isActive }) => (isActive || (view === id) ? 'on' : '')} title={collapsed ? label : undefined}>
              <Ic n={icon} /><span className="nav-label">{label}</span>
              {id === 'alerts' && unread > 0 && <b className="dot nb">{unread}</b>}
            </NavLink>
          ))}
        </nav>
        <div className="me"><span className="av">{initials(actingName)}</span><div className="me-text"><b>{actingName}</b><small>{role}</small></div></div>
      </aside>
      <div id="nvov" onClick={() => setMenu(false)} />
      <main>
        <header>
          <button className="ib hbg" aria-label="Open menu" onClick={() => setMenu((m) => !m)}><Menu size={19} /></button>
          <span className="rolebadge"><b>{actingName}</b><small>{role}</small></span>
          <span className="spc" />
          <button className="ib" aria-label="Toggle theme" onClick={() => {
            const r = document.documentElement
            const dark = r.dataset.theme ? r.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches
            r.dataset.theme = dark ? 'light' : 'dark'
          }}><Sun size={18} className="icon-sun" /><Moon size={18} className="icon-moon" /></button>
          <button className="ib" aria-label="Notifications" onClick={() => setBell((b) => !b)} style={{ position: 'relative' }}>
            <Bell size={18} />{unread > 0 && <b className="dot">{unread}</b>}
          </button>
          <button className="btn s" onClick={signOut}><LogOut size={14} style={{ marginRight: 6, verticalAlign: -2 }} />Sign out</button>
          <span className="av" id="av">{initials(actingName)}</span>
        </header>
        <div id="app">{children}</div>
        {bell && <BellPanel onClose={() => setBell(false)} role={role} actingName={actingName} state={state} dispatch={dispatch} navigate={navigate} rk={rk} />}
        <ToastBar msg={toast} />
        {pop && (
          <div className="popup" role="status" onClick={() => setPop(null)}>
            <b className="popup-title">{pop.title}</b>
            <small className="sub">{pop.body}</small>
          </div>
        )}
      </main>
    </>
  )
}

function BellPanel({ onClose, role, actingName, state, dispatch, navigate, rk }) {
  const items = state.notifications.filter((n) => role === 'Business Owner' || n.u === actingName).slice(0, 6)
  return (
    <div className="np" style={{ position: 'fixed', top: 62, right: 16, zIndex: 40 }}>
      <div className="nph"><b>Notifications</b><span className="spc" /><button className="btn s" onClick={() => dispatch({ type: 'MARK_ALL_READ' })}>Mark all read</button><button className="ib s-close" aria-label="Close" onClick={onClose}><X size={16} /></button></div>
      <div className="npl">
        {items.length === 0 && <p className="sub" style={{ padding: 16 }}>No notifications.</p>}
        {items.map((n) => (
          <div key={n.id} className={`nt ${n.read ? '' : 'un'}`} onClick={() => { dispatch({ type: 'MARK_READ', id: n.id }); onClose(); navigate(`/${rk}/${n.mid ? 'meetings' : 'leads'}`) }}>
            <div className="nb2"><b>{n.title}</b><div className="nbd">{n.body}</div><small>{n.cat}</small></div>
          </div>
        ))}
      </div>
      <div className="npf"><a href={`#/${rk}/alerts`} onClick={onClose}>View all</a></div>
    </div>
  )
}
