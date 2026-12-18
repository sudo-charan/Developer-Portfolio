// @vitest-environment jsdom
import './setup-dom.js'
import { describe, expect, it } from 'vitest'
import { render, screen, within, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Projects from '../src/pages/sections/Projects.jsx'
import Skills from '../src/pages/sections/Skills.jsx'
import Certificates from '../src/pages/sections/Certificates.jsx'

describe('public portfolio project cards', () => {
  const projects = [
    { id: 'p1', name: 'Featured app', featured: true, tags: 'React, Python', description: 'Featured description', github: 'https://example.com/source', demo: 'https://example.com/demo', image: 'https://example.com/image.png' },
    { id: 'p2', name: 'Other app', tags: 'Java', description: 'Other description' },
  ]
  it('filters all projects without losing source and live links', async () => {
    const user = userEvent.setup()
    render(<Projects projects={projects} />)
    const article = screen.getByRole('heading', { name: 'Featured app' }).closest('article')
    expect(within(article).getByRole('link', { name: 'Source code' })).toHaveAttribute('href', projects[0].github)
    expect(within(article).getByRole('link', { name: 'Live demo' })).toHaveAttribute('href', projects[0].demo)
    await user.click(screen.getByRole('button', { name: 'Java' }))
    expect(screen.queryByRole('heading', { name: 'Featured app' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Other app' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'All projects' }))
    expect(screen.getByRole('heading', { name: 'Featured app' })).toBeInTheDocument()
  })
  it('handles loading and failed media', () => {
    const { rerender } = render(<Projects loading />)
    expect(screen.getByRole('status', { name: 'Loading projects' })).toBeInTheDocument()
    rerender(<Projects projects={projects} />)
    const image = screen.getByRole('img', { name: 'Featured app' })
    fireEvent.error(image)
    expect(screen.queryByRole('img', { name: 'Featured app' })).not.toBeInTheDocument()
  })
})

describe('public portfolio skills and credentials', () => {
  it('keeps custom skill groups and all skills visible', () => {
    render(<Skills skills={[{ id: 's1', group: 'Custom', name: 'Linux' }, { id: 's2', name: 'Git' }]} />)
    expect(screen.getByRole('heading', { name: 'Custom' })).toBeInTheDocument()
    expect(screen.getByText('Linux')).toBeInTheDocument()
    expect(screen.getByText('Git')).toBeInTheDocument()
  })
  it('preserves certificate filters, navigation, and credential links', async () => {
    const user = userEvent.setup()
    render(<Certificates certificates={[
      { id: 'c1', name: 'Web basics', category: 'Full stack', verifyUrl: 'https://example.com/cert' },
      { id: 'c2', name: 'Network basics', category: 'Networking' },
    ]} />)
    expect(screen.getByRole('link', { name: 'View certificate Web basics' })).toHaveAttribute('href', 'https://example.com/cert')
    await user.click(screen.getByRole('button', { name: 'Next certificate' }))
    expect(screen.getByRole('heading', { name: 'Network basics' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Filter Full-Stack certificates' }))
    expect(screen.getByRole('heading', { name: 'Web basics' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Next certificate' })).toBeDisabled()
  })
})
