import { useEffect, useState } from 'react'
import DefectDetailPage from './defects/DefectDetailPage'
import DefectEditPage from './defects/DefectEditPage'
import { navigate } from './navigate'
import TripItineraryPage from './trips/TripItineraryPage'
import TripsPage from './trips/TripsPage'

const DEFECT_ROUTE = /^\/defects\/([^/]+)(\/edit)?$/
const TRIP_ROUTE = /^\/trips(?:\/([^/]+))?\/?$/
const TOAST_MS = 4000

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
  const [toast, setToast] = useState<string>()

  useEffect(() => {
    const onChange = () => setPath(window.location.pathname)
    window.addEventListener('popstate', onChange)
    return () => window.removeEventListener('popstate', onChange)
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(undefined), TOAST_MS)
    return () => clearTimeout(timer)
  }, [toast])

  const match = DEFECT_ROUTE.exec(path)
  if (match) {
    const id = decodeSegment(match[1])
    if (match[2]) {
      return (
        <main className="app-content">
          <DefectEditPage
            key={id}
            id={id}
            onSaved={(message) => {
              setToast(message)
              navigate(`/defects/${encodeURIComponent(id)}`)
            }}
          />
        </main>
      )
    }
    return (
      <main className="app-content">
        <DefectDetailPage id={id} toast={toast} />
      </main>
    )
  }
  const tripMatch = TRIP_ROUTE.exec(path)
  if (tripMatch) {
    const tripId = tripMatch[1]
    return (
      <main className="app-content">
        {tripId ? <TripItineraryPage key={tripId} id={decodeSegment(tripId)} /> : <TripsPage />}
      </main>
    )
  }
  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50">
      <h1 className="text-3xl font-bold text-slate-900">Web App</h1>
    </main>
  )
}
