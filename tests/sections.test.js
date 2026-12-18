import { describe, expect, it } from 'vitest'
import { normalizeSections, sectionVisible } from '../src/domain/sections'
describe('section management', () => {
  it('preserves defaults and supports reordering and visibility', () => {
    const result = normalizeSections([{ id:'projects', visible:false }, { id:'unknown' }, { id:'projects', visible:true }])
    expect(result[0].id).toBe('projects')
    expect(sectionVisible(result,'projects')).toBe(false)
    expect(result).toHaveLength(9)
    expect(sectionVisible(null,'contact')).toBe(true)
  })
})
