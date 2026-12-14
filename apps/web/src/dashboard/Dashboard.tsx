import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchMarketData, type MarketData, type RangeKey } from '../marketData'
import Icon from './Icon'
import IndexTiles from './IndexTiles'
import PricePanel from './PricePanel'
import SidePanels from './SidePanels'
import Watchlist from './Watchlist'
import { EmptyState, ErrorState, LoadingState } from './states'

type Props = { loadMarketData?: () => Promise<MarketData> }
type Status = 'loading' | 'error' | 'ready'

export default function Dashboard({ loadMarketData = fetchMarketData }: Props) {
  const [status, setStatus] = useState<Status>('loading')
  const [retrying, setRetrying] = useState(false)
  const [data, setData] = useState<MarketData | null>(null)
  const [selected, setSelected] = useState('')
  const [range, setRange] = useState<RangeKey>('1D')
  const [notice, setNotice] = useState(false)
  const [toast, setToast] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)
  const loadRef = useRef(loadMarketData)
  loadRef.current = loadMarketData

  const load = useCallback(async () => {
    try {
      const d = await loadRef.current()
      setData(d)
      setSelected((cur) => (d.stocks.some((s) => s.sym === cur) ? cur : (d.stocks[0]?.sym ?? '')))
      setStatus('ready')
    } catch {
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 3000)
    return () => clearTimeout(t)
  }, [toast])

  const addStock = () => {
    setNotice(true)
    searchRef.current?.focus()
  }

  const retry = async () => {
    setRetrying(true)
    await load()
    setRetrying(false)
    setToast('Market data requested again')
  }

  const stock = data?.stocks.find((s) => s.sym === selected)

  return (
    <div className="page stack-lg">
      <div className="toolbar">
        <nav aria-label="Breadcrumb">
          <ol className="breadcrumb">
            <li>Overview</li>
            <li aria-current="page">Stock market dashboard</li>
          </ol>
        </nav>
        <span className="toolbar-spacer" />
        <div className="search-field">
          <Icon name="search" />
          <input
            ref={searchRef}
            className="input"
            type="search"
            placeholder="Search symbol"
            aria-label="Search symbol"
            autoComplete="off"
          />
        </div>
        <button className="btn btn-primary" type="button" onClick={addStock}>
          <Icon name="plus" />
          Add stock
        </button>
      </div>

      {notice && (
        <div className="alert alert-info" role="status">
          Type a symbol in the search box to add it to your watchlist
        </div>
      )}

      <div className="page-header">
        <div className="stack-sm">
          <h1 className="page-title">Stock market dashboard</h1>
          {status === 'ready' && stock && (
            <p className="text-muted text-sm">Last updated 4:00 PM ET. Prices may be delayed.</p>
          )}
        </div>
      </div>

      {status === 'loading' && <LoadingState />}
      {status === 'error' && <ErrorState onRetry={() => void retry()} retrying={retrying} />}
      {status === 'ready' && data && !stock && <EmptyState onAdd={addStock} />}
      {status === 'ready' && data && stock && (
        <div className="stack-lg">
          <IndexTiles indices={data.indices} />
          <div className="dash-body">
            <Watchlist stocks={data.stocks} selected={selected} onSelect={setSelected} />
            <div className="stack">
              <PricePanel stock={stock} ranges={data.ranges} range={range} onRange={setRange} />
              <SidePanels stocks={data.stocks} onSipDetail={() => setToast('SIP detail is not part of this dashboard yet')} />
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div data-toast role="status">
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}
