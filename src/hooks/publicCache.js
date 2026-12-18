import { withTimeout } from '../firebase/errors'
const entries = new Map()
const TTL = 60_000
const MAX_ENTRIES = 100

export function invalidatePublicCache() {
  entries.clear()
}

export function readPublicData(key, fetcher, { force = false } = {}) {
  const existing = entries.get(key)
  if (existing?.pending) return existing.pending
  if (!force && existing && Date.now() - existing.at < TTL) return Promise.resolve(existing.value)
  const entry = { at: 0, value: existing?.value }
  entry.pending = withTimeout(Promise.resolve().then(fetcher), 15000).then(value => {
    if (entries.get(key) === entry) {
      entry.value = value
      entry.at = Date.now()
      entry.pending = null
    }
    return value
  }, error => {
    if (entries.get(key) === entry) entries.delete(key)
    throw error
  })
  entries.delete(key)
  entries.set(key, entry)
  if (entries.size > MAX_ENTRIES) entries.delete(entries.keys().next().value)
  return entry.pending
}
