import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { CRMProvider } from '../context/CRMContext'
import App from '../App'

const boot = (path, session) => render(<CRMProvider initialSession={session}><MemoryRouter initialEntries={[path]}><App /></MemoryRouter></CRMProvider>)
const mgr = { id: 'u2', name: 'Rahul Kumar', role: 'Manager', email: 'rahul@abceducation.in' }

describe('lead monitoring', () => {
  it('shows the monitoring screen to the manager with the team table', () => {
    boot('/mg/monitor', mgr)
    expect(screen.getByRole('heading', { name: 'Lead monitoring' })).toBeTruthy()
    expect(screen.getByText('Team performance')).toBeTruthy()
    expect(screen.getByText('Unassigned leads')).toBeTruthy()
  })
  it('assigns an unassigned lead from the monitoring screen', () => {
    boot('/mg/monitor', mgr)
    const before = screen.getAllByRole('button', { name: 'Assign' }).length
    expect(before).toBeGreaterThan(0)
    fireEvent.click(screen.getAllByRole('button', { name: 'Assign' })[0])
    expect(screen.queryAllByRole('button', { name: 'Assign' }).length).toBe(before - 1)
  })
  it('executives cannot open monitoring', () => {
    boot('/se/monitor', { id: 'u3', name: 'Arun Kumar', role: 'Sales Executive', email: 'arun@abceducation.in' })
    expect(screen.queryByRole('heading', { name: 'Lead monitoring' })).toBeNull()
  })
})
