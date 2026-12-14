import { useState } from 'react'
import { formatChange, type Stock } from '../marketData'

type Filter = 'all' | 'increase' | 'decrease'
type SortKey = 'price' | 'change'
type Sort = { key: SortKey; dir: 'up' | 'down' } | null

const filters: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'increase', label: 'Increase' },
  { id: 'decrease', label: 'Decrease' },
]

type Props = { stocks: Stock[]; selected: string; onSelect: (sym: string) => void }

export default function Watchlist({ stocks, selected, onSelect }: Props) {
  const [filter, setFilter] = useState<Filter>('all')
  const [sort, setSort] = useState<Sort>(null)

  const shown = stocks
    .filter((s) => filter === 'all' || (filter === 'increase' ? s.change >= 0 : s.change < 0))
    .sort((a, b) => (sort ? (a[sort.key] - b[sort.key]) * (sort.dir === 'up' ? 1 : -1) : 0))

  const sortButtons = (key: SortKey) =>
    (['up', 'down'] as const).map((dir) => (
      <button
        key={dir}
        className="btn btn-ghost btn-sm"
        type="button"
        aria-pressed={sort?.key === key && sort.dir === dir}
        aria-label={`Sort ${key} ${dir}`}
        onClick={() => setSort({ key, dir })}
      >
        {dir === 'up' ? '▲' : '▼'}
      </button>
    ))

  const ariaSort = (key: SortKey) =>
    sort?.key === key ? (sort.dir === 'up' ? 'ascending' : 'descending') : 'none'

  return (
    <section className="stack-sm" aria-labelledby="watchlist-h">
      <div className="cluster cluster-between">
        <h2 id="watchlist-h" className="text-xl">
          Watchlist
        </h2>
        <div className="cluster" role="group" aria-label="Filter watchlist">
          {filters.map((f) => (
            <button
              key={f.id}
              className="chip"
              type="button"
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>
      <div className="table-wrap">
        <table className="table" id="watchlist" aria-label="Watchlist with price, change and volume">
          <thead>
            <tr>
              <th scope="col">Symbol</th>
              <th scope="col">Company</th>
              <th scope="col" aria-sort={ariaSort('price')}>
                <span className="sort-pair">Price{sortButtons('price')}</span>
              </th>
              <th scope="col" aria-sort={ariaSort('change')}>
                <span className="sort-pair">Change{sortButtons('change')}</span>
              </th>
              <th scope="col" className="num">
                Volume
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.map((s) => (
              <tr
                key={s.sym}
                tabIndex={0}
                aria-selected={s.sym === selected}
                onClick={() => onSelect(s.sym)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onSelect(s.sym)
                  }
                }}
              >
                <td className="symbol">{s.sym}</td>
                <td>{s.name}</td>
                <td className="num">{s.price.toFixed(2)}</td>
                <td className={s.change >= 0 ? 'gain' : 'loss'}>{formatChange(s.change)}</td>
                <td className="num">{s.volume}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-muted" aria-live="polite">
        Showing {shown.length} of {stocks.length} stocks. Select a row to see its price chart.
      </p>
    </section>
  )
}
