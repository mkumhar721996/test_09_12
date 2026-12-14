import { formatChange, ipos, news, sipText, type Stock } from '../marketData'

type Props = { stocks: Stock[]; onSipDetail: () => void }

function MoverList({ title, stocks }: { title: string; stocks: Stock[] }) {
  return (
    <section className="card stack-sm">
      <h2 className="text-lg">{title}</h2>
      <div className="panel-list">
        {stocks.map((s) => (
          <div className="list-row" key={s.sym}>
            <span>
              <span className="symbol">{s.sym}</span> {s.name}
            </span>
            <span className={s.change >= 0 ? 'gain' : 'loss'}>{formatChange(s.change)}</span>
          </div>
        ))}
      </div>
    </section>
  )
}

export default function SidePanels({ stocks, onSipDetail }: Props) {
  const byChange = [...stocks].sort((a, b) => b.change - a.change)
  return (
    <>
      <section className="card stack-sm">
        <h2 className="text-lg">Market news</h2>
        <ul className="news-list">
          {news.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      </section>
      <MoverList title="Top gainers" stocks={byChange.slice(0, 3)} />
      <MoverList title="Top losers" stocks={byChange.slice(-3).reverse()} />
      <section className="card stack-sm">
        <h2 className="text-lg">Upcoming IPOs</h2>
        <div className="panel-list">
          {ipos.map((i) => (
            <div className="list-row" key={i.sym}>
              <span>
                <span className="symbol">{i.sym}</span> {i.name}
              </span>
              <span className="text-muted text-sm">{i.detail}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="card stack-sm">
        <h2 className="text-lg">Your SIP plans</h2>
        <p className="text-muted text-sm">{sipText}</p>
        <button className="btn btn-secondary" type="button" onClick={onSipDetail}>
          View SIP detail
        </button>
      </section>
    </>
  )
}
