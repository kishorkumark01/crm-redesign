import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useCRM } from '../context/CRMContext'
import { COURSES, PAY_COLOR, PAY_METHODS, ORDER_COLOR, ORDER_STATUS } from '../data/sales'
import { calc, execEarnings, lastMonths, monthLabel, monthlyTarget, summarize } from '../data/sales'
import { KpiRow, Modal, StageTag, Table, Tag } from '../components/common/ui'
import { stageColor } from '../data/constants'
import { DY, fD, inr, nrel, ymd } from '../utils/format'
import { downloadCSV } from '../utils/csvUtils'
import { executives, isExec, useActing } from './shared'
import { exportRows, orderRows } from '../utils/exportUtils'
import { cycleFor, funnel } from '../data/cycle'
import { nmin } from '../utils/format'
import { Page } from './Page'

const scope = (state, rk, me) => (isExec(rk) ? state.orders.filter((o) => o.ex === me) : state.orders)

// ---------- Sales dashboard ----------
export function SalesDashboard() {
  const { state } = useCRM()
  const { role: rk } = useParams()
  const me = useActing()
  const orders = scope(state, rk, me)
  const s = summarize(orders, state.incentives)
  const months = useMemo(() => Array.from({ length: 6 }, (_, i) => {
    const d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0); d.setMonth(d.getMonth() - (5 - i))
    const next = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime()
    const val = orders.filter((o) => o.date >= d.getTime() && o.date < next).reduce((a, o) => a + calc(o).fin * (o.st === 'Cancelled' ? 0 : 1), 0)
    return { label: d.toLocaleString('en-IN', { month: 'short' }), val }
  }), [orders])
  const max = Math.max(1, ...months.map((m) => m.val))
  return (
    <Page title="Sales dashboard" sub="Orders, revenue and collections from the shared data">
      <KpiRow items={[
        { label: 'Orders', value: s.n, tone: '' },
        { label: 'Net order value', value: inr(s.net) },
        { label: 'Collected', value: inr(s.paid), tone: 'g' },
        { label: 'Pending', value: inr(s.pend) },
        { label: 'Overdue', value: `${s.overdueN} · ${inr(s.overdue)}`, tone: s.overdueN ? 'w' : '' },
      ]} />
      <div className="card" style={{ marginTop: 16 }}>
        <h2>Net order value, last 6 months</h2>
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', height: 200, marginTop: 12 }}>
          {months.map((m) => (
            <div key={m.label} style={{ flex: 1, textAlign: 'center' }}>
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6 }}>{m.val ? inr(m.val) : ''}</div>
              <div className="bar-col" title={inr(m.val)} style={{ height: `${(m.val / max) * 150}px`, minHeight: 2, borderRadius: '8px 8px 3px 3px', background: 'linear-gradient(180deg,#ff5a5f99,#ef202699)' }} />
              <small className="sub">{m.label}</small>
            </div>
          ))}
        </div>
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <h2>Recent orders</h2>
        <OrdersTable rows={[...orders].sort((a, b) => b.date - a.date).slice(0, 5)} onOpen={() => {}} compact />
      </div>
    </Page>
  )
}

