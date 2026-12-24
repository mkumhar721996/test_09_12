import { describe, it, expect } from 'vitest'
import { fetchMarketData, fetchSipPlan, formatChange, series } from './marketData'

describe('fetchSipPlan', () => {
  it('resolves the design sample SIP plan', async () => {
    const plan = await fetchSipPlan()
    expect(plan.value).toHaveLength(13)
    expect(plan.value[12]).toBe(6842)
    expect(plan.invested[12]).toBe(6250)
    expect(plan.instalments).toHaveLength(3)
  })
})

describe('marketData', () => {
  it('resolves the design sample records', async () => {
    const data = await fetchMarketData()
    expect(data.stocks.map((s) => s.sym)).toEqual([
      'AAPL', 'MSFT', 'NVDA', 'TSLA', 'AMZN', 'GOOGL', 'META', 'JPM', 'V', 'NFLX',
    ])
    expect(data.indices).toHaveLength(3)
    expect(data.indices[0].value).toBe('5,482.10')
    expect(data.ranges['1Y']).toBe(52)
  })

  it('formats change with a true minus sign', () => {
    expect(formatChange(-2.1)).toBe('−2.1%')
    expect(formatChange(1.2)).toBe('+1.2%')
  })

  it('builds a series of n points ending at the price', async () => {
    const { stocks } = await fetchMarketData()
    const s = series(stocks[0], 52)
    expect(s).toHaveLength(52)
    expect(s[51]).toBe(stocks[0].price)
  })
})
