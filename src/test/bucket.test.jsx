import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { CRMProvider } from '../context/CRMContext'
import { reducer } from '../store/reducer'
import { buildInitialState } from '../data/seed'
import App from '../App'

describe('bulk stage transfer', () => {
  it('moves only the selected leads that are in the chosen stage', () => {
    const s0 = buildInitialState()
    const inNew = s0.leads.filter((l) => l.stage === 'New Lead').map((l) => l.id)
    const other = s0.leads.find((l) => l.stage !== 'New Lead')
    const s1 = reducer(s0, { type: 'BULK_TRANSFER', ids: [...inNew, other.id], from: 'New Lead', to: 'Lost', reason: 'Duplicate upload', by: 'Rahul Kumar' })
    expect(s1.leads.filter((l) => inNew.includes(l.id)).every((l) => l.stage === 'Lost')).toBe(true)
    expect(s1.leads.find((l) => l.id === other.id).stage).toBe(other.stage)
  })
  it('records the reason in each moved lead\'s stage history, and does not change owners', () => {
    const s0 = buildInitialState()
    const id = s0.leads.find((l) => l.stage === 'New Lead').id
    const owner = s0.leads.find((l) => l.id === id).owner
    const s1 = reducer(s0, { type: 'BULK_TRANSFER', ids: [id], from: 'New Lead', to: 'Lost', reason: 'Wrong course', by: 'Rahul Kumar' })
    expect(s1.stageHistory[id][0].d[0][1]).toBe('Bulk transfer: Wrong course')
    expect(s1.leads.find((l) => l.id === id).owner).toBe(owner)
  })
  it('refuses an empty reason, a stages-needing-details destination, and a same-stage move', () => {
    const s0 = buildInitialState()
    const id = s0.leads.find((l) => l.stage === 'New Lead').id
    expect(reducer(s0, { type: 'BULK_TRANSFER', ids: [id], from: 'New Lead', to: 'Lost', reason: '  ', by: 'x' })).toBe(s0)
    expect(reducer(s0, { type: 'BULK_TRANSFER', ids: [id], from: 'New Lead', to: 'Converted / Won', reason: 'x', by: 'x' })).toBe(s0)
    expect(reducer(s0, { type: 'BULK_TRANSFER', ids: [id], from: 'New Lead', to: 'New Lead', reason: 'x', by: 'x' })).toBe(s0)
  })
  it('the bucket screen lists every lead for the business owner', () => {
    render(<CRMProvider initialSession={{ id: 'u1', name: 'Business Owner', role: 'Business Owner', email: 'admin@abceducation.in' }}>
      <MemoryRouter initialEntries={['/bo/bucket']}><App /></MemoryRouter></CRMProvider>)
    expect(screen.getByRole('heading', { name: 'Lead bucket' })).toBeTruthy()
    expect(screen.getByText('Neha Verma')).toBeTruthy()
  })
})