// ---------- Orders ----------
export function Orders() {
  const { state, dispatch } = useCRM()
  const { role: rk } = useParams()
  const me = useActing()
  const [st, setSt] = useState('all')
  const [ps, setPs] = useState('all')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(null)
  const [newOpen, setNewOpen] = useState(false)
  const base = scope(state, rk, me)
  const rows = base.filter((o) => (st === 'all' || o.st === st) && (ps === 'all' || calc(o).ps === ps) && (!q || o.customer.toLowerCase().includes(q.toLowerCase()) || o.id.includes(q)))
  const s = summarize(rows, state.incentives)
  const current = open ? state.orders.find((o) => o.id === open) : null
  return (
    <Page title={isExec(rk) ? 'My orders' : 'Order management'} sub={`${s.n} orders · ${inr(s.net)} net value`}
      actions={<><button className="btn" onClick={() => exportRows('csv', 'orders', orderRows(rows), 'Orders')}>Export CSV</button><button className="btn" onClick={() => exportRows('xlsx', 'orders', orderRows(rows), 'Orders')}>Export Excel</button><button className="btn p" onClick={() => setNewOpen(true)}>+ New order</button></>}>
      <div className="card mx-bar">
        <input placeholder="Search customer or order ID" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search orders" />
        <select value={st} onChange={(e) => setSt(e.target.value)} aria-label="Order status"><option value="all">All order status</option>{ORDER_STATUS.map((x) => <option key={x}>{x}</option>)}</select>
        <select value={ps} onChange={(e) => setPs(e.target.value)} aria-label="Payment status"><option value="all">All payments</option>{['Paid', 'Partially Paid', 'Pending', 'Overdue'].map((x) => <option key={x}>{x}</option>)}</select>
      </div>
      <OrdersTable rows={[...rows].sort((a, b) => b.date - a.date)} onOpen={setOpen} />
      {current && <OrderModal order={current} onClose={() => setOpen(null)} dispatch={dispatch} me={me} />}
      {newOpen && <NewOrderModal onClose={() => setNewOpen(false)} state={state} dispatch={dispatch} me={me} rk={rk} />}
    </Page>
  )
}

function OrdersTable({ rows, onOpen, compact }) {
  const cols = compact ? ['Order', 'Customer', 'Final value', 'Payment'] : ['Order', 'Customer', 'Executive', 'Course', 'Order date', 'Final value', 'Paid', 'Pending', 'Payment', 'Status']
  return (
    <Table head={cols} empty="No orders match these filters." rows={rows.map((o) => {
      const x = calc(o)
      const common = [<button className="btn s" onClick={() => onOpen(o.id)} style={{ fontFamily: 'inherit' }}>{o.id}</button>, o.customer]
      if (compact) return { key: o.id, cells: [...common, inr(x.fin), <Tag color={PAY_COLOR[x.ps]}>{x.ps}</Tag>] }
      return { key: o.id, cells: [...common, o.ex, o.course, fD(o.date), inr(x.fin), inr(x.paid), inr(x.pend), <Tag color={PAY_COLOR[x.ps]}>{x.ps}</Tag>, <Tag color={ORDER_COLOR[o.st]}>{o.st}</Tag>] }
    })} />
  )
}

