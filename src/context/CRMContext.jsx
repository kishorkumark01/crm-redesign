import { createContext, useContext, useEffect, useMemo, useReducer } from 'react'
import { buildInitialState } from '../data/seed'
import { reducer } from '../store/reducer'

const CRMContext = createContext(null)

export function CRMProvider({ children, initialSession = null }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => ({
    ...buildInitialState(),
    tasks: [
      { id: 'k1', text: 'Call Rahul Kumar about fees', done: false },
      { id: 'k2', text: 'Send brochure to Priya Sharma', done: false },
      { id: 'k3', text: 'Update status for Vikram Singh', done: true },
      { id: 'k4', text: 'Prepare for Amit Tiwari campus visit', done: false },
    ],
    session: initialSession,
  }))
  useEffect(() => {
    const t = setInterval(() => dispatch({ type: 'TICK' }), 1000)
    return () => clearInterval(t)
  }, [])
  const value = useMemo(() => ({ state, dispatch }), [state])
  return <CRMContext.Provider value={value}>{children}</CRMContext.Provider>
}

export const useCRM = () => useContext(CRMContext)
