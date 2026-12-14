import { render, screen, within } from '@testing-library/react'
import { fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import Dashboard from './Dashboard'
import { fetchMarketData, sampleData, type MarketData } from '../marketData'

const charts = vi.hoisted(() => ({ data: [] as number[][] }))
vi.mock('chart.js', () => {
  class Chart {
    static register() {}
    constructor(_c: unknown, config: { data: { datasets: { data: number[] }[] } }) {
      charts.data.push(config.data.datasets[0].data)
    }
    destroy() {}
  }
  const stub = class {}
  return { Chart, LineController: stub, LineElement: stub, PointElement: stub, LinearScale: stub, CategoryScale: stub, Filler: stub }
})

const lastChartData = () => charts.data[charts.data.length - 1]

const renderDash = async (load: () => Promise<MarketData> = fetchMarketData) => {
  const utils = render(<Dashboard loadMarketData={load} />)
  await screen.findByRole('table')
  return utils
}
const symbols = () =>
  within(screen.getByRole('table'))
    .getAllByRole('row')
    .slice(1)
    .map((r) => r.querySelector('td')!.textContent)
const column = (i: number) =>
  within(screen.getByRole('table'))
    .getAllByRole('row')
    .slice(1)
    .map((r) => parseFloat(r.querySelectorAll('td')[i].textContent!.replace('−', '-')))

describe('Dashboard', () => {
  it('AC1 heading in every state', async () => {
    await renderDash()
    expect(screen.getByRole('heading', { level: 1, name: 'Stock market dashboard' })).toBeInTheDocument()
  })

  it('AC1 heading in loading, empty and error states', async () => {
    const a = render(<Dashboard loadMarketData={() => new Promise(() => {})} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Stock market dashboard' })).toBeInTheDocument()
    a.unmount()
    const b = render(<Dashboard loadMarketData={() => Promise.resolve({ ...sampleData, stocks: [] })} />)
    expect(await screen.findByRole('heading', { level: 1, name: 'Stock market dashboard' })).toBeInTheDocument()
    b.unmount()
    render(<Dashboard loadMarketData={() => Promise.reject(new Error('feed'))} />)
    await screen.findByText('Market data could not be loaded')
    expect(screen.getByRole('heading', { level: 1, name: 'Stock market dashboard' })).toBeInTheDocument()
  })

  it('AC2 ten rows', async () => {
    await renderDash()
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(11)
    expect(symbols()).toEqual(['AAPL', 'MSFT', 'NVDA', 'TSLA', 'AMZN', 'GOOGL', 'META', 'JPM', 'V', 'NFLX'])
  })

  it('AC3 Increase filter', async () => {
    await renderDash()
    fireEvent.click(screen.getByRole('button', { name: 'Increase' }))
    expect(symbols()).toEqual(['AAPL', 'MSFT', 'AMZN', 'GOOGL', 'META', 'V'])
    expect(column(3).every((c) => c >= 0)).toBe(true)
  })

  it('AC4 Decrease filter', async () => {
    await renderDash()
    fireEvent.click(screen.getByRole('button', { name: 'Decrease' }))
    expect(symbols()).toEqual(['NVDA', 'TSLA', 'JPM', 'NFLX'])
    expect(column(3).every((c) => c < 0)).toBe(true)
  })

  it('AC5 and AC6 price sort', async () => {
    await renderDash()
    fireEvent.click(screen.getByRole('button', { name: 'Sort price up' }))
    const asc = column(2)
    expect(asc).toEqual([...asc].sort((a, b) => a - b))
    expect(symbols()[0]).toBe('NVDA')
    fireEvent.click(screen.getByRole('button', { name: 'Sort price down' }))
    const desc = column(2)
    expect(desc).toEqual([...desc].sort((a, b) => b - a))
    expect(symbols()[0]).toBe('NFLX')
  })

  it('AC7 and AC8 change sort', async () => {
    await renderDash()
    fireEvent.click(screen.getByRole('button', { name: 'Sort change up' }))
    expect(symbols()[0]).toBe('TSLA')
    expect(symbols()[9]).toBe('META')
    expect(screen.getByRole('columnheader', { name: /Change/ })).toHaveAttribute('aria-sort', 'ascending')
    fireEvent.click(screen.getByRole('button', { name: 'Sort change down' }))
    expect(symbols()[0]).toBe('META')
  })

  it('AC9 selection shows symbol and company', async () => {
    await renderDash()
    fireEvent.click(screen.getByRole('row', { name: /MSFT/ }))
    expect(screen.getByRole('heading', { name: 'MSFT · Microsoft Corp.' })).toBeInTheDocument()
    expect(screen.getByRole('row', { name: /MSFT/ })).toHaveAttribute('aria-selected', 'true')
  })

  it('AC10 and AC11 change badge', async () => {
    await renderDash()
    expect(screen.getByText('+1.2%', { selector: '.badge' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('row', { name: /TSLA/ }))
    expect(screen.getByText('−2.1%', { selector: '.badge' })).toBeInTheDocument()
  })

  it('AC12 range point counts', async () => {
    await renderDash()
    expect(lastChartData()).toHaveLength(24)
    fireEvent.click(screen.getByRole('button', { name: '1Y' }))
    expect(screen.getByText('52 data points')).toBeInTheDocument()
    expect(lastChartData()).toHaveLength(52)
  })

  it('AC13 and AC14 add stock', async () => {
    await renderDash()
    fireEvent.click(screen.getByRole('button', { name: 'Add stock' }))
    expect(screen.getByRole('status')).toHaveTextContent('Type a symbol in the search box to add it to your watchlist')
    expect(screen.getByRole('searchbox', { name: 'Search symbol' })).toHaveFocus()
  })

  it('AC15 and AC16 tiles and panels', async () => {
    await renderDash()
    expect(document.querySelectorAll('.stat')).toHaveLength(3)
    const titles = Array.from(document.querySelectorAll('.dash-body .stack > section.card h2')).map((h) => h.textContent)
    expect(titles.slice(1)).toEqual(['Market news', 'Top gainers', 'Top losers', 'Upcoming IPOs', 'Your SIP plans'])
  })

  it('AC17 sample data', async () => {
    await renderDash()
    for (const v of ['5,482.10', '17,905.37', '38,912.44', '934.15']) expect(screen.getByText(v)).toBeInTheDocument()
    expect(screen.getAllByText('212.45').length).toBeGreaterThan(0)
  })

  it('AC18 empty watchlist', async () => {
    render(<Dashboard loadMarketData={() => Promise.resolve({ ...sampleData, stocks: [] })} />)
    expect(await screen.findByText('Your watchlist is empty')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Add a stock' }))
    expect(screen.getByRole('searchbox', { name: 'Search symbol' })).toHaveFocus()
  })

  it('AC19 loading', () => {
    const { container } = render(<Dashboard loadMarketData={() => new Promise(() => {})} />)
    expect(screen.getByRole('status', { name: 'Loading market data' })).toBeInTheDocument()
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull()
  })

  it('AC20 error', async () => {
    render(<Dashboard loadMarketData={() => Promise.reject(new Error('feed'))} />)
    expect(await screen.findByText('Market data could not be loaded')).toBeInTheDocument()
  })

  it('AC21 retry', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('x')).mockResolvedValue(sampleData)
    render(<Dashboard loadMarketData={load} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('table')).toBeInTheDocument()
    expect(load).toHaveBeenCalledTimes(2)
  })

  it('AC22 SIP detail changes nothing but a toast', async () => {
    const { container } = await renderDash()
    const href = window.location.href
    const rows = symbols()
    fireEvent.click(screen.getByRole('button', { name: 'View SIP detail' }))
    expect(screen.getByText('SIP detail is not part of this dashboard yet')).toBeInTheDocument()
    expect(symbols()).toEqual(rows)
    expect(screen.getByRole('heading', { name: 'AAPL · Apple Inc.' })).toBeInTheDocument()
    expect(window.location.href).toBe(href)
    container.querySelector('[data-toast]')?.remove()
  })

  it('AC23 typing in search leaves rows alone', async () => {
    await renderDash()
    const before = symbols()
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search symbol' }), { target: { value: 'zzz' } })
    expect(symbols()).toEqual(before)
  })
})