function OrderModal({ order, onClose, dispatch, me }) {
  const x = calc(order)
  const [amt, setAmt] = useState(x.pend || '')
  const [method, setMethod] = useState('UPI')
  const [ref, setRef] = useState('')
  const [err, setErr] = useState('')
  const [status, setStatus] = useState(order.st)
  const recordPayment = () => {
    const a = +amt
    if (order.st === 'Cancelled') return setErr('Cancelled orders can’t take payments.')
    if (!(a > 0)) return setErr('Enter the amount received.')
    if (a > x.pend) return setErr(`Payment can’t exceed the pending ${inr(x.pend)}.`)
    dispatch({ type: 'RECORD_PAYMENT', id: order.id, amt: a, method, ref: ref.trim() || undefined })
    onClose()
  }
  const saveStatus = () => {
    if (status === 'Cancelled' && x.paid > 0) return setErr('Orders with payments can’t be cancelled here. Refunds aren’t part of this demo.')
    if (status === 'Completed' && x.pend > 0) return setErr(`Collect the pending ${inr(x.pend)} before completing this order.`)
    dispatch({ type: 'SET_ORDER_STATUS', id: order.id, st: status })
    onClose()
  }
  return (
    <Modal title={`${order.id} · ${order.customer}`} onClose={onClose} width={620}>
      <div className="grid two" style={{ gap: 10 }}>
        <div><small className="mu">Course</small><div><b>{order.course}</b></div></div>
        <div><small className="mu">Executive</small><div><b>{order.ex}</b></div></div>
        <div><small className="mu">Order date</small><div>{fD(order.date)}</div></div>
        <div><small className="mu">Payment due</small><div>{fD(order.due)}</div></div>
        <div><small className="mu">Amount</small><div>{inr(order.amt)}</div></div>
        <div><small className="mu">Discount</small><div>{inr(order.disc || 0)}</div></div>
        <div><small className="mu">Final value</small><div><b>{inr(x.fin)}</b></div></div>
        <div><small className="mu">Payment</small><div><Tag color={PAY_COLOR[x.ps]}>{x.ps}</Tag> · Paid {inr(x.paid)} · Pending {inr(x.pend)}</div></div>
      </div>
      <h2 style={{ marginTop: 18 }}>Payments</h2>
      {order.pay.length === 0 && <p className="sub">No payments received yet.</p>}
      {order.pay.map((p) => <div key={p.r} className="row"><div><b>{inr(p.a)}</b><small>{p.m} · {p.r} · {fD(p.t)}</small></div></div>)}

      {order.st !== 'Cancelled' && x.pend > 0 && (
        <div className="card" style={{ boxShadow: 'none', marginTop: 14 }}>
          <h2>Record payment</h2>
          <div className="grid two" style={{ gap: 10 }}>
            <label className="fl">Amount received (₹)<input type="number" min="1" value={amt} onChange={(e) => setAmt(e.target.value)} /></label>
            <label className="fl">Method<select value={method} onChange={(e) => setMethod(e.target.value)}>{PAY_METHODS.map((m) => <option key={m}>{m}</option>)}</select></label>
          </div>
          <label className="fl">Reference (optional)<input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="Transaction or receipt reference" /></label>
          <button className="btn p" onClick={recordPayment}>Record payment</button>
        </div>
      )}

      <div className="card" style={{ boxShadow: 'none', marginTop: 14 }}>
        <h2>Order status</h2>
        <div className="acts" style={{ margin: 0 }}>
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="New order status">{ORDER_STATUS.map((s) => <option key={s}>{s}</option>)}</select>
          <button className="btn" onClick={saveStatus}>Save status</button>
        </div>
      </div>
      {err && <p className="sge" role="alert" style={{ marginTop: 12 }}>{err}</p>}
      <div className="acts"><button className="btn" onClick={onClose}>Close</button></div>
    </Modal>
  )
}

function NewOrderModal({ onClose, state, dispatch, me, rk }) {
  const exec = isExec(rk)
  const [v, setV] = useState({ customer: state.leads[0]?.name || '', course: COURSES[0][0], amt: COURSES[0][1], disc: 0, date: ymd(Date.now()), ex: exec ? me : executives(state)[0] })
  const [err, setErr] = useState('')
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value })
  const pick = (e) => { const c = COURSES.find((x) => x[0] === e.target.value); setV({ ...v, course: c[0], amt: c[1] }) }
  const save = () => {
    const amt = +v.amt, disc = +v.disc || 0
    if (!v.customer) return setErr('Choose a customer.')
    if (!(amt > 0)) return setErr('Order amount must be greater than ₹0.')
    if (disc < 0 || disc > amt) return setErr('Discount can’t be negative or more than the order amount.')
    const lead = state.leads.find((l) => l.name === v.customer)
    dispatch({ type: 'CREATE_ORDER', customer: v.customer, leadId: lead?.id, ex: v.ex, course: v.course, amt, disc, date: new Date(v.date + 'T12:00').getTime(), note: '' })
    onClose()
  }
  return (
    <Modal title="New order" onClose={onClose}>
      <label className="fl">Customer<select value={v.customer} onChange={set('customer')}>{state.leads.map((l) => <option key={l.id}>{l.name}</option>)}</select></label>
      <label className="fl">Course<select value={v.course} onChange={pick}>{COURSES.map(([c]) => <option key={c}>{c}</option>)}</select></label>
      <div className="grid two" style={{ gap: 10 }}>
        <label className="fl">Order amount (₹)<input type="number" min="1" value={v.amt} onChange={set('amt')} /></label>
        <label className="fl">Discount (₹)<input type="number" min="0" value={v.disc} onChange={set('disc')} /></label>
      </div>
      <div className="grid two" style={{ gap: 10 }}>
        <label className="fl">Order date<input type="date" value={v.date} onChange={set('date')} /></label>
        <label className="fl">Executive<select value={v.ex} onChange={set('ex')} disabled={exec}>{(exec ? [me] : executives(state)).map((e) => <option key={e}>{e}</option>)}</select></label>
      </div>
      {err && <p className="sge" role="alert">{err}</p>}
      <div className="acts"><button className="btn p" onClick={save}>Create order</button><button className="btn" onClick={onClose}>Cancel</button></div>
    </Modal>
  )
}

