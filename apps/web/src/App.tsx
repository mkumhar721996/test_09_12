import MyDetailsPage from './my-details/MyDetailsPage'

export default function App() {
  if (window.location.pathname === '/me') return <MyDetailsPage />
  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50">
      <h1 className="text-3xl font-bold text-slate-900">Web App</h1>
    </main>
  )
}
