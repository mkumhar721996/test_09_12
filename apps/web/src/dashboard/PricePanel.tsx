import { formatChange, type RangeKey, type Stock } from '../marketData'
import PriceChart from './PriceChart'

type Props = {
  stock: Stock
  ranges: Record<RangeKey, number>
  range: RangeKey
  onRange: (r: RangeKey) => void
}

export default function PricePanel({ stock, ranges, range, onRange }: Props) {
  const points = ranges[range]
  return (
    <section className="card stack-sm" aria-labelledby="price-h">
      <div className="cluster cluster-between">
        <h2 id="price-h" className="text-lg wrap">
          {stock.sym} · {stock.name}
        </h2>
        <span className={`badge ${stock.change >= 0 ? 'badge-success' : 'badge-danger'}`}>
          {formatChange(stock.change)}
        </span>
      </div>
      <div className="price-big">{stock.price.toFixed(2)}</div>
      <PriceChart stock={stock} range={range} points={points} />
      <div className="cluster" role="group" aria-label="Chart range">
        {(Object.keys(ranges) as RangeKey[]).map((r) => (
          <button key={r} className="chip" type="button" aria-pressed={r === range} onClick={() => onRange(r)}>
            {r}
          </button>
        ))}
      </div>
      <p className="text-sm text-muted" aria-live="polite">
        {points} data points
      </p>
    </section>
  )
}