// ---------- Reports ----------
export function SalesReports() {
  const { state } = useCRM()
  const { role: rk } = useParams()
  const me = useActing()
  const orders = scope(state, rk, me)
  const byEx = [...new Set(orders.map((o) => o.ex))].map((ex) => rowFor(ex, orders.filter((o) => o.ex === ex), state.incentives))
  const byCourse = [...new Set(orders.map((o) => o.course))].map((c) => rowFor(c, orders.filter((o) => o.course === c), state.incentives))
  const head = ['Name', 'Orders', 'Net sales', 'Collected', 'Pending', 'Collection rate']
  const total = summarize(orders, state.incentives)
  return (
    <Page title="Sales reports" sub="Net sales and collections by executive and by course"
      actions={<><button className="btn" onClick={() => window.print()}>Print / save as PDF</button><button className="btn" onClick={() => downloadCSV('sales_by_executive.csv', [head, ...byEx.map((r) => r.slice(0, 6))])}>Export executive CSV</button></>}>
      <KpiRow items={[{ label: 'Net sales', value: inr(total.net) }, { label: 'Collected', value: inr(total.paid), tone: 'g' }, { label: 'Collection rate', value: total.rate + '%' }]} />
      <div style={{ height: 16 }} />
      <div className="card"><h2>By executive</h2><Table head={['Executive', ...head.slice(1)]} rows={byEx.map((r) => ({ cells: r }))} empty="No orders yet." /></div>
      <div className="card" style={{ marginTop: 16 }}><h2>By course</h2>
        <div className="scroll"><Table head={['Course', ...head.slice(1)]} rows={byCourse.map((r) => ({ cells: r }))} empty="No orders yet." /></div>
      </div>
    </Page>
  )
}
const rowFor = (name, list, rules) => {
  const s = summarize(list, rules)
  return [name, s.n, inr(s.net), inr(s.paid), inr(s.pend), s.rate + '%']
}

