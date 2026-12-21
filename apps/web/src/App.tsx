import { useEffect, useState } from 'react'
import DefectDetailPage from './defects/DefectDetailPage'

const DEFECT_ROUTE = /^\/defects\/([^/]+)(\/edit)?$/

// A malformed percent-escape must not crash the app; fall back to the raw segment
// so the page shows its not-found state.
function decodeSegment(segment: string): string {
  try {
    return decodeURIComponent(segment)
  } catch {
    return segment
  }
}

export default function App() {
  const [path, setPath] = useState(window.location.pathname)

  useEffect(() => {
    const onChange = () => setPath(window.location.pathname)
    window.addEventListener('popstate', onChange)
    return () => window.removeEventListener('popstate', onChange)
  }, [])

  const match = DEFECT_ROUTE.exec(path)
  if (match) {
    // `/defects/:id/edit` is the same page, opened already in edit mode.
    return (
      <main className="app-content">
        <DefectDetailPage id={decodeSegment(match[1])} initialMode={match[2] ? 'edit' : 'view'} />
      </main>
    )
  }
  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50">
      <h1 className="text-3xl font-bold text-slate-900">Web App</h1>
    </main>
  )
}
