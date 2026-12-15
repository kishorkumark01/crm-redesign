import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { CRMProvider } from '../context/CRMContext'
import App from '../App'

function enter(role) {
  render(
    <CRMProvider>
      <MemoryRouter
        initialEntries={['/auth/login']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <App />
      </MemoryRouter>
    </CRMProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: role }))
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
}

it('filters search results by the executive’s leads and permitted pages', () => {
  enter('Sales Executive')
  const input = screen.getByLabelText('Search workspace')
  for (const value of ['Neha Verma', 'Monitoring']) {
    fireEvent.change(input, { target: { value } })
    expect(screen.getByText('No matching leads or pages')).toBeTruthy()
  }
  fireEvent.change(input, { target: { value: 'Amit' } })
  fireEvent.keyDown(input, { key: 'Enter' })
  expect(screen.getByRole('heading', { name: 'Amit Tiwari' })).toBeTruthy()
})

it('expands the sales menu without adding owner-only links for a manager', () => {
  enter('Manager')
  const menu = screen.getByRole('button', { name: 'Sales' })
  expect(menu.getAttribute('aria-expanded')).toBe('false')
  fireEvent.click(menu)
  expect(screen.queryByRole('link', { name: 'Sales cycle' })).toBeNull()
  fireEvent.click(screen.getByRole('link', { name: 'Sales reports' }))
  expect(screen.getByRole('heading', { name: 'Sales reports' })).toBeTruthy()
})

it('opens the existing add lead dialog from Home and dismisses it with Escape', () => {
  enter('Business Owner')
  fireEvent.click(screen.getByRole('link', { name: 'Add lead' }))
  const dialog = screen.getByRole('dialog', { name: 'Add lead' })
  expect(document.activeElement).toBe(dialog)
  fireEvent.keyDown(dialog, { key: 'Escape' })
  expect(screen.queryByRole('dialog')).toBeNull()
})
