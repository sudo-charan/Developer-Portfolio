import { checkRateLimit, getRequestBodySize } from '../server/rateLimit.js'
import { prepareAssistantAnswer, buildEvidencePrompt, validateProviderAnswer } from '../src/domain/assistantKnowledge.js'
import { ASSISTANT_MODES, QUESTION_LIMIT, JOB_LIMIT } from '../src/domain/assistantConfig.js'

const MAX_BODY_BYTES = 32 * 1024
const MAX_HISTORY_MESSAGES = 6
const CACHE_MS = 60_000
const BUDGET_WINDOW = 10 * 60 * 1000
const PROVIDER_CALLS_PER_WINDOW = 24
const MAX_PROVIDER_CONCURRENCY = 3
const providerState = new Map()
let activeProviders = 0
let cachedContext
let pendingContext

function parseValue(value = {}) {
  if ('stringValue' in value) return value.stringValue
  if ('integerValue' in value) return Number(value.integerValue)
  if ('doubleValue' in value) return value.doubleValue
  if ('booleanValue' in value) return value.booleanValue
  if ('timestampValue' in value) return value.timestampValue
  if ('arrayValue' in value) return (value.arrayValue.values || []).map(parseValue)
  if ('mapValue' in value) return parseFirestoreFields(value.mapValue.fields)
  return null
}
export function parseFirestoreFields(fields = {}) {
  return Object.fromEntries(Object.entries(fields).map(([key,val])=>[key,parseValue(val)]))
}
async function firestore(path,signal,params={},optional=false) {
  const projectId=process.env.VITE_FIREBASE_PROJECT_ID||process.env.FIREBASE_PROJECT_ID
  if(!projectId)throw new Error('Missing Firebase configuration')
  const url=new URL('https://firestore.googleapis.com/v1/projects/'+encodeURIComponent(projectId)+'/databases/(default)/documents/'+path)
  if(process.env.VITE_FIREBASE_API_KEY)url.searchParams.set('key',process.env.VITE_FIREBASE_API_KEY)
  for(const [key,value] of Object.entries(params))url.searchParams.set(key,value)
  const response=await fetch(url,{signal})
  if(optional&&response.status===404)return null
  if(!response.ok)throw new Error('Firestore status '+response.status)
  return response.json()
}
async function fetchCollection(name,signal) {
  let pageToken
  const docs=[]
  for(let i=0;i<3;i++){
    const data=await firestore(name,signal,{pageSize:'100',...(pageToken?{pageToken}:{})})
    docs.push(...(data.documents||[]).map(doc=>({...parseFirestoreFields(doc.fields),id:doc.name.split('/').pop()})))
    pageToken=data.nextPageToken
    if(!pageToken)break
  }
  return docs
}
async function fetchDoc(path,signal) {
  const document=await firestore(path,signal,{},true)
  return document?parseFirestoreFields(document.fields):null
}
async function getFirestoreContext() {
  if(cachedContext&&Date.now()-cachedContext.at<CACHE_MS)return cachedContext.value
  if(pendingContext)return pendingContext
  pendingContext=(async()=>{
    const signal=AbortSignal.timeout(6500)
    const collections=['projects','skills','experience','education','certificates','currentWork']
    const docs=['settings/general','siteContent/main','assistantKnowledge/public']
    const data=await Promise.allSettled([...collections.map(name=>fetchCollection(name,signal)),...docs.map(path=>fetchDoc(path,signal))])
    // A settings error could hide sections. Do not answer from ambiguous visibility.
    if(data[collections.length].status==='rejected')return null
    if(data.every(item=>item.status==='rejected'))return null
    const value=Object.fromEntries(collections.map((name,i)=>[name,data[i].status==='fulfilled'?data[i].value:[]]))
    for(const [i,key] of ['settings','siteContent','assistantKnowledge'].entries())value[key]=data[collections.length+i].status==='fulfilled'?data[collections.length+i].value:null
    if(data.every(item=>item.status==='fulfilled'))cachedContext={at:Date.now(),value}
    return value
  })()
  try{return await pendingContext}finally{pendingContext=null}
}
export function validRequest(body) {
  const mode=body?.mode??'question'
  return body&&typeof body==='object'&&!Array.isArray(body)&&
    ASSISTANT_MODES.includes(mode)&&
    typeof body.userMessage==='string'&&body.userMessage.trim().length>0&&body.userMessage.length<=(mode==='question'?QUESTION_LIMIT:JOB_LIMIT)&&
    Array.isArray(body.conversationHistory??[])&&(body.conversationHistory??[]).length<=MAX_HISTORY_MESSAGES&&
    (body.conversationHistory??[]).every(message=>message&&['user','ai'].includes(message.sender)&&typeof message.text==='string'&&message.text.length<=QUESTION_LIMIT)
}
const coolDown=(provider,seconds)=>providerState.set(provider,Date.now()+Math.max(5,Math.min(300,seconds))*1000)
function retrySeconds(response) {
  const value=Number(response.headers?.get('retry-after'))
  return Number.isFinite(value)&&value>0?value:30
}
async function providerResponse(provider,response) {
  if(response.status===429||response.status===503){coolDown(provider,retrySeconds(response));return null}
  if(!response.ok)return null
  return response.json()
}
async function gemini(message,prompt) {
  const model=process.env.GEMINI_MODEL||'gemini-3.6-flash'
  if(!/^[a-zA-Z0-9._-]+$/.test(model))return null
  const response=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',{
    method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':process.env.GEMINI_API_KEY},signal:AbortSignal.timeout(4500),
    body:JSON.stringify({systemInstruction:{parts:[{text:prompt}]},contents:[{role:'user',parts:[{text:message}]}],generationConfig:{maxOutputTokens:650,responseMimeType:'application/json'}}),
  })
  const data=await providerResponse('gemini',response)
  return data?.candidates?.[0]?.content?.parts?.filter(part=>!part.thought).map(part=>part.text||'').join('').trim()||null
}
async function openai(message,prompt) {
  const response=await fetch('https://api.openai.com/v1/chat/completions',{
    method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+process.env.OPENAI_API_KEY},signal:AbortSignal.timeout(4500),
    body:JSON.stringify({model:process.env.OPENAI_MODEL||'gpt-4o-mini',max_completion_tokens:650,response_format:{type:'json_object'},messages:[{role:'system',content:prompt},{role:'user',content:message}]}),
  })
  return (await providerResponse('openai',response))?.choices?.[0]?.message?.content?.trim()||null
}
const sharedRequest={headers:{},socket:{remoteAddress:'all'}}
export default async function handler(req,res) {
  res.setHeader('Cache-Control','no-store')
  if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({error:'Method not allowed.'})}
  if(getRequestBodySize(req.body)>MAX_BODY_BYTES)return res.status(413).json({error:'Request is too large.'})
  if(!validRequest(req.body))return res.status(400).json({error:'Provide a valid question and conversation history.'})
  const ipLimit=checkRateLimit(req,{bucket:'ai-assistant-v2',limit:10,windowMs:BUDGET_WINDOW})
  const instanceLimit=checkRateLimit(sharedRequest,{bucket:'ai-instance-v2',limit:80,windowMs:BUDGET_WINDOW})
  if(!ipLimit.allowed||!instanceLimit.allowed){
    res.setHeader('Retry-After',String(Math.max(ipLimit.retryAfterSeconds,instanceLimit.retryAfterSeconds)))
    return res.status(429).json({error:'Too many questions. Please try again later.'})
  }
  const {userMessage,conversationHistory=[],mode='question'}=req.body
  try{
    const context=await getFirestoreContext()
    if(!context)return res.status(200).json({fallback:true})
    const {answer,evidence}=prepareAssistantAnswer(userMessage,context,{mode,history:conversationHistory})
    if(!evidence?.length)return res.status(200).json({...answer,source:'portfolio'})
    // Only open-ended, relevant questions reach providers. Job descriptions, history,
    // private drafts and client-supplied profile data are never forwarded.
    if(activeProviders<MAX_PROVIDER_CONCURRENCY){
      activeProviders++
      try{
        const prompt=buildEvidencePrompt(evidence)
        for(const [provider,request,key] of [['gemini',gemini,process.env.GEMINI_API_KEY],['openai',openai,process.env.OPENAI_API_KEY]]){
          if(!key||(providerState.get(provider)||0)>Date.now())continue
          if(!checkRateLimit(sharedRequest,{bucket:'ai-provider-budget',limit:PROVIDER_CALLS_PER_WINDOW,windowMs:BUDGET_WINDOW}).allowed)break
          try{
            const text=await request(userMessage.trim(),prompt)
            const grounded=validateProviderAnswer(text,evidence)
            if(grounded)return res.status(200).json({...grounded,source:provider})
          }catch{coolDown(provider,10)}
        }
      }finally{activeProviders--}
    }
    return res.status(200).json({...answer,source:'portfolio'})
  }catch{return res.status(200).json({fallback:true})}
}
