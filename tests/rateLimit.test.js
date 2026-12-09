import { describe, it, expect, vi } from 'vitest'
import { checkRateLimit, getRequestBodySize } from '../server/rateLimit.js'
describe('rate limiter', () => {
  it('blocks excess requests and resets after the window', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01'))
    const req = { headers: { 'x-real-ip': '192.0.2.1' } }
    const options = { bucket: 'test-reset', limit: 2, windowMs: 1000 }
    expect(checkRateLimit(req, options).allowed).toBe(true)
    expect(checkRateLimit(req, options).allowed).toBe(true)
    expect(checkRateLimit(req, options)).toEqual({ allowed: false, retryAfterSeconds: 1 })
    vi.advanceTimersByTime(1000)
    expect(checkRateLimit(req, options).allowed).toBe(true)
  })
  it('isolates clients', () => {
    const options = { bucket: 'test-isolation', limit: 1, windowMs: 1000 }
    for (const ip of ['192.0.2.2', '192.0.2.3']) {
      expect(checkRateLimit({ headers: { 'x-real-ip': ip } }, options).allowed).toBe(true)
    }
  })
  it('measures UTF-8 and rejects circular bodies', () => {
    expect(getRequestBodySize('é')).toBe(4)
    expect(getRequestBodySize(undefined)).toBe(0)
    const circular = {}; circular.self = circular
    expect(getRequestBodySize(circular)).toBe(Infinity)
  })
})
