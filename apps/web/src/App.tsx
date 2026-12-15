import { useCallback, useState } from 'react'
import AccountsPlaceholder from './accounts/AccountsPlaceholder'
import SignInPage from './signin/SignInPage'

const ACCOUNTS_PATH = '/accounts'

export default function App() {
  const [path, setPath] = useState(window.location.pathname)

  const openAccounts = useCallback(() => {
    window.history.pushState({}, '', ACCOUNTS_PATH)
    setPath(ACCOUNTS_PATH)
  }, [])

  if (path === ACCOUNTS_PATH) return <AccountsPlaceholder />
  return <SignInPage onSignedIn={openAccounts} />
}
