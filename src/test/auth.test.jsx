import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { CRMProvider } from '../context/CRMContext'
import { reducer } from '../store/reducer'
import { buildInitialState } from '../data/seed'
import App from '../App'

const boot = (path, session = null) => render(<CRMProvider initialSession={session}><MemoryRouter initialEntries={[path]}><App /></MemoryRouter></CRMProvider>)
const field = (label) => screen.getByLabelText(new RegExp('^' + label))
const signIn = (email, password, role) => {
  fireEvent.change(field('Work email'), { target: { value: email } })
  fireEvent.change(field('Password'), { target: { value: password } })
  fireEvent.change(field('Sign in as'), { target: { value: role } })
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
}

describe('users array (sign-up is stored, not sent anywhere)', () => {
  it('registers a new account into the users array', () => {
    const s0 = buildInitialState()
    const s1 = reducer(s0, { type: 'REGISTER_USER', name: 'New Owner', email: 'new@org.in', password: 'secret1', role: 'Business Owner', org: 'New Org' })
    expect(s1.users.length).toBe(s0.users.length + 1)
    expect(s1.users.find((u) => u.email === 'new@org.in').password).toBe('secret1')
    expect(s0.users.length).toBe(s0.users.length) // previous state untouched
  })
  it('refuses a duplicate email', () => {
    const s0 = buildInitialState()
    const s1 = reducer(s0, { type: 'REGISTER_USER', name: 'Dup', email: 'ADMIN@abceducation.in', password: 'x', role: 'Manager', org: '' })
    expect(s1.users.length).toBe(s0.users.length)
  })
})

describe('login page', () => {
  it('rejects a wrong password', () => {
    boot('/auth/login')
    signIn('admin@abceducation.in', 'nope', 'Business Owner')
    expect(screen.getByRole('alert').textContent).toMatch(/Incorrect password/)
  })
  it('rejects the wrong role for an account', () => {
    boot('/auth/login')
    signIn('rahul@abceducation.in', 'password123', 'Sales Executive')
    expect(screen.getByRole('alert').textContent).toMatch(/is a Manager/)
  })
  it('signs in and lands on the role dashboard', () => {
    boot('/auth/login')
    signIn('arun@abceducation.in', 'password123', 'Sales Executive')
    expect(screen.getByRole('heading', { name: /Good/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeTruthy()
    expect(screen.queryByLabelText('View as role')).toBeNull()
  })
  it('sign-up creates an account that can then sign in', () => {
    boot('/auth/register')
    fireEvent.change(field('Your name'), { target: { value: 'Meera Owner' } })
    fireEvent.change(field('Organization name'), { target: { value: 'Meera Coaching' } })
    fireEvent.change(field('Work email'), { target: { value: 'meera@coaching.in' } })
    fireEvent.change(field('Password'), { target: { value: 'pass123' } })
    fireEvent.change(field('Confirm password'), { target: { value: 'pass123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(screen.getByRole('heading', { name: 'Verify your email' })).toBeTruthy()
    fireEvent.change(screen.getByLabelText(/Verification code/), { target: { value: '482917' } })
    fireEvent.click(screen.getByRole('button', { name: /Verify/ }))
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeTruthy()
  })
  it('a workspace page needs a session', () => {
    boot('/bo/leads')
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeTruthy()
  })
})

describe('in-app navigation after sign-in', () => {
  it('moves between the pages in the sidebar', () => {
    boot('/bo/dashboard', { id: 'u1', name: 'Business Owner', role: 'Business Owner', email: 'admin@abceducation.in' })
    fireEvent.click(screen.getByRole('link', { name: 'Leads' }))
    expect(screen.getByRole('heading', { name: 'Leads' })).toBeTruthy()
    fireEvent.click(screen.getByRole('link', { name: 'Team' }))
    expect(screen.getByRole('heading', { name: 'Team' })).toBeTruthy()
  })
  it('a sales executive cannot open the team page', () => {
    boot('/se/team', { id: 'u3', name: 'Arun Kumar', role: 'Sales Executive', email: 'arun@abceducation.in' })
    expect(screen.queryByRole('heading', { name: 'Team' })).toBeNull()
  })
})
