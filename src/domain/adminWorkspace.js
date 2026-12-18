// Shared admin-only workspace metadata. Public collections are never used for drafts.
export const CONTENT_ROUTES = Object.freeze({
  projects: 'projects', skills: 'skills', experience: 'experience', education: 'education',
  certificates: 'certificates', currentWork: 'current-work', blogPosts: 'blog',
  settings: 'settings', siteContent: 'settings',
})
export const DRAFT_FIELDS = Object.freeze({
  projects: ['name','description','github','demo','image','images','caseStudy','tags','status','featured'],
  skills: ['name','group'],
  experience: ['title','company','location','startDate','endDate','description'],
  education: ['degree','branch','institution','location','startYear','endYear','grade','description'],
  certificates: ['name','issuer','year','category','verifyUrl','image'],
  currentWork: ['title','description','status'],
})
const REQUIRED_FIELDS = {
  projects: ['name','description'], skills: ['name','group'],
  experience: ['title','company','location','startDate','description'],
  education: ['degree','institution','location','startYear','endYear'],
  certificates: ['name','issuer','year','category'], currentWork: ['title','description','status'],
}
export function draftPayload(name, data, publishing = false) {
  if (!Object.hasOwn(DRAFT_FIELDS, name)) throw new Error('Unsupported draft collection.')
  const result = {}
  for (const key of DRAFT_FIELDS[name]) {
    const value = data?.[key]
    if (value == null) continue
    if (key === 'featured' && typeof value === 'boolean') result[key] = value
    else if (key === 'images' && Array.isArray(value) && value.length <= 12 && value.every(url => typeof url === 'string' && url.length <= 2000 && /^https?:\/\//i.test(url))) result[key] = value
    else if (typeof value === 'string' && value.length <= (key === 'caseStudy' ? 50000 : 10000) && !['featured','images'].includes(key)) result[key] = value
    else throw new Error('Invalid draft field: ' + key)
  }
  if (publishing && REQUIRED_FIELDS[name].some(key => typeof result[key] !== 'string' || !result[key].trim())) throw new Error('Complete all required fields before publishing.')
  return result
}
export function contentLabel(data, fallback = 'Untitled') {
  return String(data?.name || data?.title || data?.degree || data?.subject || data?.company || fallback).slice(0,120)
}
export function stableJson(value) {
  if (Array.isArray(value)) return '[' + value.map(stableJson).join(',') + ']'
  if (value && typeof value === 'object') {
    const raw = typeof value.toJSON === 'function' ? value.toJSON() : value
    return '{' + Object.keys(raw).sort().map(key => JSON.stringify(key) + ':' + stableJson(raw[key])).join(',') + '}'
  }
  return JSON.stringify(value)
}
export function matchSearch(items, search, max = 60) {
  const terms = search.toLowerCase().trim().split(/\s+/).filter(Boolean)
  if (!terms.length) return []
  return items.filter(item => terms.every(term => (item.label + ' ' + item.detail + ' ' + item.category).toLowerCase().includes(term))).slice(0,max)
}
export function hasMediaReference(value, file) {
  if (typeof value === 'string') {
    if (value.includes(file.url)) return true
    // Firebase download URLs may have changed tokens; compare the encoded object path.
    return value.includes(encodeURIComponent(file.path)) || value.includes('/' + file.path)
  }
  if (Array.isArray(value)) return value.some(item => hasMediaReference(item,file))
  if (value && typeof value === 'object') return Object.values(value).some(item => hasMediaReference(item,file))
  return false
}
