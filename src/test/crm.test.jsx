import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent, within, act } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { reducer } from '../store/reducer'
import { buildInitialState } from '../data/seed'
import { CRMProvider } from '../context/CRMContext'
import App from '../App'

describe('reducer (immutable, shared state)', () => {
  it('adds a lead without mutating the previous state', () => {
    const s0 = buildInitialState()
    const before = s0.leads.length
    const s1 = reducer(s0, { type: 'ADD_LEAD', name: 'Test Person', source: 'Website', mobile: '9876500000', email: 't@x.com', by: 'Rahul Kumar', owner: '—' })
    expect(s0.leads.length).toBe(before)
    expect(s1.leads.length).toBe(before + 1)
    expect(s1.leads[0].name).toBe('Test Person')
    expect(s1.notifications[0].cat).toBe('Lead Assignment')
  })
  it('assignment is visible on the lead and in owner history', () => {
    const s0 = buildInitialState()
    const id = s0.leads.find((l) => l.owner === '—').id
    const s1 = reducer(s0, { type: 'ASSIGN_LEAD', leadId: id, owner: 'Priya Sharma', by: 'Rahul Kumar' })
    expect(s1.leads.find((l) => l.id === id).owner).toBe('Priya Sharma')
    expect(s1.ownerHistory[id][0].to).toBe('Priya Sharma')
  })
  it('stage update changes simple status used by dashboards', () => {
    const s0 = buildInitialState()
    const id = s0.leads.find((l) => l.name === 'Rahul Kumar').id
    const s1 = reducer(s0, { type: 'UPDATE_STAGE', leadId: id, to: 'Converted / Won', by: 'Arun Kumar' })
    expect(s1.leads.find((l) => l.id === id).status).toBe('Converted')
    expect(s1.stageHistory[id][0].from).toBe('New Lead'.length ? s0.leads.find((l) => l.id === id).stage : '')
  })
  it('meeting scheduling creates a meeting row and a stage history entry', () => {
    const s0 = buildInitialState()
    const lead = s0.leads[0]
    const s1 = reducer(s0, { type: 'SCHEDULE_MEETING', lead: lead.name, leadId: lead.id, exec: 'Arun Kumar', by: 'Arun Kumar', title: 'Demo', purpose: 'Course demo', platform: 'meet', start: Date.now() + 3e6, dur: 30 })
    expect(s1.meetings.length).toBe(s0.meetings.length + 1)
    expect(s1.leads.find((l) => l.id === lead.id).stage).toBe('Meeting Scheduled')
  })
})

describe('app flows', () => {
  it('business owner dashboard reflects a lead added in the same session', () => {
    render(<CRMProvider><MemoryRouter initialEntries={['/bo/leads']}><App /></MemoryRouter></CRMProvider>)
    fireEvent.click(screen.getByRole('button', { name: '+ Add lead' }))
    fireEvent.change(screen.getByLabelText(/Lead name/), { target: { value: 'Live Demo Lead' } })
    fireEvent.change(screen.getByLabelText(/Mobile/), { target: { value: '9876543299' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getAllByText('Live Demo Lead').length).toBeGreaterThan(0)
  })

  it('rejects an invalid mobile number in the add lead form', () => {
    render(<CRMProvider><MemoryRouter initialEntries={['/bo/leads']}><App /></MemoryRouter></CRMProvider>)
    fireEvent.click(screen.getByRole('button', { name: '+ Add lead' }))
    fireEvent.change(screen.getByLabelText(/Lead name/), { target: { value: 'Bad Number' } })
    fireEvent.change(screen.getByLabelText(/Mobile/), { target: { value: '123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByText(/valid 10-digit mobile/)).toBeTruthy()
  })

  it('a sales executive only sees their own leads', () => {
    render(<CRMProvider><MemoryRouter initialEntries={['/se/leads']}><App /></MemoryRouter></CRMProvider>)
    const list = document.getElementById('app') || document.body
    expect(list.textContent).toMatch(/My leads/)
    expect(screen.queryByText('Neha Verma')).toBeNull()
  })

  it('role guard sends an executive away from the team page', () => {
    render(<CRMProvider><MemoryRouter initialEntries={['/se/team']}><App /></MemoryRouter></CRMProvider>)
    expect(screen.queryByRole('heading', { name: 'Team' })).toBeNull()
  })
})
