export function LoadingState() {
  return (
    <div className="stack-lg" aria-busy="true">
      <div className="grid-auto">
        <div className="skeleton tile-skeleton" />
        <div className="skeleton tile-skeleton" />
        <div className="skeleton tile-skeleton" />
      </div>
      <div className="stack-sm" role="status" aria-label="Loading market data">
        <span className="text-sm text-muted">Loading market data</span>
        <div className="skeleton row-skeleton" />
        <div className="skeleton row-skeleton" />
        <div className="skeleton row-skeleton" />
        <div className="skeleton row-skeleton" />
      </div>
    </div>
  )
}

export function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="empty-state card">
      <h2 className="text-xl">Your watchlist is empty</h2>
      <p>
        Stocks you follow appear here with their price and daily change. Search for a symbol to start following it.
      </p>
      <button className="btn btn-primary" type="button" onClick={onAdd}>
        Add a stock
      </button>
    </div>
  )
}

export function ErrorState({ onRetry, retrying }: { onRetry: () => void; retrying: boolean }) {
  return (
    <>
      <div className="alert alert-danger" role="alert">
        <div className="stack-sm">
          <strong>Market data could not be loaded</strong>
          <span>We could not reach the price feed. Your watchlist is safe. Try again in a moment.</span>
        </div>
      </div>
      <div>
        <button className="btn btn-primary" type="button" disabled={retrying} onClick={onRetry}>
          {retrying ? 'Trying again…' : 'Try again'}
        </button>
      </div>
    </>
  )
}
