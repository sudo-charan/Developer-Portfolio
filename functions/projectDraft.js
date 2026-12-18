// A narrow allowlist for the Admin SDK scheduler (which bypasses Firestore rules).
export function scheduledProjectPayload(draft) {
  if (!draft || draft.collection !== 'projects' || draft.entityId !== '' || !draft.payload || typeof draft.payload !== 'object' || Array.isArray(draft.payload)) throw new Error('Only new project drafts can be published automatically.')
  const allowed = ['name','description','github','demo','image','images','caseStudy','tags','status','featured']
  const next = {}
  for (const [key,value] of Object.entries(draft.payload)) {
    if (!allowed.includes(key)) throw new Error('Unsupported project field.')
    if (key === 'featured') {
      if (typeof value !== 'boolean') throw new Error('Invalid featured flag.')
    } else if (key === 'images') {
      if (!Array.isArray(value) || value.length > 12 || value.some(url => typeof url !== 'string' || url.length > 2000 || !/^https?:\/\//i.test(url))) throw new Error('Invalid project gallery.')
    } else if (typeof value !== 'string' || value.length > (key === 'caseStudy' ? 50000 : 10000)) throw new Error('Invalid project field.')
    next[key] = value
  }
  if (!next.name?.trim() || !next.description?.trim()) throw new Error('Missing project name or description.')
  return next
}
