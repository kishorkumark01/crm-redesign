import { useParams } from 'react-router-dom'
import { NAV_ICON } from '../data/icons'

export function Page({ title, sub, actions, children }) {
  const { view } = useParams()
  const Icon = NAV_ICON[view]
  return (
    <div className="pg" data-page={view}>
      <div className="hd">
        <div className="hd-title">
          {view !== 'dashboard' && Icon && (
            <span className="hd-ic">
              <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
            </span>
          )}
          <div>
            <h1>{title}</h1>
            {sub && <p className="sub">{sub}</p>}
          </div>
        </div>
        {actions && <div className="acts">{actions}</div>}
      </div>
      {children}
    </div>
  )
}
