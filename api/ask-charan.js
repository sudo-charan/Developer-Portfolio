import { checkRateLimit, getRequestBodySize } from '../server/rateLimit.js'
import { buildAssistantPrompt, localAssistantAnswer } from '../src/domain/assistantKnowledge.js'

const MAX_BODY_BYTES = 32 * 1024
const MAX_MESSAGE_LENGTH = 2000
const MAX_HISTORY_MESSAGES = 8
const CACHE_MS = 60_000
const BUDGET_WINDOW = 10 * 60 * 1000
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
  return Object.fromEntries(Object.entries(fields).map(([key, val]) => [key, parseValue(val)]))
}

async function firestore(path, params = {}) {
  const projectId = process.env.VITE_FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID
  if (!projectId) throw new Error('Missing Firebase configuration')
  const url = new URL('https://firestore.googleapis.com/v1/projects/' + encodeURIComponent(projectId) + '/databases/(default)/documents/' + path)
  if (process.env.VITE_FIREBASE_API_KEY) url.searchParams.set('key', process.env.VITE_FIREBASE_API_KEY)
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value)
  const response = await fetch(url, { signal: AbortSignal.timeout(5000) })
  if (!response.ok) throw new Error('Firestore status ' + response.status)
  return response.json()
}
async function fetchCollection(name) {
  let pageToken
  const docs = []
  for (let i = 0; i < 3; i++) {
    const data = await firestore(name, { pageSize: '100', ...(pageToken ? { pageToken } : {}) })
    docs.push(...(data.documents || []).map(doc => ({ ...parseFirestoreFields(doc.fields), id: doc.name.split('/').pop() })))
    pageToken = data.nextPageToken
    if (!pageToken) break
  }
  return docs
}
async function getFirestoreContext() {
  if (cachedContext && Date.now() - cachedContext.at < CACHE_MS) return cachedContext.value
  if (pendingContext) return pendingContext
  pendingContext = (async () => {
    const collections = ['projects','skills','experience','education','certificates','currentWork']
    const data = await Promise.allSettled([
      ...collections.map(fetchCollection),
      firestore('settings/general').then(document => parseFirestoreFields(document.fields)),
    ])
    if (data.every(item => item.status === 'rejected')) return null
    const value = Object.fromEntries(collections.map((name,i) => [name, data[i].status === 'fulfilled' ? data[i].value : []]))
    value.settings = data.at(-1).status === 'fulfilled' ? data.at(-1).value : null
    // Do not cache partial results; transient failures should be retried.
    if (data.every(item => item.status === 'fulfilled')) cachedContext = { at:Date.now(), value }
    return value
  })()
  try { return await pendingContext } finally { pendingContext = null }
}
export function validRequest(body) {
  return body && typeof body === 'object' && !Array.isArray(body) &&
    typeof body.userMessage === 'string' && body.userMessage.trim().length > 0 && body.userMessage.length <= MAX_MESSAGE_LENGTH &&
    Array.isArray(body.conversationHistory ?? []) && (body.conversationHistory ?? []).length <= MAX_HISTORY_MESSAGES &&
    (body.conversationHistory ?? []).every(message => message && ['user','ai'].includes(message.sender) &&
      typeof message.text === 'string' && message.text.length <= MAX_MESSAGE_LENGTH)
}
async function gemini(message, history, prompt) {
  const key = process.env.GEMINI_API_KEY
  if (!key) return null
  const model = process.env.GEMINI_MODEL || 'gemini-3.6-flash'
  if (!/^[a-zA-Z0-9._-]+$/.test(model)) return null
  const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', {
    method:'POST', headers:{ 'Content-Type':'application/json', 'x-goog-api-key': key }, signal:AbortSignal.timeout(7000),
    body:JSON.stringify({
      systemInstruction:{parts:[{text:prompt}]},
      contents:[...history.map(m=>({role:m.sender==='user'?'user':'model',parts:[{text:m.text}]})),{role:'user',parts:[{text:message}]}],
      generationConfig:{maxOutputTokens:700},
    }),
  })
  if (!response.ok) return null
  const result = await response.json()
  return result.candidates?.[0]?.content?.parts?.filter(part => !part.thought).map(part=>part.text || '').join('').trim() || null
}
async function openai(message, history, prompt) {
  const key = process.env.OPENAI_API_KEY
  if (!key) return null
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer ' + key },signal:AbortSignal.timeout(7000),
    body:JSON.stringify({model:process.env.OPENAI_MODEL || 'gpt-4o-mini',max_completion_tokens:700,
      messages:[{role:'system',content:prompt},...history.map(m=>({role:m.sender==='user'?'user':'assistant',content:m.text})),{role:'user',content:message}]}),
  })
  if (!response.ok) return null
  return (await response.json()).choices?.[0]?.message?.content?.trim() || null
}
export default async function handler(req,res) {
  res.setHeader('Cache-Control','no-store')
  if (req.method !== 'POST') { res.setHeader('Allow','POST'); return res.status(405).json({error:'Method not allowed.'}) }
  if (getRequestBodySize(req.body) > MAX_BODY_BYTES) return res.status(413).json({error:'Request is too large.'})
  if (!validRequest(req.body)) return res.status(400).json({error:'Provide a valid question and conversation history.'})
  const ipLimit = checkRateLimit(req,{bucket:'ai-assistant',limit:8,windowMs:BUDGET_WINDOW})
  const instanceLimit = checkRateLimit({headers:{},socket:{remoteAddress:'all'}},{bucket:'ai-instance',limit:60,windowMs:BUDGET_WINDOW})
  if (!ipLimit.allowed || !instanceLimit.allowed) {
    res.setHeader('Retry-After',String(Math.max(ipLimit.retryAfterSeconds, instanceLimit.retryAfterSeconds)))
    return res.status(429).json({error:'Too many questions. Please try again later.'})
  }
  const { userMessage, conversationHistory = [] } = req.body
  // Never trust caller-supplied portfolio content as authoritative.
  try {
    const context = await getFirestoreContext()
    if (!context) return res.status(200).json({fallback:true})
    const prompt = buildAssistantPrompt(context)
    for (const [provider, request] of [['gemini', gemini], ['openai', openai]]) {
      try {
        const text = await request(userMessage.trim(),conversationHistory,prompt)
        if (text) return res.status(200).json({text:text.slice(0,4000),source:provider})
      } catch { /* Timeout/provider failure: try the next provider without logging secrets. */ }
    }
    return res.status(200).json({text:localAssistantAnswer(userMessage,context),source:'local'})
  } catch { return res.status(200).json({fallback:true}) }
}
