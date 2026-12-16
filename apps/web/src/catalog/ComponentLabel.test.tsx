import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ComponentLabel } from './ComponentLabel'

describe('ComponentLabel', () => {
  it('AC15 shows an archived component with an Archived badge', () => {
    render(<ComponentLabel projectName="Payroll Worker" componentName="Legacy export" archived />)
    expect(screen.getByText(/Payroll Worker \/ Legacy export/)).toBeInTheDocument()
    expect(screen.getByText('Archived')).toHaveClass('badge')
  })

  it('shows no badge for an active component', () => {
    render(<ComponentLabel projectName="Web App" componentName="Login" archived={false} />)
    expect(screen.getByText('Web App / Login')).toBeInTheDocument()
    expect(screen.queryByText('Archived')).toBeNull()
  })
})
