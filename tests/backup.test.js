import { describe, expect, it, vi } from 'vitest'
vi.mock('../src/firebase/config', () => ({ db: null, auth: null }))
import { validateBackup } from '../src/firebase/backupServices'
describe('backup validation', () => {
  it('accepts a content snapshot', () => expect(validateBackup({ version:1, collections:{ projects:[{ id:'p1', data:{ name:'Test', description:'Example' } }] } })).toHaveLength(1))
  it('rejects private collections and invalid fields', () => {
    expect(() => validateBackup({ version:1, collections:{ contactMessages:[] } })).toThrow()
    expect(() => validateBackup({ version:1, collections:{ projects:[{ id:'p1', data:{ token:'bad' } }] } })).toThrow()
  })
})
