import DefectCreatePage from './defects/DefectCreatePage'
import DefectDetailPage from './defects/DefectDetailPage'

const DEFECT_ROUTE = /^\/defects\/([^/]+)$/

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
  // Before DEFECT_ROUTE, which would read "new" as a defect id.
  if (window.location.pathname === '/defects/new') {
    return (
      <main className="app-content">
        <DefectCreatePage />
      </main>
    )
  }
  const match = DEFECT_ROUTE.exec(window.location.pathname)
  if (match) {
    return (
      <main className="app-content">
        <DefectDetailPage id={decodeSegment(match[1])} />
      </main>
    )
  }
  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50">
      <h1 className="text-3xl font-bold text-slate-900">Web App</h1>
    </main>
  )
}
