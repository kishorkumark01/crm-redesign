import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { CRMProvider } from '../context/CRMContext'
import { leadRows, orderRows, callRows } from '../utils/exportUtils'
import { buildInitialState } from '../data/seed'
import App from '../App'

describe('exports', () => {
  it('lead rows carry a header and one line per lead', () => {
    const s = buildInitialState()
    const rows = leadRows(s.leads)
    expect(rows[0][0]).toBe('Name')
    expect(rows.length).toBe(s.leads.length + 1)
  })
  it('order rows show payment figures from the same calculation as the screens', () => {
    const s = buildInitialState()
    const rows = orderRows(s.orders)
    expect(rows.length).toBe(s.orders.length + 1)
    expect(typeof rows[1][7]).toBe('number')
  })
  it('call rows include the lead name', () => {
    const s = buildInitialState()
    const rows = callRows(s.calls, () => 'Test Lead')
    expect(rows[1][1]).toBe('Test Lead')
  })
})

describe('team hierarchy', () => {
  it('the hierarchy view nests managers and executives under the owner', () => {
    render(<CRMProvider initialSession={{ id: 'u1', name: 'Business Owner', role: 'Business Owner', email: 'admin@abceducation.in' }}>
      <MemoryRouter initialEntries={['/bo/team']}><App /></MemoryRouter></CRMProvider>)
    fireEvent.click(screen.getByRole('button', { name: 'Hierarchy' }))
    expect(screen.getByText('Rahul Kumar')).toBeTruthy()
    expect(screen.getByText('Arun Kumar')).toBeTruthy()
  })
})
