import { useEffect, useState } from 'react'
import DefectDetailPage from './defects/DefectDetailPage'
import DefectEditPage from './defects/DefectEditPage'

const DEFECT_ROUTE = /^#\/defects\/([^/]+)(\/edit)?$/
const TOAST_MS = 4000

function safeDecode(value: string): string | undefined {
  try {
    return decodeURIComponent(value)
  } catch {
    return undefined
  }
}

export default function App() {
  const [hash, setHash] = useState(window.location.hash)
  const [toast, setToast] = useState<string>()

  useEffect(() => {
    const onChange = () => setHash(window.location.hash)
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(undefined), TOAST_MS)
    return () => clearTimeout(timer)
  }, [toast])

  const match = DEFECT_ROUTE.exec(hash)
  const id = match ? safeDecode(match[1]) : undefined
  if (match && id !== undefined) {
    if (match[2]) {
      return (
        <DefectEditPage
          key={id}
          id={id}
          onSaved={(message) => {
            setToast(message)
            window.location.hash = `#/defects/${id}`
            setHash(window.location.hash)
          }}
        />
      )
    }
    return <DefectDetailPage key={id} id={id} toast={toast} />
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50">
      <h1 className="text-3xl font-bold text-slate-900">Web App</h1>
    </main>
  )
}
