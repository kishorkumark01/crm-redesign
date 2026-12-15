# Let'z Fly Technologies CRM – React demo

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
| `src/components/layout/AppShell.jsx` | Sidebar, header, account and notifications |
| `src/pages/` | Screens: Dashboard, Leads, Import, Schedule (follow-ups, meetings, calls, tasks, performance), Admin (team, messages, reports, settings, notifications), Auth |
| `src/utils/` | CSV/XLSX import and export, validation, date formatting, template rendering |
| `src/styles/theme.css` | Shared light and dark palettes, spacing and elevation |
| `src/components/common/Brand.jsx` | Official logo and theme switcher |
| `public/assets/logo.jpg` | Original company artwork used by the wordmark and airplane favicon |
| `src/styles/global.css` | Typography, cards, controls, dialogs and tables |
| `src/styles/workspace.css` | Navigation, charts and page layouts |
| `src/styles/auth.css` | Sign-in and registration layouts |
| `src/styles/print.css` | Print and PDF rules |
| `src/components/layout/Navigation.jsx` | Role-filtered groups and workspace search |
| `src/components/common/Charts.jsx` | Data-driven activity and pipeline charts |
| `src/test/workspace.test.jsx` | Search permissions, navigation and dashboard actions |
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


## Interface

Select a demo role on the sign-in screen and choose Sign in. The shortcuts fill the existing demo credentials. Theme and sidebar preferences persist locally. Workspace records retain the original in-memory lifecycle.

- Use Ctrl+K or Cmd+K to find pages and leads available to your account.
- Open Lead tools for bulk transfers and imports. Activities contains calls, messages or tasks depending on role.
- Sales includes the sales dashboard, orders, sales reports, earnings and sales cycle where available. Analytics contains monitoring, reports and performance.
- Preferences contains notifications, rules and settings where available.
- The Home activity chart uses local calendar dates. Hover or focus a day to read exact counts. The filter covers 7, 14 or 30 days.
- Wide tables and the pipeline board scroll independently. On smaller screens, the menu opens from the top left.
