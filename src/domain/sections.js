export const DEFAULT_SECTIONS = [
  ['about', 'About'], ['how-i-work', 'How I Work'], ['projects', 'Projects'], ['skills', 'Skills'],
  ['experience', 'Experience'], ['education', 'Education'], ['certificates', 'Certificates'],
  ['current-work', 'Current Work'], ['contact', 'Contact'],
].map(([id, label]) => ({ id, label, visible: true }))

export function normalizeSections(value) {
  const seen = new Set()
  const result = []
  const defaults = new Map(DEFAULT_SECTIONS.map(item => [item.id, item]))
  for (const item of Array.isArray(value) ? value : []) {
    if (!defaults.has(item?.id) || seen.has(item.id)) continue
    result.push({ ...defaults.get(item.id), visible: item.visible !== false })
    seen.add(item.id)
  }
  return [...result, ...DEFAULT_SECTIONS.filter(item => !seen.has(item.id))]
}
export const sectionVisible = (sections, id) => normalizeSections(sections).some(item => item.id === id && item.visible)
