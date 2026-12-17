import { useState } from 'react'
import AppShell from './components/AppShell'
import OrganizationsPage from './pages/OrganizationsPage'
import { useSession } from './session'

export default function App() {
  const session = useSession()
  const [selectedId, setSelectedId] = useState<string | null>(null)

  return (
    <AppShell user={session} onHome={() => setSelectedId(null)}>
      <OrganizationsPage selectedId={selectedId} onSelect={setSelectedId} onClose={() => setSelectedId(null)} />
    </AppShell>
  )
}
