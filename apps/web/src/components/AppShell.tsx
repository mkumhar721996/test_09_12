import type { ReactNode } from 'react'
import UserMenu from './UserMenu'

export interface ShellUser {
  name: string
  signOut: () => void
}

export default function AppShell({
  user,
  onHome,
  children,
}: {
  user: ShellUser
  onHome: () => void
  children: ReactNode
}) {
  return (
    <>
      <header className="top-bar" aria-label="Application">
        <button className="logo" type="button" aria-label="Product, back to Organizations" onClick={onHome}>
          <span className="logo-mark" aria-hidden="true">
            P
          </span>
          <span>Product</span>
        </button>
        <div className="top-spacer" />
        <UserMenu name={user.name} onSignOut={user.signOut} />
      </header>
      <main className="content">{children}</main>
    </>
  )
}
