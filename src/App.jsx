import { Navigate, Route, Routes, useParams } from 'react-router-dom'
import AppShell from './components/layout/AppShell'
import { useToast } from './components/common/ui'
import { useCRM } from './context/CRMContext'
import { HASH_OF_ROLE, NAV, ROLE_OF_HASH } from './data/navigation'
import Dashboard from './pages/Dashboard'
import Leads from './pages/Leads'
import Pipeline from './pages/Pipeline'
import Monitor from './pages/Monitor'
import Bucket from './pages/Bucket'
import Import from './pages/Import'
import Auth from './pages/Auth'
import { FollowUps, Meetings, Calls, Tasks, Performance } from './pages/Schedule'
import { Team, Messages, Reports, Settings, Alerts, NotificationRules } from './pages/Admin'
import { SalesDashboard, Orders, SalesReports, Incentives, SalesCycle } from './pages/Sales'

// Every workspace page needs a signed-in session, and each role can only open its own pages.
function RoleView() {
  const { role: rk, view } = useParams()
  const { state } = useCRM()
  const [toast, flash] = useToast()
  const session = state.session
  if (!session) return <Navigate to="/auth/login" replace />
  if (ROLE_OF_HASH[rk] !== session.role) return <Navigate to={`/${HASH_OF_ROLE[session.role]}/dashboard`} replace />
  const allowed = NAV[session.role].map((n) => n[0])
  if (!allowed.includes(view)) return <Navigate to={`/${rk}/dashboard`} replace />
  const props = { flash }
  const VIEWS = {
    dashboard: <Dashboard />, leads: <Leads {...props} />, pipeline: <Pipeline />, monitor: <Monitor />, bucket: <Bucket {...props} />, import: <Import {...props} />, followups: <FollowUps />, meetings: <Meetings />,
    calls: <Calls />, tasks: <Tasks />, performance: <Performance />, messages: <Messages />, team: <Team {...props} />,
    sales: <SalesDashboard />, orders: <Orders />, sreports: <SalesReports />, incentives: <Incentives />, cycle: <SalesCycle />,
    notiset: <NotificationRules {...props} />,
    reports: <Reports {...props} />, settings: <Settings {...props} />, alerts: <Alerts />,
  }
  return <AppShell toast={toast}>{VIEWS[view] || <Dashboard />}</AppShell>
}

function Root() {
  const { state } = useCRM()
  return <Navigate to={state.session ? `/${HASH_OF_ROLE[state.session.role]}/dashboard` : '/auth/login'} replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Root />} />
      <Route path="/auth/:page" element={<Auth />} />
      <Route path="/auth" element={<Navigate to="/auth/login" replace />} />
      <Route path="/:role/:view" element={<RoleView />} />
      <Route path="*" element={<Root />} />
    </Routes>
  )
}
