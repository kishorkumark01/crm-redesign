import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Menu, X, LogOut, ChevronsLeft, ChevronsRight, Bell } from 'lucide-react'
import { Brand, company, ThemeToggle } from '../common/Brand'
import { Navigation, WorkspaceSearch } from './Navigation'
import { useCRM } from '../../context/CRMContext'
import { NAV, ROLE_OF_HASH } from '../../data/navigation'
import { initials } from '../../utils/format'
import { ToastBar } from '../common/ui'

export default function AppShell({ children, toast }) {
  const { role: rk, view } = useParams()
  const role = ROLE_OF_HASH[rk] || 'Business Owner'
  const nav = NAV[role]
  const { state, dispatch } = useCRM()
  const navigate = useNavigate()
  const signOut = () => {
    dispatch({ type: 'LOGOUT' })
    navigate('/auth/login', { replace: true })
  }
  const [menu, setMenu] = useState(false)
  const openButton = useRef(null)
  const closeButton = useRef(null)
  useEffect(() => {
    if (!menu) return
    closeButton.current?.focus()
    const desktop = window.matchMedia('(min-width: 961px)')
    const close = () => setMenu(false)
    desktop.addEventListener('change', close)
    return () => {
      desktop.removeEventListener('change', close)
      openButton.current?.focus()
    }
  }, [menu])
  const [bell, setBell] = useState(false)
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('lf.sbCollapsed') === '1'
    } catch {
      return false
    }
  })
  const actingName = state.session?.name || ''
  const unread = state.notifications.filter(
    (n) => !n.read && (n.u === actingName || role === 'Business Owner'),
  ).length

  const toggleCollapsed = () =>
    setCollapsed((c) => {
      const n = !c
      try {
        localStorage.setItem('lf.sbCollapsed', n ? '1' : '0')
      } catch {}
      return n
    })

  // Pop-up for a new notification that is visible to this user
  const visible = state.notifications.filter((n) => role === 'Business Owner' || n.u === actingName)
  const topId = visible[0]?.id
  const seen = useRef(null)
  const [pop, setPop] = useState(null)
  useEffect(() => {
    if (seen.current === null) {
      seen.current = topId ?? 0
      return
    }
    const fresh = visible.find((n) => n.id > seen.current && !n.read)
    seen.current = topId ?? seen.current
    if (fresh && state.ns?.on && state.ns?.toast) setPop(fresh)
  }, [topId])
  useEffect(() => {
    if (!pop) return
    const t = setTimeout(() => setPop(null), 4500)
    return () => clearTimeout(t)
  }, [pop])

  useEffect(() => {
    setMenu(false)
    setBell(false)
    document.documentElement.scrollTop = 0
  }, [view, rk])
  useEffect(() => {
    const escape = (e) => {
      if (e.key === 'Escape') {
        setBell(false)
        setMenu(false)
      }
    }
    document.addEventListener('keydown', escape)
    return () => document.removeEventListener('keydown', escape)
  }, [])

  return (
    <div className={`workspace ${collapsed ? 'compact' : ''} ${menu ? 'nav-open' : ''}`}>
      <aside id="sb">
        <div className="logo">
          <Brand />
          <button
            className="ib sb-pin"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={toggleCollapsed}
          >
            {collapsed ? <ChevronsRight size={17} /> : <ChevronsLeft size={17} />}
          </button>
          <button className="ib hbg" ref={closeButton} aria-label="Close menu" onClick={() => setMenu(false)}>
            <X size={19} />
          </button>
        </div>
        <Navigation
          nav={nav}
          rk={rk}
          view={view}
          unread={unread}
          close={() => setMenu(false)}
          expand={() => {
            if (!collapsed || menu) return false
            toggleCollapsed()
            return true
          }}
        />
        <button className="signout" title="Sign out" aria-label="Sign out" onClick={signOut}>
          <LogOut size={18} />
          <span>Sign out</span>
        </button>
      </aside>
      <div id="nvov" onClick={() => setMenu(false)} />
      <main inert={menu ? '' : undefined}>
        <header>
          <button
            className="ib hbg"
            ref={openButton}
            aria-controls="sb"
            aria-expanded={menu}
            aria-label="Open menu"
            onClick={() => setMenu(true)}
          >
            <Menu size={20} />
          </button>
          <img className="mobile-plane" alt={company} src="/assets/mark.svg" />
          <WorkspaceSearch nav={nav} rk={rk} state={state} me={actingName} />
          <span className="spc" />
          <ThemeToggle />
          <button
            className="ib"
            aria-label="Notifications"
            aria-expanded={bell}
            onClick={() => setBell(!bell)}
          >
            <Bell size={19} />
            {unread > 0 && <b className="dot">{unread}</b>}
          </button>
          <div className="me">
            <span className="av">{initials(actingName)}</span>
            <div>
              <b>{actingName}</b>
              <small>{actingName === role ? state.org.name : role}</small>
            </div>
          </div>
        </header>
        <div id="app">{children}</div>
        {bell && (
          <BellPanel
            onClose={() => setBell(false)}
            role={role}
            actingName={actingName}
            state={state}
            dispatch={dispatch}
            navigate={navigate}
            rk={rk}
          />
        )}
        <ToastBar msg={toast} />
        {pop && (
          <div className="popup" role="status" onClick={() => setPop(null)}>
            <b className="popup-title">{pop.title}</b>
            <small className="sub">{pop.body}</small>
          </div>
        )}
      </main>
    </div>
  )
}

function BellPanel({ onClose, role, actingName, state, dispatch, navigate, rk }) {
  const items = state.notifications.filter((n) => role === 'Business Owner' || n.u === actingName).slice(0, 6)
  return (
    <div className="np">
      <div className="nph">
        <b>Notifications</b>
        <span className="spc" />
        <button className="btn s" onClick={() => dispatch({ type: 'MARK_ALL_READ' })}>
          Mark all read
        </button>
        <button className="ib s-close" aria-label="Close" onClick={onClose}>
          <X size={16} />
        </button>
      </div>
      <div className="npl">
        {items.length === 0 && (
          <p className="sub" style={{ padding: 16 }}>
            No notifications.
          </p>
        )}
        {items.map((n) => (
          <div
            key={n.id}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                e.currentTarget.click()
              }
            }}
            className={`nt ${n.read ? '' : 'un'}`}
            onClick={() => {
              dispatch({ type: 'MARK_READ', id: n.id })
              onClose()
              navigate(`/${rk}/${n.mid ? 'meetings' : 'leads'}`)
            }}
          >
            <div className="nb2">
              <b>{n.title}</b>
              <div className="nbd">{n.body}</div>
              <small>{n.cat}</small>
            </div>
          </div>
        ))}
      </div>
      <div className="npf">
        <a href={`#/${rk}/alerts`} onClick={onClose}>
          View all
        </a>
      </div>
    </div>
  )
}
