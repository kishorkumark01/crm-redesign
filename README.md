# Let's Fly CRM – React demo

Frontend-only React + Vite conversion of the single-file `index (2).html` demo.
All data lives in one in-memory store (React `useReducer` + Context). Refreshing the browser resets to the sample data.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build
npm test           # automated checks (vitest + jsdom)
```

## How it is organised

| Path | Purpose |
|---|---|
| `src/data/seed.js` | Initial sample data (users, leads, calls, meetings, follow-ups, notifications, templates, import history) |
| `src/data/sales.js` | Sales & Finance rules: course prices, payment methods, order calculations, incentive rules |
| `src/data/constants.js` | Stage model, call outcomes, notification categories, templates config (ported from the original) |
| `src/store/reducer.js` | Every write goes through here, immutably. Keeps related screens in sync |
| `src/context/CRMContext.jsx` | Provides the shared state to all roles |
| `src/data/navigation.js` | Role menus and role-to-user mapping |
| `src/components/layout/AppShell.jsx` | Sidebar, header, role switcher, notification bell |
| `src/pages/` | Screens: Dashboard, Leads, Import, Schedule (follow-ups, meetings, calls, tasks, performance), Admin (team, messages, reports, settings, notifications), Auth |
| `src/utils/` | CSV/XLSX import and export, validation, date formatting, template rendering |
| `src/styles/global.css` | The original CSS, moved out of the HTML unchanged (logo is now `public/assets/logo.jpg`) |
| `src/styles/glass.css` | Visual refinement layer: frosted glass cards, sidebar, header, modals and buttons, over the same red/black/white/grey theme |
| `src/styles/print.css` | Print / save-as-PDF layout; also strips the glass blur so printed pages stay crisp |
| `src/styles/premium.css` | Stripe/Linear-style refinement: typography, calmer card elevation, collapsible sidebar, sticky table headers, focus rings, skeleton loaders, scrollbars |
| `src/test/auth.test.jsx` | Sign-up, sign-in, navigation and guard checks |
| `src/test/roleFlow.test.jsx` | Full Business Owner → Manager → Sales Executive workflow |
| `src/test/sales.test.jsx` | Order creation, payment cap, cancellation and incentive rules |
| `src/test/notifications.test.jsx` | Reminder windows, missed and escalated deadlines, uncontacted leads, meeting thresholds, settings gating |
| `src/test/pipeline.test.jsx` | Board columns and role scoping |
| `src/test/exportsTeam.test.jsx` | Export rows and the team hierarchy view |
| `src/test/monitor.test.jsx` | Monitoring screen: team table, assignment from the screen, role access |
| `src/test/bucket.test.jsx` | Bulk transfer rules, history and the bucket screen |
| `src/test/dialer.test.jsx` | Ringing, connected timer, wrap-up and note rule |
| `src/test/cycle.test.jsx` | Sales-cycle measures from real dates and the funnel |
| `src/test/quietPopup.test.jsx` | Quiet hours and live checking |
| `src/test/greetings.test.jsx` | Greeting rules, review hold, pause, delivery timing and retry |
| `src/test/payouts.test.jsx` | Payout cap, monthly targets, bonus tiers and when bonuses are earned |

The original `index (2).html` was not modified.

## Sign-up and sign-in

- **Sign up** (`/auth/register`): choose *I am a* (Business Owner, Manager or Sales Executive), enter details, then verify with the demo code `482917`. The account is pushed into the shared `users` array in memory.
- **Sign in** (`/auth/login`): email, password and role. The role must match the account's role.
- Every workspace page needs a session. Pages are protected by role. Each role only sees its own menu.
- **Sign out** is in the header.
- Demo accounts (password `password123`): `admin@abceducation.in` (Business Owner), `rahul@abceducation.in` (Manager), `arun@abceducation.in` (Sales Executive).

Because everything is in memory, a browser refresh signs you out and removes any accounts you created. Passwords are stored in plain text in the array. That is acceptable for a client demo and must not be used in production.

## Shared-data workflow to demo

1. Business Owner: Leads → **+ Add lead** (validated); it appears in the list and the Home counts.
2. Manager (switch role in the header): Leads → select leads → assign to an executive.
3. Sales Executive: My leads now shows the assigned lead → **Update stage**, **Log call**, **Schedule meeting**.
4. Back to Manager / Owner: stage counts, calls and meetings reflect the change.

## Feature verification checklist

Status key: ✅ ported and working · 🟡 partly ported (simplified) · ⬜ not yet ported

| Area | Status | Notes |
|---|---|---|
| Sign-up, sign-in (role checked), sign-out, session guards | ✅ | Accounts live in the in-memory users array. Covered by tests |
| Role-based menus and route guards | ✅ | Business Owner, Manager, Sales Executive. Cross-role flow covered by tests |
| Home dashboards per role (KPIs, up-next, pipeline bar, team table) | ✅ | Counts derive from state |
| Leads list, search, stage filter, detail panel, history | ✅ | |
| Add lead (validated) | ✅ | Mobile and email checks |
| Assign / reassign, bulk assign (Manager) | ✅ | Owner history recorded |
| Update stage with required-field rules and validation | ✅ | Stage rules from the original |
| Log call, add note, call outcome | ✅ | Feeds call log and lead timeline |
| Follow-ups: complete, reschedule | ✅ | |
| Meetings: schedule (clash check), reschedule, cancel, complete | ✅ | Calendar view is a simplified day list |
| CSV / Excel import wizard (upload, drag and drop, sample, templates, mapping, validation, duplicates, confirm, error report, history) | ✅ | Uses SheetJS (`xlsx`), loaded only when needed |
| Messages: templates, message log, rules, channels, automatic greetings on create / import / assign, review before sending, pause per lead, retry | ✅ | Delivery is simulated on a timer, with channel-specific failure reasons as in the original. Quiet hours not yet ported |
| Team: invite, change role and status | ✅ | |
| Reports and lists: CSV and Excel export for leads, orders, calls, team and reports; print / save as PDF from the browser | ✅ | PDF is produced by the browser's print dialog (Save as PDF), not a generated PDF file |
| Settings: organization profile, notification switches | ✅ | |
| Notifications: bell, list, read / unread, missed deadlines, rule engine, settings, pop-up alerts, live checking switch, simulate buttons | ✅ | Live checking off: rules re-run only when settings change. Browser push notifications not ported |
| Forgot password (simulated) | ✅ | Nothing is emailed |
| Light / dark theme toggle | ✅ | Header button |
| Telecalling simulator: dialer with ringing, live timer, outcome and notes saved to the lead's call log | ✅ | Simulated only. Number masking is a show / hide toggle, not the original's full masking rules |
| Automatic greetings engine (timed delivery, manager review, per-lead pause, quiet hours) | ✅ | Quiet hours: 9 AM to 8 PM, anything else waits until 9 AM |
| Notification rule engine | ✅ | See Notifications |
| Lead monitoring: totals, leads by source, team performance, assign unassigned leads | ✅ | Business Owner and Manager |
| Pipeline kanban board: drag a lead to a stage, the stage form opens with its required fields | ✅ | Dropping uses the same stage rules as the Leads screen. Column totals show order value |
| Sales & Finance: dashboard, orders, payments, sales reports with CSV, incentives, monthly targets and tiers, payouts, sales-cycle analytics | ✅ | Converted leads create orders. Payments and payouts are capped at what is owed or earned. Cycle times come from real dates; the original's estimated conversion-time figure is not ported |
| Lead bucket: filters, today's uploads, totals, per-lead history, Manager bulk stage transfer with required reason | ✅ | Destinations that need an owner, order or meeting are not offered in bulk. Owners are not changed by a bulk move |
| Team hierarchy tree | ✅ | Team → Hierarchy toggle. Team CSV export |
| Super Admin role, subscription plans, billing | ⬜ | Removed in the original's final version, so not included |

Remaining work is the ⬜ and 🟡 rows. They are self-contained and can each be added as a page plus reducer actions without changing the shared state model.


## Premium SaaS design pass (latest round)

Scope: visual refinement only. No route, permission, data, or business-logic change. Verified by running the full automated test suite (64 tests) and a production build after each change.

What changed:
- **Icons:** the hand-drawn sidebar/header icons were replaced with `lucide-react` icons (added as a dependency).
- **Collapsible sidebar:** a pin button in the sidebar header collapses it to icons-only and remembers the choice (`localStorage`, falls back to expanded on mobile automatically).
- **Typography and spacing:** section headers are now a small, uppercase label style (closer to Linear/Stripe); card radius, shadow and hover elevation were made more consistent across KPI tiles, tables and modals.
- **Tables:** sticky header row, a calm row-hover tint, and more breathing room for empty states.
- **Forms:** inputs and selects get a crisp brand-coloured focus ring instead of the browser default.
- **Buttons, chips, tags:** consistent corner radius and weight across the app.
- **Skeleton loader:** the Dashboard's KPI row shows a brief shimmer placeholder on first paint, then renders the real figures — no invented data, just a smoother first impression.
- **Notification pop-up:** restyled with a small entrance animation, moved out of inline styles into CSS.
- **Scrollbars:** slimmed down and theme-aware.

Files touched this round:
- `src/styles/premium.css` (new)
- `src/components/layout/AppShell.jsx` (Lucide icons, collapsible sidebar, cleaned-up inline styles)
- `src/pages/Dashboard.jsx` (skeleton loading state for the KPI row)
- `src/main.jsx` (loads `premium.css`)
- `package.json` (adds `lucide-react`)

Everything else — routes, role permissions, the reducer, the data model, every workflow described earlier in this file — is unchanged. The existing `src/styles/glass.css` layer from the previous round still applies underneath; this round dials a few parts of it back toward a calmer, more "enterprise SaaS" feel per the latest request, rather than replacing it.


## Second design pass: KPI icons and page header icons

- **Fixed a gap from the original conversion:** the ported `Kpi` component never used the `.ki` icon-chip styling or the `--i` stagger-animation variable that the original CSS already defined for KPI tiles. Both now work: every KPI card across every page gets a relevant icon (chosen from its label — calls, leads, meetings, money, rate, overdue, and so on) and animates into place in sequence, exactly as the original CSS intended.
- **Page header icon:** every page's `<h1>` now shows a small icon badge matching its sidebar entry, derived from the route, so no individual page file needed editing.
- **Shared icon map:** `src/data/icons.js` is now the single source of truth for sidebar, page header and KPI icons (replaces the icon map that used to live only inside `AppShell.jsx`).
- **Import wizard stepper:** restyled to a clearer numbered-circle style with distinct current/done states.

Files touched: `src/data/icons.js` (new), `src/components/common/ui.jsx`, `src/pages/Page.jsx`, `src/components/layout/AppShell.jsx`, `src/styles/premium.css`.


## Third design pass: search, empty states, selection

- **Empty states:** every table in the app (Leads, Orders, Calls, Followups, Meetings, Bucket, Reports, and so on) now shows a quiet icon plus message when there's nothing to display, instead of plain centred text. This goes through the one shared `Table` component, so no page needed editing.
- **Search inputs:** any filter bar input whose placeholder starts with "Search" (Leads, Pipeline, Orders) now shows a search icon, styled with CSS alone — no markup changes, so it can't drift out of sync with the component.
- **Selected lead row:** the Leads split view now shows a clear red accent bar on the selected lead, instead of only a background tint.

Files touched: `src/components/common/ui.jsx` (empty state, Kpi/Table), `src/styles/premium.css`.


## Fourth design pass: import drop-zone, chart, page transitions

- **Import drop-zone:** an upload icon in a soft circle above the "Drop your CSV or Excel file here" text, which fills in red on hover or drag-over.
- **Sales dashboard bar chart:** each month's bar now lifts slightly and brightens on hover, with the exact figure as a tooltip.
- **Page transitions:** every page now eases in with a small fade-and-rise on load, instead of a flat fade, respecting reduced-motion preferences as before.

Files touched: `src/pages/Import.jsx`, `src/pages/Sales.jsx`, `src/styles/premium.css`.


## Fifth design pass: sign-in and sign-up

- The dark brand panel beside the forms now lists three things the product does (assign leads, reminders, live reports), each with an icon, and carries a small note that this is a demo workspace whose data stays in the browser.
- Form heading, subtitle and primary button spacing tightened so the card reads more clearly.
- No change to form fields, labels, validation or flows.

Files touched: `src/pages/Auth.jsx`, `src/styles/premium.css`.
