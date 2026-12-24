export type Stock = { sym: string; name: string; price: number; change: number; volume: string }
export type Index = { name: string; value: string; change: number }
export type RangeKey = '1D' | '1W' | '1M' | '1Y'
export type MarketData = { indices: Index[]; stocks: Stock[]; ranges: Record<RangeKey, number> }

export const sampleData: MarketData = {
  indices: [
    { name: 'S&P 500', value: '5,482.10', change: 0.82 },
    { name: 'NASDAQ Composite', value: '17,905.37', change: 1.14 },
    { name: 'Dow Jones', value: '38,912.44', change: -0.21 },
  ],
  stocks: [
    { sym: 'AAPL', name: 'Apple Inc.', price: 212.45, change: 1.2, volume: '48.3M' },
    { sym: 'MSFT', name: 'Microsoft Corp.', price: 431.07, change: 0.6, volume: '21.9M' },
    { sym: 'NVDA', name: 'NVIDIA Corp.', price: 118.9, change: -0.4, volume: '312.0M' },
    { sym: 'TSLA', name: 'Tesla Inc.', price: 247.31, change: -2.1, volume: '96.5M' },
    { sym: 'AMZN', name: 'Amazon.com Inc.', price: 198.62, change: 0.9, volume: '39.7M' },
    { sym: 'GOOGL', name: 'Alphabet Inc.', price: 176.34, change: 0.3, volume: '24.1M' },
    { sym: 'META', name: 'Meta Platforms Inc.', price: 582.9, change: 1.6, volume: '14.8M' },
    { sym: 'JPM', name: 'JPMorgan Chase & Co.', price: 241.05, change: -0.7, volume: '9.2M' },
    { sym: 'V', name: 'Visa Inc.', price: 312.48, change: 0.2, volume: '6.4M' },
    { sym: 'NFLX', name: 'Netflix Inc.', price: 934.15, change: -1.3, volume: '3.1M' },
  ],
  ranges: { '1D': 24, '1W': 35, '1M': 30, '1Y': 52 },
}

export const news = [
  'Tech stocks lead the late-day rally',
  'Treasury yields ease ahead of the rate decision',
  'Oil prices close slightly lower',
]

export const ipos = [
  { sym: 'NWE', name: 'Northwind Energy', detail: 'Jan 14, $18–$20' },
  { sym: 'LMH', name: 'Lumen Health', detail: 'Jan 21, $24–$27' },
]

export const sipText = 'Monthly SIP in Index Growth Fund. Next debit Jan 5.'

// The single seam a later story can point at the HR Payroll API.
export const fetchMarketData = (): Promise<MarketData> => Promise.resolve(sampleData)

export type SipPlan = {
  fund: string
  monthly: number
  nextDebit: string
  invested: number[]
  value: number[]
  instalments: { date: string; amount: number; units: number; status: 'Paid' }[]
}

export const sipPlan: SipPlan = {
  fund: 'Index Growth Fund',
  monthly: 500,
  nextDebit: 'Jan 5',
  invested: [500, 1000, 1500, 2000, 2500, 3000, 3500, 4000, 4500, 5000, 5500, 6000, 6250],
  value: [498, 1010, 1535, 2041, 2580, 3069, 3640, 4112, 4731, 5180, 5902, 6480, 6842],
  instalments: [
    { date: 'Dec 5', amount: 500, units: 3.12, status: 'Paid' },
    { date: 'Nov 5', amount: 500, units: 3.25, status: 'Paid' },
    { date: 'Oct 5', amount: 500, units: 3.08, status: 'Paid' },
  ],
}

// Same static-sample seam as fetchMarketData.
export const fetchSipPlan = (): Promise<SipPlan> => Promise.resolve(sipPlan)

export const formatChange = (n: number): string => `${n >= 0 ? '+' : '−'}${Math.abs(n).toFixed(1)}%`

export const series = (stock: Stock, n: number): number[] => {
  let seed = 0
  for (let i = 0; i < stock.sym.length; i++) seed += stock.sym.charCodeAt(i) * (i + 3)
  const end = stock.price
  const start = end / (1 + stock.change / 100)
  const out: number[] = []
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) : 1
    const wobble = Math.sin(seed + i * 1.7) * 0.012 + Math.sin(seed * 0.3 + i * 0.6) * 0.008
    out.push(+((start + (end - start) * t) * (1 + wobble * (1 - t * 0.6))).toFixed(2))
  }
  out[n - 1] = end
  return out
}
