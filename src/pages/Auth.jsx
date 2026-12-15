import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, Mail, LockKeyhole, BriefcaseBusiness, Check } from 'lucide-react'
import { useCRM } from '../context/CRMContext'
import { HASH_OF_ROLE } from '../data/navigation'

import { Brand, company, ThemeToggle } from '../components/common/Brand'

const ROLES = ['Business Owner', 'Manager', 'Sales Executive']
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

// Sign-up, login and verification work against the in-memory users array. Nothing is sent to a server.
export default function Auth() {
  const { page } = useParams()
  const { state, dispatch } = useCRM()
  const navigate = useNavigate()
  const location = useLocation()
  if (state.session && page !== 'verify')
    return <Navigate to={`/${HASH_OF_ROLE[state.session.role]}/dashboard`} replace />

  const frame = (title, sub, body, footer) => (
    <div className="auw">
      <div className="art">
        <div className="intro">
          <div className="company-label">{company}</div>
          <h2>
            Every lead,
            <br />
            one pipeline.
          </h2>
          <p>Bring your leads, follow-ups and sales reports together in one workspace.</p>
        </div>
        <div className="scenery" aria-hidden="true">
          <img src="/assets/mark.svg" alt="" />
        </div>
        <small className="art-note">Demo workspace. Everything stays in your browser.</small>
      </div>
      <div className="aform">
        <div className="auth-tools">
          <ThemeToggle />
        </div>
        <div>
          <div className="auc">
            <Brand />
            <h1>{title}</h1>
            <p className="sub">{sub}</p>
            {body}
            {footer}
          </div>
        </div>
      </div>
    </div>
  )

  if (page === 'register')
    return <RegisterForm frame={frame} state={state} dispatch={dispatch} navigate={navigate} />
  if (page === 'verify')
    return (
      <VerifyForm
        frame={frame}
        state={state}
        dispatch={dispatch}
        navigate={navigate}
        email={location.state?.email}
      />
    )
  if (page === 'forgot') return <ForgotForm frame={frame} state={state} />
  return <LoginForm frame={frame} state={state} dispatch={dispatch} navigate={navigate} />
}

function LoginForm({ frame, state, dispatch, navigate }) {
  const [email, setEmail] = useState('')
  const [show, setShow] = useState(false)
  const [pw, setPw] = useState('')
  const [role, setRole] = useState('Business Owner')
  const [err, setErr] = useState('')
  const submit = (e) => {
    e.preventDefault()
    const acc = state.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase())
    if (!acc) return setErr('No account uses this email. Create an organization or check the address.')
    if (acc.password !== pw) return setErr('Incorrect password.')
    if (acc.role !== role) return setErr(`This account is a ${acc.role}. Choose ${acc.role} to sign in.`)
    if (acc.status === 'Inactive')
      return setErr('This account is inactive. Ask your Business Owner to reactivate it.')
    if (acc.status === 'Pending') return navigate('/auth/verify', { state: { email: acc.email } })
    dispatch({ type: 'LOGIN', userId: acc.id })
    navigate(`/${HASH_OF_ROLE[acc.role]}/dashboard`)
  }
  return frame(
    'Welcome back',
    'Sign in to your workspace',
    <form onSubmit={submit}>
      <label className="fl">
        Work email
        <span className="with-icon">
          <Mail />
          <input
            type="email"
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
          />
        </span>
      </label>
      <div className="password-line">
        <label htmlFor="pw">Password</label>
        <Link to="/auth/forgot">Forgot password?</Link>
      </div>
      <div className="fl">
        <span className="with-icon">
          <LockKeyhole />
          <input
            id="pw"
            type={show ? 'text' : 'password'}
            placeholder="Enter your password"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            autoComplete="current-password"
          />
          <button
            type="button"
            aria-label={show ? 'Hide password' : 'Show password'}
            className="ib"
            onClick={() => setShow(!show)}
          >
            {show ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        </span>
      </div>
      <label className="fl">
        Sign in as
        <span className="with-icon">
          <BriefcaseBusiness />
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            {ROLES.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </span>
      </label>
      {err && (
        <p className="sge" role="alert">
          {err}
        </p>
      )}
      <button type="submit" className="btn p lk" style={{ width: '100%' }}>
        Sign in <ArrowRight size={17} />
      </button>
      <p className="sub" style={{ textAlign: 'center', margin: '16px 0 0' }}>
        New business? <Link to="/auth/register">Create organization</Link>
      </p>
      <div className="demo">
        <div>Try a demo account</div>
        <div className="demo-roles">
          {ROLES.map((r, i) => {
            const address = ['admin', 'rahul', 'arun'][i] + '@abceducation.in'
            return (
              <button
                type="button"
                key={r}
                title={address}
                className="btn s"
                onClick={() => {
                  setRole(r)
                  setEmail(address)
                  setPw('password123')
                  setErr('')
                }}
              >
                {email === address && role === r && <Check size={13} />}
                {r}
              </button>
            )
          })}
        </div>
        <small>
          Demo password <b>password123</b>
        </small>
      </div>
    </form>,
    null,
  )
}

function RegisterForm({ frame, state, dispatch, navigate }) {
  const [v, setV] = useState({
    name: '',
    org: '',
    email: '',
    password: '',
    confirm: '',
    role: 'Business Owner',
  })
  const [err, setErr] = useState('')
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value })
  const submit = (e) => {
    e.preventDefault()
    if (!v.name.trim()) return setErr('Enter your name.')
    if (v.role === 'Business Owner' && !v.org.trim()) return setErr('Enter your organization name.')
    if (!EMAIL_RE.test(v.email.trim())) return setErr('Enter a valid work email.')
    if (state.users.some((u) => u.email.toLowerCase() === v.email.trim().toLowerCase()))
      return setErr('An account with this email already exists. Sign in instead.')
    if (v.password.length < 6) return setErr('Password must be at least 6 characters.')
    if (v.password !== v.confirm) return setErr('Passwords do not match.')
    dispatch({
      type: 'REGISTER_USER',
      name: v.name.trim(),
      email: v.email.trim(),
      password: v.password,
      role: v.role,
      org: v.org.trim() || 'Your organization',
    })
    navigate('/auth/verify', { state: { email: v.email.trim() } })
  }
  return frame(
    'Create your account',
    'Your details are stored in this demo’s users list. Set up your workspace in a few minutes.',
    <form onSubmit={submit}>
      <label className="fl">
        I am a
        <select value={v.role} onChange={set('role')}>
          {ROLES.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </label>
      <label className="fl">
        Your name
        <input value={v.name} onChange={set('name')} autoComplete="name" />
      </label>
      {v.role === 'Business Owner' && (
        <label className="fl">
          Organization name
          <input value={v.org} onChange={set('org')} />
        </label>
      )}
      <label className="fl">
        Work email
        <input type="email" value={v.email} onChange={set('email')} autoComplete="email" />
      </label>
      <label className="fl">
        Password
        <input type="password" value={v.password} onChange={set('password')} autoComplete="new-password" />
      </label>
      <label className="fl">
        Confirm password
        <input type="password" value={v.confirm} onChange={set('confirm')} autoComplete="new-password" />
      </label>
      {err && (
        <p className="sge" role="alert">
          {err}
        </p>
      )}
      <button type="submit" className="btn p lk" style={{ width: '100%' }}>
        Continue
      </button>
      <p className="sub" style={{ textAlign: 'center', margin: '16px 0 0' }}>
        Already have an account? <Link to="/auth/login">Sign in</Link>
      </p>
    </form>,
    null,
  )
}

