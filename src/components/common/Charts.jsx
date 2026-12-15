import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { ymd } from '../../utils/format'

// Calendar days in local time, including today. Keep empty days on the axis.
export function ActivityChart({ leads, calls }) {
  const [range, setRange] = useState(7)
  const [hover, setHover] = useState(null)
  const days = Array.from({ length: range }, (_, i) => {
    const date = new Date()
    date.setDate(date.getDate() - range + i + 1)
    const key = ymd(date)
    return {
      label: date.toLocaleDateString('en-GB', { month: 'short', day: 'numeric' }),
      leads: leads.filter((l) => ymd(l.createdAt) === key).length,
      calls: calls.filter((c) => ymd(c.t) === key).length,
    }
  })
  const step = Math.max(1, Math.ceil(Math.max(...days.flatMap((d) => [d.leads, d.calls])) / 4))
  const x = (i) => (i * 100) / (range - 1)
  const y = (v) => 100 - (v * 25) / step
  const series = [
    ['leads', 'New leads', 'var(--blue)'],
    ['calls', 'Calls', 'var(--teal)'],
  ]
  return (
    <section className="card activity">
      <div className="panel-head">
        <h2>Activity overview</h2>
        <select aria-label="Activity period" value={range} onChange={(e) => setRange(+e.target.value)}>
          {[7, 14, 30].map((n) => (
            <option key={n} value={n}>
              Last {n} days
            </option>
          ))}
        </select>
      </div>
      <div className="legend">
        {series.map(([id, label, color]) => (
          <span key={id} className={id}>
            <i style={{ background: color }} />
            {label}
          </span>
        ))}
      </div>
      <div className="plot" onMouseLeave={() => setHover(null)}>
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="axis" style={{ bottom: i * 25 + '%' }}>
            <span>{step * i}</span>
          </div>
        ))}
        {series.map(([id, label, color]) => {
          const path = days
            .map((d, i) => {
              const mid = (x(i) + x(i - 1)) / 2
              return i
                ? `C${mid} ${y(days[i - 1][id])} ${mid} ${y(d[id])} ${x(i)} ${y(d[id])}`
                : `M0 ${y(d[id])}`
            })
            .join(' ')
          return (
            <svg key={id} aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
              <defs>
                <linearGradient id={id} x2="0" y2="1">
                  <stop stopColor={color} stopOpacity=".21" />
                  <stop offset="1" stopColor={color} stopOpacity=".015" />
                </linearGradient>
              </defs>
              <path d={path + ' L100 100 H0Z'} fill={`url(#${id})`} />
              <path
                d={path}
                strokeDasharray={id === 'calls' ? '7 4' : undefined}
                stroke={color}
                vectorEffect="non-scaling-stroke"
                strokeWidth="2.5"
                fill="none"
              />
            </svg>
          )
        })}
        {days.map((d, i) => (
          <button
            key={i}
            aria-label={`${d.label}, ${d.leads} new leads, ${d.calls} calls`}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            onMouseEnter={() => setHover(i)}
            onClick={() => setHover(i)}
            style={{ left: x(i) + '%', width: Math.min(100 / (range - 1), 10) + '%' }}
          >
            {series.map(([id, , color]) => (
              <i key={id} style={{ top: y(d[id]) + '%', borderColor: color }} />
            ))}
            {i % Math.ceil(range / 7) === 0 && <span>{d.label}</span>}
            {hover === i && (
              <strong style={{ left: x(i) > 70 ? 'auto' : 0, right: x(i) > 70 ? 0 : 'auto' }}>
                {d.label}
                <br />
                {d.leads} new leads
                <br />
                {d.calls} calls
              </strong>
            )}
          </button>
        ))}
      </div>
    </section>
  )
}

export function PipelineChart({ groups, counts, rk, children }) {
  const total = counts.reduce((sum, n) => sum + n, 0)
  const [active, setActive] = useState(null)
  return (
    <section className="card pipeline-chart">
      <div className="panel-head">
        <h2>Lead pipeline</h2>
        <Link to={`/${rk}/pipeline`} aria-label="View pipeline">
          <ArrowUpRight size={19} />
        </Link>
      </div>
      <div className="distribution">
        <div className="ring">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle cx="60" cy="60" r="50" stroke="var(--bd)" fill="none" strokeWidth="17" />
            {counts.map((n, i) => {
              if (!n) return null
              const start = (counts.slice(0, i).reduce((sum, a) => sum + a, 0) * 100) / total
              const length = (n * 100) / total
              const gap = n === total ? 0 : Math.min(length / 5, 0.55)
              return (
                <circle
                  key={i}
                  cx="60"
                  cy="60"
                  r="50"
                  pathLength="100"
                  transform="rotate(-90 60 60)"
                  stroke={groups[i][2]}
                  strokeDasharray={`${length - gap} 100`}
                  strokeDashoffset={-start}
                  fill="none"
                  strokeWidth={active === i ? 20 : 17}
                  onMouseEnter={() => setActive(i)}
                  onMouseLeave={() => setActive(null)}
                />
              )
            })}
          </svg>
          <div>
            <b>{active == null ? total : counts[active]}</b>
            {active == null ? 'Total leads' : groups[active][1]}
          </div>
        </div>
        <div>
          {groups.map(([id, label, color], i) => (
            <Link
              key={id}
              to={`/${rk}/leads`}
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
            >
              <i style={{ background: color }} />
              {label}
              <b>{counts[i]}</b>
            </Link>
          ))}
        </div>
      </div>
      <div className="pipeline-foot">{children}</div>
    </section>
  )
}
