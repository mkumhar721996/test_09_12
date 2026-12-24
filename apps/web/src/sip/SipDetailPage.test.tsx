import { fireEvent, render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import SipDetailPage from './SipDetailPage'

const charts = vi.hoisted(() => ({ datasets: [] as { label: string; data: number[] }[][] }))
vi.mock('chart.js', () => {
  class Chart {
    static register() {}
    constructor(_c: unknown, config: { data: { datasets: { label: string; data: number[] }[] } }) {
      charts.datasets.push(config.data.datasets)
    }
    destroy() {}
  }
  const stub = class {}
  return { Chart, LineController: stub, LineElement: stub, PointElement: stub, LinearScale: stub, CategoryScale: stub, Filler: stub }
})

const renderSip = async () => {
  const utils = render(<SipDetailPage />)
  await screen.findByRole('table', { name: 'Past SIP instalments' })
  return utils
}

describe('SipDetailPage', () => {
  it('shows the title, stats and three past instalments', async () => {
    await renderSip()
    expect(screen.getByRole('heading', { level: 1, name: 'SIP detail' })).toBeInTheDocument()
    expect(screen.getByText('$6,250')).toBeInTheDocument()
    expect(screen.getByText('Current value $6,842 (+9.5%)')).toBeInTheDocument()
    expect(screen.getByRole('table', { name: 'Past SIP instalments' }).querySelectorAll('tbody tr')).toHaveLength(3)
  })

  it('draws two datasets of 13 points', async () => {
    await renderSip()
    const sets = charts.datasets[charts.datasets.length - 1]
    expect(sets.map((d) => d.data.length)).toEqual([13, 13])
  })

  it('Pause SIP toggles to Resume SIP', async () => {
    await renderSip()
    fireEvent.click(screen.getByRole('button', { name: 'Pause SIP' }))
    expect(screen.getByRole('button', { name: 'Resume SIP' })).toBeInTheDocument()
    expect(screen.getByText('Paused')).toBeInTheDocument()
  })

  it('Edit amount opens a dialog and rejects an amount below $25', async () => {
    await renderSip()
    fireEvent.click(screen.getByRole('button', { name: 'Edit amount' }))
    expect(screen.getByRole('dialog', { name: 'Edit monthly amount' })).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Monthly amount (USD)'), { target: { value: '10' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Enter an amount of at least $25.')
  })

  it('a valid amount updates the monthly amount and closes the dialog', async () => {
    await renderSip()
    fireEvent.click(screen.getByRole('button', { name: 'Edit amount' }))
    fireEvent.change(screen.getByLabelText('Monthly amount (USD)'), { target: { value: '750' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByText('$750')).toBeInTheDocument()
  })

  it('the Overview breadcrumb returns to /', async () => {
    window.history.pushState(null, '', '/sip')
    await renderSip()
    fireEvent.click(screen.getByRole('link', { name: 'Overview' }))
    expect(window.location.pathname).toBe('/')
  })
})