function VerifyForm({ frame, state, dispatch, navigate, email }) {
  const acc = state.users.find((u) => u.email.toLowerCase() === (email || '').toLowerCase())
  const code = '482917'
  const [typed, setTyped] = useState('')
  const [err, setErr] = useState('')
  if (!acc) return <Navigate to="/auth/login" replace />
  const verify = (e) => {
    e.preventDefault()
    if (typed.trim() !== code) return setErr('That code is not right. For this demo, use ' + code + '.')
    dispatch({ type: 'UPDATE_USER', id: acc.id, patch: { status: 'Active' } })
    dispatch({ type: 'LOGIN', userId: acc.id })
    navigate(`/${HASH_OF_ROLE[acc.role]}/dashboard`)
  }
  return frame(
    'Verify your email',
    `Enter the 6-digit code sent to ${acc.email}`,
    <form onSubmit={verify}>
      <label className="fl">
        Verification code
        <input
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          inputMode="numeric"
          placeholder={code}
        />
      </label>
      <p className="sub" style={{ fontSize: 12 }}>
        Demo code: <b>{code}</b>
      </p>
      {err && (
        <p className="sge" role="alert">
          {err}
        </p>
      )}
      <button type="submit" className="btn p lk" style={{ width: '100%' }}>
        Verify &amp; open dashboard
      </button>
    </form>,
    null,
  )
}

function ForgotForm({ frame, state }) {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  return frame(
    'Forgot password?',
    'We’ll email you a reset link.',
    <form
      onSubmit={(e) => {
        e.preventDefault()
        setSent(true)
      }}
    >
      <label className="fl">
        Work email
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      {sent && (
        <p className="sub" role="status">
          {state.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())
            ? 'Reset link sent (demo: nothing is actually emailed).'
            : 'If an account exists for this email, a reset link is sent.'}
        </p>
      )}
      <button type="submit" className="btn p lk" style={{ width: '100%' }}>
        Send reset link
      </button>
      <p className="sub" style={{ textAlign: 'center', margin: '16px 0 0' }}>
        <Link to="/auth/login">Back to sign in</Link>
      </p>
    </form>,
    null,
  )
}
