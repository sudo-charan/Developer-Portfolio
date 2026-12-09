import { beforeEach, describe, it, expect, vi } from 'vitest'
const sdk = vi.hoisted(() => ({
  collection: vi.fn(), doc: vi.fn(), getDoc: vi.fn(), getDocs: vi.fn(),
  query: vi.fn(), orderBy: vi.fn(), where: vi.fn(), addDoc: vi.fn(),
  serverTimestamp: vi.fn(),
}))
vi.mock('@firebase/firestore', () => sdk)
vi.mock('../src/firebase/config', () => ({ db: { test: true } }))
import { getProjects, getBlogPost, submitContactMessage } from '../src/firebase/services.js'
beforeEach(() => {
  vi.resetAllMocks()
  sdk.collection.mockReturnValue('collection')
  sdk.query.mockReturnValue('query')
  sdk.serverTimestamp.mockReturnValue('timestamp')
})
describe('Firebase service boundary', () => {
  it('normalizes and orders projects', async () => {
    sdk.getDocs.mockResolvedValue({ docs: [
      { id: 'b', data: () => ({ name: 'B', order: 2 }) },
      { id: 'a', data: () => ({ name: 'A', order: 1 }) },
    ] })
    expect((await getProjects()).map(p => p.id)).toEqual(['a', 'b'])
  })
  it('returns null for a missing blog post', async () => {
    sdk.getDoc.mockResolvedValue({ exists: () => false })
    expect(await getBlogPost('missing')).toBeNull()
  })
  it('trims contact fields and writes expected status', async () => {
    sdk.addDoc.mockResolvedValue({ id: 'message' })
    expect(await submitContactMessage({ name: ' Test ', email: 'test@example.com', subject: ' Hi ', message: ' Hello ' })).toEqual({ success: true })
    expect(sdk.addDoc).toHaveBeenCalledWith('collection', expect.objectContaining({ name: 'Test', subject: 'Hi', message: 'Hello', status: 'unread', replyStatus: 'needs_reply', createdAt: 'timestamp' }))
  })
  it('rejects invalid submissions without writing', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await expect(submitContactMessage({})).rejects.toThrow()
    expect(sdk.addDoc).not.toHaveBeenCalled()
  })
})
