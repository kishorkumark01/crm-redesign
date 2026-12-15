// Shared icon set (Lucide) used by the sidebar, page headers and KPI cards,
// so the same icon always means the same thing across the app.
import {
  LayoutDashboard, Users, Clock, CalendarDays, Phone, UploadCloud, MessageSquare, UsersRound,
  BarChart3, Bell, Settings, TrendingUp, CheckSquare, Kanban, Inbox, Wallet, Gauge,
  IndianRupee, PiggyBank, Percent, AlertTriangle, PhoneCall, CalendarClock, UserPlus, UserCheck,
  Target, Receipt, CircleDollarSign, ListChecks, Mail, Hash,
} from 'lucide-react'

export const NAV_ICON = {
  dashboard: LayoutDashboard, leads: Users, followups: Clock, meetings: CalendarDays, calls: Phone,
  import: UploadCloud, messages: MessageSquare, team: UsersRound, reports: BarChart3, alerts: Bell,
  settings: Settings, performance: TrendingUp, tasks: CheckSquare, pipeline: Kanban, monitor: Gauge,
  bucket: Inbox, sales: IndianRupee, orders: Receipt, sreports: BarChart3, incentives: PiggyBank, cycle: Target,
  notiset: Settings,
}

// Best-effort icon for a KPI tile, chosen from its label text. Falls back to a plain bar-chart glyph.
const RULES = [
  [/upload/i, UploadCloud],
  [/overdue|missed|late/i, AlertTriangle],
  [/unread|notif/i, Bell],
  [/call/i, PhoneCall],
  [/meeting/i, CalendarClock],
  [/follow[- ]?up/i, Clock],
  [/unassign|assign/i, UserPlus],
  [/convert|order|won/i, CheckSquare],
  [/rate|%|percent|conversion/i, Percent],
  [/pending|collect|paid|revenue|value|sales|earn|incentive|payout/i, IndianRupee],
  [/lead/i, Users],
  [/executive|team|connected/i, UserCheck],
  [/email|message/i, Mail],
]
export function kpiIcon(label = '') {
  for (const [re, Icon] of RULES) if (re.test(label)) return Icon
  return Hash
}
