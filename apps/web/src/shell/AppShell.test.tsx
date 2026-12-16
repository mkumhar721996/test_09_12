import { fireEvent, render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import AppShell from './AppShell'
import { session } from '../test-utils'

describe('AppShell', () => {
  it('shows one Organizations nav item, the name, the role badge and children', () => {
    render(
      <AppShell session={session} onSignOut={() => {}}>
        <h1>Content</h1>
      </AppShell>,
    )
    const nav = screen.getByLabelText('Main')
    const links = nav.querySelectorAll('.app-nav-item')
    expect(links).toHaveLength(1)
    expect(links[0]).toHaveTextContent('Organizations')
    expect(links[0]).toHaveAttribute('aria-current', 'page')
    expect(screen.getByText('Maya Okafor')).toBeInTheDocument()
    expect(screen.getByText('Org Admin')).toHaveClass('badge')
    expect(screen.getByRole('heading', { name: 'Content' })).toBeInTheDocument()
  })

  it('signs out', () => {
    const onSignOut = vi.fn()
    render(<AppShell session={session} onSignOut={onSignOut}>x</AppShell>)
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(onSignOut).toHaveBeenCalledOnce()
  })

  it('toggles the navigation from the Menu button', () => {
    render(<AppShell session={session} onSignOut={() => {}}>x</AppShell>)
    const menu = screen.getByRole('button', { name: 'Menu' })
    expect(menu).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(menu)
    expect(menu).toHaveAttribute('aria-expanded', 'true')
  })
})
