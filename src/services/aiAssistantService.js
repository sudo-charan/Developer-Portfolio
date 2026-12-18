import { getProjects, getSkills, getExperience, getEducation, getCertificates, getSettings, getCurrentWork } from '../firebase/services'
import { normalizePortfolioContext } from '../domain/portfolio'
import { localAssistantAnswer } from '../domain/assistantKnowledge'
import { readPublicData } from '../hooks/publicCache'
import { withTimeout } from '../firebase/errors'

export async function fetchPortfolioContext() {
  const keys = ['projects','skills','experience','education','certificates','settings','currentWork']
  const fetchers = [getProjects,getSkills,getExperience,getEducation,getCertificates,getSettings,getCurrentWork]
  const results = await Promise.allSettled(fetchers.map((fetcher,i) => withTimeout(readPublicData(keys[i] === 'settings' ? 'settings' : keys[i]+':',fetcher), 8000)))
  return normalizePortfolioContext(Object.fromEntries(keys.map((key,i)=>[key, results[i].status==='fulfilled' ? results[i].value : key==='settings' ? null : []])))
}
export async function queryAiAssistant(userMessage, conversationHistory = []) {
  try {
    const response = await fetch('/api/ask-charan',{
      method:'POST', headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(25000),
      body:JSON.stringify({userMessage:userMessage.trim().slice(0,2000),
        conversationHistory:conversationHistory.slice(-8).map(m=>({sender:m.sender,text:m.text.slice(0,2000)}))}),
    })
    if (response.status===413 || response.status===429) {
      const data = await response.json()
      return {text:data.error || 'Please wait before asking another question.',source:'server'}
    }
    if (response.ok) {
      const data=await response.json()
      if (typeof data.text==='string' && data.text && !data.fallback) return {text:data.text,source:data.source || 'server'}
    }
  } catch { /* A local portfolio-data answer remains available. */ }
  const context=await fetchPortfolioContext()
  return {text:localAssistantAnswer(userMessage,context),source:'local'}
}
