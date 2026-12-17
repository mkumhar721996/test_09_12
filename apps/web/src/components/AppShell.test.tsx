import { render, screen, within, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import AppShell from './AppShell'

function setup() {
  const onHome = vi.fn()
  const signOut = vi.fn()
  render(
    <AppShell user={{ name: 'Manoj Kumhar', signOut }} onHome={onHome}>
      <h1>Content</h1>
    </AppShell>,
  )
  return { onHome, signOut }
}

describe('AppShell', () => {
  it('the logo goes home (AC6)', () => {
    const { onHome } = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Product, back to Organizations' }))
    expect(onHome).toHaveBeenCalledTimes(1)
  })

  it('the user menu holds only Sign out (AC7)', () => {
    const { signOut } = setup()
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'User menu' }))
    const items = within(screen.getByRole('menu')).getAllByRole('menuitem')
    expect(items.map((i) => i.textContent)).toEqual(['Sign out'])
    fireEvent.click(items[0])
    expect(signOut).toHaveBeenCalledTimes(1)
  })
})
