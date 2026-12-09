import { describe, it, expect } from 'vitest'
import { normalizeProject, normalizeSkill, normalizeExperience, normalizeEducation, normalizeCertificate, normalizeBlogPost, normalizePortfolioContext, validateContactMessage } from '../src/domain/portfolio.js'

describe('portfolio contracts', () => {
  it('normalizes malformed projects and preserves valid fields', () => {
    expect(normalizeProject({ name: 42, featured: 'yes', order: Infinity, github: ' ' }, 'p1')).toMatchObject({ id: 'p1', name: '', featured: undefined, order: undefined, github: undefined })
    expect(normalizeProject({ name: 'Demo', featured: true, order: 2, createdAt: { seconds: 10 } })).toMatchObject({ name: 'Demo', featured: true, order: 2, createdAt: { seconds: 10, nanoseconds: 0 } })
  })
  it('supports legacy skill and experience fields', () => {
    expect(normalizeSkill({ category: 'Frontend' }).group).toBe('Frontend')
    expect(normalizeExperience({ role: 'Developer' }).title).toBe('Developer')
  })
  it('normalizes education, certificates and draft posts', () => {
    expect(normalizeEducation(null, 'e').id).toBe('e')
    expect(normalizeCertificate({ issuer: 'Example' }).issuer).toBe('Example')
    expect(normalizeBlogPost({ readingTime: 3 })).toMatchObject({ status: 'draft', readingTime: 3 })
  })
  it('handles malformed context collections', () => {
    expect(normalizePortfolioContext({ projects: {}, skills: null, settings: false })).toMatchObject({ projects: [], skills: [], settings: null })
    expect(normalizePortfolioContext({ projects: [{ id: 'p', name: 'Demo' }] }).projects[0].name).toBe('Demo')
  })
})
describe('contact validation', () => {
  const valid = { name: 'Test', email: 'test@example.com', subject: 'Hello', message: 'Message' }
  it('accepts complete fields', () => expect(validateContactMessage(valid)).toBe(true))
  it.each([null, [], {}, { ...valid, message: ' ' }, { ...valid, email: 12 }])('rejects incomplete input %#', value => expect(validateContactMessage(value)).toBe(false))
})
