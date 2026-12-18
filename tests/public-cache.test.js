import { beforeEach, describe, expect, it, vi } from 'vitest'
import { invalidatePublicCache, readPublicData } from '../src/hooks/publicCache'
beforeEach(invalidatePublicCache)
describe('public data cache', () => {
  it('deduplicates in-flight requests and reuses fresh data', async () => {
    const fetch = vi.fn(async () => ['project'])
    await Promise.all([readPublicData('projects', fetch), readPublicData('projects', fetch)])
    await readPublicData('projects', fetch)
    expect(fetch).toHaveBeenCalledTimes(1)
    await readPublicData('projects', fetch, { force: true })
    expect(fetch).toHaveBeenCalledTimes(2)
  })
  it('does not retain failed requests', async () => {
    const fetch = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce([])
    await expect(readPublicData('projects', fetch)).rejects.toThrow('offline')
    await expect(readPublicData('projects', fetch)).resolves.toEqual([])
  })
})
