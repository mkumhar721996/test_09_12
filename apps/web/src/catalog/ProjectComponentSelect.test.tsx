import { render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ProjectComponentSelect } from './ProjectComponentSelect'

const respond = (body: unknown) =>
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status: 200 })))

afterEach(() => vi.unstubAllGlobals())

describe('ProjectComponentSelect', () => {
  it('AC7 offers the component inside its project group', async () => {
    respond([{ id: 'p1', name: 'Web App', components: [{ id: 'c1', name: 'Login' }] }])
    render(<ProjectComponentSelect id="comp" value="" onChange={() => {}} />)
    const group = await screen.findByRole('group', { name: 'Web App' })
    expect(within(group).getByRole('option', { name: 'Login' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Choose a project / component' })).toBeInTheDocument()
    expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/\/catalog\/options$/), expect.anything())
  })

  it('AC14 offers only what the options endpoint returns', async () => {
    respond([{ id: 'p1', name: 'Web App', components: [{ id: 'c1', name: 'Login' }] }])
    render(<ProjectComponentSelect id="comp" value="" onChange={() => {}} />)
    await screen.findByRole('option', { name: 'Login' })
    expect(screen.queryByRole('option', { name: 'Legacy export' })).toBeNull()
  })

  it('says when there are no projects yet', async () => {
    respond([])
    render(<ProjectComponentSelect id="comp" value="" onChange={() => {}} />)
    expect(await screen.findByRole('option', { name: 'No projects available yet' })).toBeInTheDocument()
  })
})
