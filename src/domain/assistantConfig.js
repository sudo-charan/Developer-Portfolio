export const KNOWLEDGE_LIMITS = Object.freeze({ resumeSummary: 4000, faqQuestion: 240, faqAnswer: 1000, faqs: 8 })
export const ASSISTANT_MODES = ['question','job-match','recommend-projects']
export const QUESTION_LIMIT = 2000
export const JOB_LIMIT = 6000
export const SOURCE_LIMIT = 8
export const SOURCE_SECTIONS = ['home','about','projects','skills','experience','education','certificates','current-work','contact']
export const ASSISTANT_TOPICS = ['profile','skills','experience','projects','education','certificates','current-work','contact','resume','match','recommend','faq','general']

export const clean = (value,max=300) => typeof value === 'string' ? value.trim().slice(0,max) : ''
export function safeHttps(value) {
  if (typeof value !== 'string' || value.length > 1500) return ''
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password && !/\s/.test(value) ? parsed.href : ''
  } catch { return '' }
}
export function validateKnowledge(value) {
  const resumeSummary = typeof value?.resumeSummary === 'string' ? value.resumeSummary.trim() : ''
  if (resumeSummary.length > KNOWLEDGE_LIMITS.resumeSummary) throw new Error('Resume summary is too long.')
  if (!Array.isArray(value?.faqs) || value.faqs.length > KNOWLEDGE_LIMITS.faqs) throw new Error('At most eight FAQs are supported.')
  const faqs = value.faqs.map(item => {
    const question = typeof item?.question === 'string' ? item.question.trim() : ''
    const answer = typeof item?.answer === 'string' ? item.answer.trim() : ''
    if (!question || !answer || question.length > KNOWLEDGE_LIMITS.faqQuestion || answer.length > KNOWLEDGE_LIMITS.faqAnswer) throw new Error('Each FAQ needs a question and answer within the field limits.')
    return {question,answer}
  })
  if (new Set(faqs.map(item=>item.question.toLowerCase())).size !== faqs.length) throw new Error('Remove duplicate FAQ questions.')
  return {resumeSummary,faqs}
}
// Normalization is deliberately narrower than Firestore data; never trust arbitrary fields.
export function approvedKnowledge(value, currentResumeUrl) {
  if (!value || value.published !== true) return {resumeSummary:'',faqs:[]}
  try {
    const data = validateKnowledge(value)
    // A new resume URL invalidates the old summary until the owner explicitly reviews it.
    return {resumeSummary: currentResumeUrl && safeHttps(value.resumeUrl) === safeHttps(currentResumeUrl) ? data.resumeSummary : '', faqs:data.faqs}
  } catch { return {resumeSummary:'',faqs:[]} }
}
export function safeSource(source) {
  if (!source || typeof source !== 'object') return null
  const label = clean(source.label,120)
  const href = typeof source.href === 'string' ? source.href : ''
  const kind = source.kind
  if (!label) return null
  if (kind === 'section' && SOURCE_SECTIONS.some(section=>href === '/#'+section)) return {label,href,kind}
  if (kind === 'project' && /^\/projects\/[a-zA-Z0-9_.%~-]{1,600}$/.test(href)) {
    try {
      const id = decodeURIComponent(href.slice('/projects/'.length))
      if (id && !['.','..'].includes(id) && !/[/\\?#%\s]/.test(id)) return {label,href,kind}
    } catch { /* invalid URI */ }
  }
  if (kind === 'resume' && safeHttps(href)) return {label,href:safeHttps(href),kind}
  // Admin-approved FAQ content is itself the evidence; no invented destination.
  if (kind === 'faq' && href === '') return {label,href:'',kind}
  return null
}
export function sanitizeSources(values) {
  const seen = new Set()
  return (Array.isArray(values)?values:[]).map(safeSource).filter(item=>{
    if (!item) return false
    const key = item.kind+':'+item.href+':'+(item.kind==='faq'?item.label:'')
    if (seen.has(key)) return false
    seen.add(key);return true
  }).slice(0,SOURCE_LIMIT)
}
