import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { CRMProvider } from '../context/CRMContext'
import App from '../App'

afterEach(() => { vi.useRealTimers() })

describe('telecalling simulator', () => {
  it('rings, connects with a timer, then saves the call to the lead', () => {
    vi.useFakeTimers()
    render(<CRMProvider initialSession={{ id: 'u3', name: 'Arun Kumar', role: 'Sales Executive', email: 'arun@abceducation.in' }}>
      <MemoryRouter initialEntries={['/se/calls']}><App /></MemoryRouter></CRMProvider>)
    const before = screen.getAllByRole('row').length
    fireEvent.click(screen.getByRole('button', { name: /Call / }))
    expect(screen.getByText('Ringing…')).toBeTruthy()
    act(() => { vi.advanceTimersByTime(1800) })
    expect(screen.getByText(/Connected · 0:00/)).toBeTruthy()
    act(() => { vi.advanceTimersByTime(5000) })
    expect(screen.getByText(/Connected · 0:05/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'End call' }))
    expect(screen.getByText(/Record the outcome/)).toBeTruthy()
    fireEvent.change(screen.getByPlaceholderText(/What was discussed/), { target: { value: 'Wants a demo next week' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save call' }))
    expect(screen.getByText(/Call saved to/)).toBeTruthy()
    expect(screen.getAllByRole('row').length).toBeGreaterThan(before)
  })

  it('saving needs a note', () => {
    vi.useFakeTimers()
    render(<CRMProvider initialSession={{ id: 'u3', name: 'Arun Kumar', role: 'Sales Executive', email: 'arun@abceducation.in' }}>
      <MemoryRouter initialEntries={['/se/calls']}><App /></MemoryRouter></CRMProvider>)
    fireEvent.click(screen.getByRole('button', { name: /Call / }))
    act(() => { vi.advanceTimersByTime(1800) })
    fireEvent.click(screen.getByRole('button', { name: 'End call' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save call' }))
    expect(screen.getByText(/Add a short note/)).toBeTruthy()
  })
})
