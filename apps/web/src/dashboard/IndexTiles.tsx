import type { Index } from '../marketData'

export default function IndexTiles({ indices }: { indices: Index[] }) {
  return (
    <div className="grid-auto">
      {indices.map((i) => {
        const up = i.change >= 0
        return (
          <div className="card stat" key={i.name}>
            <span className="stat-label">{i.name}</span>
            <span className="stat-value">{i.value}</span>
            <span className={`stat-delta ${up ? 'gain' : 'loss'}`}>
              {up ? '+' : '−'}
              {Math.abs(i.change).toFixed(2)}% today
            </span>
          </div>
        )
      })}
    </div>
  )
}
