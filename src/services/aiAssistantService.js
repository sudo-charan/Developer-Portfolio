import { getProjects,getSkills,getExperience,getEducation,getCertificates,getSettings,getCurrentWork,getSiteContent,getAssistantKnowledge } from '../firebase/services'
import { prepareAssistantAnswer } from '../domain/assistantKnowledge'
import { ASSISTANT_TOPICS,QUESTION_LIMIT,JOB_LIMIT,sanitizeSources } from '../domain/assistantConfig'
import { readPublicData } from '../hooks/publicCache'
import { withTimeout } from '../firebase/errors'

export async function fetchPortfolioContext(){
  const keys=['projects','skills','experience','education','certificates','settings','currentWork','siteContent','assistantKnowledge']
  const fetchers=[getProjects,getSkills,getExperience,getEducation,getCertificates,getSettings,getCurrentWork,getSiteContent,getAssistantKnowledge]
  const docs=new Set(['settings','siteContent','assistantKnowledge'])
  const results=await Promise.allSettled(fetchers.map((fetcher,i)=>withTimeout(readPublicData(docs.has(keys[i])?keys[i]:keys[i]+':',fetcher),6500)))
  if(results[keys.indexOf('settings')].status==='rejected')return null
  return Object.fromEntries(keys.map((key,i)=>[key,results[i].status==='fulfilled'?results[i].value:docs.has(key)?null:[]]))
}
const failure=(text,retryAfter=0)=>({text,source:'unavailable',topic:'general',sources:[],retryable:true,retryAfter})
export async function queryAiAssistant(userMessage,conversationHistory=[],{mode='question',signal}={}){
  const userText=userMessage.trim().slice(0,mode==='question'?QUESTION_LIMIT:JOB_LIMIT)
  const history=mode==='question'?conversationHistory.filter(m=>m.mode!=='job-match'&&m.mode!=='recommend-projects').slice(-6).map(m=>({sender:m.sender,text:m.text.slice(0,QUESTION_LIMIT)})):[]
  try{
    const response=await fetch('/api/ask-charan',{
      method:'POST',headers:{'Content-Type':'application/json'},signal:signal?AbortSignal.any([signal,AbortSignal.timeout(19000)]):AbortSignal.timeout(19000),
      body:JSON.stringify({userMessage:userText,conversationHistory:history,mode}),
    })
    if([400,413,429].includes(response.status)){
      const data=await response.json().catch(()=>({}))
      const seconds=response.status===429?Math.max(1,Math.min(600,Number(response.headers.get('Retry-After'))||30)):0
      return failure(typeof data.error==='string'?data.error:'Please wait before asking another question.',seconds)
    }
    if(response.ok){
      const data=await response.json()
      if(typeof data.text==='string'&&data.text&&!data.fallback)return {text:data.text.slice(0,5000),source:['gemini','openai','portfolio','local'].includes(data.source)?data.source:'portfolio',sources:sanitizeSources(data.sources),topic:ASSISTANT_TOPICS.includes(data.topic)?data.topic:'general'}
    }
  }catch{if(signal?.aborted)throw signal.reason}
  if(signal?.aborted)throw signal.reason
  const context=await fetchPortfolioContext()
  if(signal?.aborted)throw signal.reason
  if(!context)return failure('Portfolio data is temporarily unavailable. Please try again later.')
  return {...prepareAssistantAnswer(userText,context,{mode,history}).answer,source:'local'}
}
