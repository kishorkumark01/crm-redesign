import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { CRMProvider } from '../context/CRMContext'
import App from '../App'

const boot = () => render(<CRMProvider><MemoryRouter initialEntries={['/auth/login']}><App /></MemoryRouter></CRMProvider>)
const signIn = (email, role) => {
  fireEvent.change(screen.getByLabelText(/^Work email/), { target: { value: email } })
  fireEvent.change(screen.getByLabelText(/^Password/), { target: { value: 'password123' } })
  fireEvent.change(screen.getByLabelText(/^Sign in as/), { target: { value: role } })
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
}
const signOut = () => fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
const go = (link) => fireEvent.click(screen.getByRole('link', { name: link }))
const leadCard = (name) => screen.queryAllByRole('button').find((b) => b.classList.contains('li') && b.textContent.includes(name))

describe('Business Owner → Manager → Sales Executive, each signing in separately', () => {
  it('a lead added by the owner is assigned by the manager and worked by the executive', () => {
    boot()
    // 1. Business Owner signs in and adds a lead
    signIn('admin@abceducation.in', 'Business Owner')
    go('Leads')
    fireEvent.click(screen.getByRole('button', { name: '+ Add lead' }))
    fireEvent.change(screen.getByLabelText(/Lead name/), { target: { value: 'Flow Test Lead' } })
    fireEvent.change(screen.getByLabelText(/Mobile/), { target: { value: '9876543299' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(leadCard('Flow Test Lead')).toBeTruthy()
    signOut()

    // 2. Manager signs in and assigns it to Arun Kumar
    signIn('rahul@abceducation.in', 'Manager')
    go('Leads & assignment')
    fireEvent.click(leadCard('Flow Test Lead'))
    fireEvent.click(screen.getByRole('button', { name: 'Assign' }))
    const dlg = screen.getByRole('dialog')
    fireEvent.change(within(dlg).getByLabelText(/Sales executive/), { target: { value: 'Arun Kumar' } })
    fireEvent.click(within(dlg).getByRole('button', { name: 'Assign' }))
    expect(leadCard('Flow Test Lead').textContent).toContain('Arun Kumar')
    signOut()

    // 3. Sales Executive signs in, sees it under My leads, logs a call
    signIn('arun@abceducation.in', 'Sales Executive')
    go('My leads')
    expect(leadCard('Flow Test Lead')).toBeTruthy()
    fireEvent.click(leadCard('Flow Test Lead'))
    fireEvent.click(screen.getByRole('button', { name: /Log call/ }))
    fireEvent.change(screen.getByLabelText(/Notes/), { target: { value: 'Interested in evening batch' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save call' }))
    expect(screen.getAllByText(/Interested in evening batch/).length).toBeGreaterThan(0)
    signOut()

    // 4. Business Owner signs in again: the assignment and call are there
    signIn('admin@abceducation.in', 'Business Owner')
    go('Leads')
    expect(leadCard('Flow Test Lead').textContent).toContain('Arun Kumar')
  })

  it('an executive cannot see another executive\'s lead', () => {
    boot()
    signIn('arun@abceducation.in', 'Sales Executive')
    go('My leads')
    expect(leadCard('Neha Verma')).toBeUndefined()
  })
})
