import { useState } from 'react'
import type { ReactNode } from 'react'
import type { Role, Session } from '../auth/authClient'

const ROLE_LABELS: Record<Role, string> = {
  wfc_admin: 'WFC Admin',
  fundraising_consultant: 'Fundraising Consultant',
  org_admin: 'Org Admin',
  org_staff: 'Org Staff',
}

interface Props {
  session: Session
  onSignOut: () => void
  children: ReactNode
}

export default function AppShell({ session, onSignOut, children }: Props) {
  const [navOpen, setNavOpen] = useState(false)

  return (
    <div className="app-shell" data-shell="sidebar">
      <svg aria-hidden="true" focusable="false" style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}>
        <symbol id="i-users" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="9" cy="8" r="3.5" />
          <path d="M2.5 20v-1c0-2.8 2.9-5 6.5-5s6.5 2.2 6.5 5v1z" />
          <path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18.5 14.5c1.8.7 3 2.1 3 4.5v1" />
        </symbol>
      </svg>
      <nav id="app-nav" className="app-nav" aria-label="Main" hidden={!navOpen}>
        <a className="app-brand" href="/">
          <span className="app-brand-mark" aria-hidden="true">
            P
          </span>
          <span>Product</span>
        </a>
        <a className="app-nav-item" href="/" aria-current="page" data-nav-key="organizations">
          <svg className="icon" aria-hidden="true">
            <use href="#i-users" />
          </svg>
          <span className="app-nav-label">Organizations</span>
        </a>
      </nav>
      <div className="app-main">
        <header className="app-header">
          <button
            className="btn btn-secondary app-menu"
            type="button"
            aria-controls="app-nav"
            aria-expanded={navOpen}
            onClick={() => setNavOpen((o) => !o)}
          >
            Menu
          </button>
          <div className="app-header-spacer" />
          <span>{session.name}</span>
          <span className="badge badge-primary">{ROLE_LABELS[session.role]}</span>
          <button className="btn btn-secondary" type="button" onClick={onSignOut}>
            Sign out
          </button>
        </header>
        <main className="app-content">{children}</main>
        <footer className="app-footer">Product name · Help · Privacy</footer>
      </div>
    </div>
  )
}
