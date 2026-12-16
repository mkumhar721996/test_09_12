import { AuthProvider, useAuth } from './auth/AuthContext'
import type { AuthClient } from './auth/authClient'
import SignInPage from './auth/SignInPage'
import OrganizationsPage from './organizations/OrganizationsPage'
import AppShell from './shell/AppShell'

function Routes() {
  const { status, session, signOut } = useAuth()
  // Every role lands on the Organizations list; the API decides which organizations it holds.
  if (status === 'signed-in' && session) {
    return (
      <AppShell session={session} onSignOut={() => void signOut()}>
        <OrganizationsPage accessToken={session.accessToken} />
      </AppShell>
    )
  }
  return <SignInPage />
}

export default function App({ client }: { client: AuthClient }) {
  return (
    <AuthProvider client={client}>
      <Routes />
    </AuthProvider>
  )
}