// ---------- Incentives ----------
export function Incentives() {
  const { state, dispatch } = useCRM()
  const { role: rk } = useParams()
  const me = useActing()
  const exec = isExec(rk)
  const people = exec ? [me] : executives(state)
  const rows = people.map((ex) => ({ ex, ...summarize(state.orders.filter((o) => o.ex === ex), state.incentives), ...execEarnings(state, ex) }))
  const tot = rows.reduce((a, r) => ({ el: a.el + r.el, ea: a.ea + r.ea, paid: a.paid + r.paid, pend: a.pend + r.pend }), { el: 0, ea: 0, paid: 0, pend: 0 })
  const [payFor, setPayFor] = useState(null)
  const [view, setView] = useState(me)
  const viewEx = exec ? me : view
  const months = lastMonths(6)
  const tgt = months.map((k) => monthlyTarget(state, viewEx, k)).reverse()
  const payouts = state.payouts.filter((p) => !exec || p.ex === me).sort((a, b) => b.t - a.t)
  const cfg = state.incentiveSettings
  const [tv, setTv] = useState(() => Object.fromEntries(Object.entries(cfg.targets)))
  return (
    <Page title={exec ? 'My earnings' : 'Incentives'} sub="Eligible, earned and paid incentives, with monthly targets and payouts">
      <KpiRow items={[{ label: 'Eligible incentive', value: inr(tot.el) }, { label: 'Earned so far', value: inr(tot.ea), tone: 'g' }, { label: 'Paid out', value: inr(tot.paid) }, { label: 'Pending payout', value: inr(tot.pend), tone: tot.pend ? 'w' : '' }]} />
      <div style={{ height: 16 }} />
      <Table head={['Executive', 'Orders', 'Net sales', 'Eligible', 'Earned', 'Paid', 'Pending', '']} empty="No earnings yet." rows={rows.map((r) => ({ key: r.ex, cells: [r.ex, r.n, inr(r.net), inr(r.el), <b style={{ color: 'var(--ok)' }}>{inr(r.ea)}</b>, inr(r.paid), inr(r.pend),
        !exec && r.pend > 0 ? <button className="btn s g" onClick={() => setPayFor(r.ex)}>Record payout</button> : '—'] }))} />

      <div className="card" style={{ marginTop: 16 }}>
        <div className="fm"><h2 style={{ margin: 0 }}>Monthly target</h2><span className="spc" />
          {!exec && <select value={view} onChange={(e) => setView(e.target.value)} aria-label="Executive">{executives(state).map((x) => <option key={x}>{x}</option>)}</select>}
        </div>
        <p className="sub">Reaching {cfg.t1[0]}% of target earns {inr(cfg.t1[1])}; reaching {cfg.t2[0]}% earns {inr(cfg.t2[1])}. A bonus is earned once its month has closed.</p>
        <Table head={['Month', 'Target', 'Achieved', 'Achievement', 'Bonus', 'Status']} empty="No targets set." rows={tgt.map((m) => ({ key: m.k, cells: [monthLabel(m.k), inr(m.T), inr(m.net), Math.round(m.p) + '%', m.bonus ? inr(m.bonus) : '—', <Tag color={m.closed ? (m.bonus ? '#12A66A' : '#8A93AB') : '#3B82F6'}>{m.closed ? (m.bonus ? 'Earned' : 'Missed') : 'In progress'}</Tag>] }))} />
      </div>

      {!exec && (
        <div className="card" style={{ marginTop: 16 }}>
          <h2>Targets and rules</h2>
          {people.map((ex) => (
            <div key={ex} className="row">
              <div><b>{ex}</b><small>Monthly target</small></div>
              <input type="number" min="0" value={tv[ex] ?? ''} onChange={(e) => setTv({ ...tv, [ex]: e.target.value })} aria-label={`Monthly target for ${ex}`} style={{ width: 150, padding: '8px 10px', border: '1px solid var(--bd)', borderRadius: 10 }} />
              <button className="btn s" onClick={() => dispatch({ type: 'SET_TARGET', ex, value: +tv[ex] || 0 })}>Save</button>
            </div>
          ))}
          {state.incentives.map((r) => (
            <div key={r.id} className="row">
              <div><b>{r.name}</b><small>{r.ty === 'fixed' ? `₹${r.v} per successful order` : `${r.v}% of ${r.b === 'col' ? 'collected amount' : 'order value (paid in full)'}`}</small></div>
              <span className={`tgl ${r.on ? 'on' : ''}`} role="switch" aria-checked={!!r.on} aria-label={r.name} onClick={() => dispatch({ type: 'TOGGLE_INCENTIVE', id: r.id })} />
            </div>
          ))}
        </div>
      )}

      <div className="card" style={{ marginTop: 16 }}>
        <h2>Payout history</h2>
        <Table head={['Date', 'Payout ID', 'Executive', 'Amount', 'Mode', 'Reference']} empty="No payouts recorded yet." rows={payouts.map((p) => ({ key: p.id, cells: [fD(p.t), p.id, p.ex, inr(p.amt), p.m, p.r] }))} />
      </div>

      {payFor && <PayoutModal ex={payFor} state={state} dispatch={dispatch} onClose={() => setPayFor(null)} />}
    </Page>
  )
}

