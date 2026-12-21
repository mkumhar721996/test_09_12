import { fireEvent, render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import SearchBox from './SearchBox'

describe('SearchBox', () => {
  it('AC13: reports every change as the user types, with no Enter needed', () => {
    const onChange = vi.fn()
    render(<SearchBox value="" onChange={onChange} />)
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search defects' }), { target: { value: 'Checkout' } })
    expect(onChange).toHaveBeenCalledWith('Checkout')
  })

  it('shows the value it is given and the placeholder', () => {
    render(<SearchBox value="DEF-1042" onChange={() => {}} />)
    const box = screen.getByRole('searchbox', { name: 'Search defects' })
    expect(box).toHaveValue('DEF-1042')
    expect(box).toHaveAttribute('placeholder', 'Search by ID, title or description')
  })
})
