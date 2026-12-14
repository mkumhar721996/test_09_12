import { useEffect, useState } from 'react'
import DefectDetailPage from './defects/DefectDetailPage'
import DefectEditPage from './defects/DefectEditPage'

const DEFECT_ROUTE = /^#\/defects\/([^/]+)(\/edit)?$/

export default function App() {
  const [hash, setHash] = useState(window.location.hash)
  const [toast, setToast] = useState<string>()

  useEffect(() => {
    const onHashChange = () => setHash(window.location.hash)
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(undefined), 5000)
    return () => clearTimeout(timer)
  }, [toast])

  const route = DEFECT_ROUTE.exec(hash)
  if (route) {
    const id = decodeURIComponent(route[1])
    const detailHash = `#/defects/${encodeURIComponent(id)}`
    return (
      <main>
        {route[2] ? (
          <DefectEditPage
            id={id}
            onSaved={(saved) => {
              setToast(`Changes to ${saved.id} saved`)
              window.location.hash = detailHash
              setHash(detailHash)
            }}
            onCancel={() => {
              window.location.hash = detailHash
              setHash(detailHash)
            }}
          />
        ) : (
          <DefectDetailPage id={id} />
        )}
        {toast && (
          <div className="toast" role="status">
            <span>{toast}</span>
          </div>
        )}
      </main>
    )
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50">
      <h1 className="text-3xl font-bold text-slate-900">Web App</h1>
    </main>
  )
}