function PayoutModal({ ex, state, dispatch, onClose }) {
  const pend = execEarnings(state, ex).pend
  const [amt, setAmt] = useState(pend)
  const [mode, setMode] = useState('Bank transfer')
  const [ref, setRef] = useState('')
  const [err, setErr] = useState('')
  const save = () => {
    const a = +amt
    if (!(a > 0)) return setErr('Enter the payout amount.')
    if (a > pend) return setErr(`Payout can’t exceed the pending ${inr(pend)}.`)
    if (!ref.trim()) return setErr('Enter a transfer or cheque reference.')
    dispatch({ type: 'RECORD_PAYOUT', ex, amt: a, mode, ref: ref.trim() })
    onClose()
  }
  return (
    <Modal title={`Record payout · ${ex}`} onClose={onClose}>
      <p className="sub">Pending incentive: <b>{inr(pend)}</b></p>
      <label className="fl">Amount paid (₹)<input type="number" min="1" value={amt} onChange={(e) => setAmt(e.target.value)} /></label>
      <label className="fl">Mode<select value={mode} onChange={(e) => setMode(e.target.value)}>{['Bank transfer', 'UPI', 'Cheque', 'Cash'].map((m) => <option key={m}>{m}</option>)}</select></label>
      <label className="fl">Reference<input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="e.g. NEFT or cheque number" /></label>
      {err && <p className="sge" role="alert">{err}</p>}
      <div className="acts"><button className="btn p" onClick={save}>Record payout</button><button className="btn" onClick={onClose}>Cancel</button></div>
    </Modal>
  )
}

// ---------- Sales cycle ----------
const days = (d) => (d == null ? '—' : d.toFixed(1) + ' days')
export function SalesCycle() {
  const { state } = useCRM()
  const { role: rk } = useParams()
  const me = useActing()
  const exec = isExec(rk)
  const [who, setWho] = useState('all')
  const ex = exec ? me : who === 'all' ? null : who
  const a = cycleFor(state, ex)
  const f = funnel(state, ex)
  const people = exec ? [] : executives(state)
  return (
    <Page title="Sales cycle" sub="How long leads take to move through the pipeline, from real dates in this demo">
      {!exec && <div className="card mx-bar"><select value={who} onChange={(e) => setWho(e.target.value)} aria-label="Executive"><option value="all">All executives</option>{people.map((p) => <option key={p}>{p}</option>)}</select></div>}
      <KpiRow items={[
        { label: 'Avg first contact', value: a.fc == null ? '—' : nmin(a.fc) },
        { label: 'Avg days to conversion', value: days(a.cd) },
        { label: 'Avg order → payment', value: days(a.pd) },
        { label: 'Avg order value', value: a.aov == null ? '—' : inr(a.aov) },
        { label: 'Conversion rate', value: a.rate + '%', tone: 'g' },
      ]} />
      <div className="card" style={{ marginTop: 16 }}><h2>Pipeline funnel</h2>
        <p className="sub">Leads that have reached each stage at some point. A lead can skip stages, so counts need not fall at each step.</p>
        <Table head={['Stage', 'Leads reached', 'Of first stage']} empty="No leads yet." rows={f.map(([st, n, pct]) => ({ key: st, cells: [<><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: stageColor(st), marginRight: 8 }} />{st}</>, n, pct + '%'] }))} />
      </div>
      {!exec && (
        <div className="card" style={{ marginTop: 16 }}><h2>By executive</h2>
          <Table head={['Executive', 'Avg first contact', 'Avg days to conversion', 'Avg order → payment', 'Orders', 'Avg order value', 'Conversion']} empty="No executives yet." rows={executives(state).map((x) => {
            const c = cycleFor(state, x)
            return { key: x, cells: [x, c.fc == null ? '—' : nmin(c.fc), days(c.cd), days(c.pd), c.orders, c.aov == null ? '—' : inr(c.aov), c.rate + '%'] }
          })} />
        </div>
      )}
      <p className="sub" style={{ marginTop: 12, fontSize: 12 }}>First contact is measured from assignment to the owner’s first call. Conversion days run from the lead being created to its Converted / Won stage. Order → payment runs from the order date to the first payment.</p>
    </Page>
  )
}
