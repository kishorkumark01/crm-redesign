import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { CRMProvider } from '../context/CRMContext'
import App from '../App'

describe('pipeline board', () => {
  it('shows a column for each stage and the leads in it', () => {
    render(<CRMProvider initialSession={{ id: 'u1', name: 'Business Owner', role: 'Business Owner', email: 'admin@abceducation.in' }}>
      <MemoryRouter initialEntries={['/bo/pipeline']}><App /></MemoryRouter></CRMProvider>)
    expect(screen.getByRole('heading', { name: 'Pipeline' })).toBeTruthy()
    expect(screen.getByText('Interested')).toBeTruthy()
    expect(screen.getByText('Amit Tiwari')).toBeTruthy()
  })
  it('an executive only sees their own leads on the board', () => {
    render(<CRMProvider initialSession={{ id: 'u3', name: 'Arun Kumar', role: 'Sales Executive', email: 'arun@abceducation.in' }}>
      <MemoryRouter initialEntries={['/se/pipeline']}><App /></MemoryRouter></CRMProvider>)
    expect(screen.queryByText('Neha Verma')).toBeNull()
  })
})
