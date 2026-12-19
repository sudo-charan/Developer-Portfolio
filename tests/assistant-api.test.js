import { beforeEach,afterEach,describe,it,expect,vi } from 'vitest'
const fsValue=value=>Array.isArray(value)?{arrayValue:{values:value.map(fsValue)}}:value&&typeof value==='object'?{mapValue:{fields:Object.fromEntries(Object.entries(value).map(([key,val])=>[key,fsValue(val)]))}}:typeof value==='boolean'?{booleanValue:value}:{stringValue:String(value)}
const fields=value=>Object.fromEntries(Object.entries(value).map(([key,val])=>[key,fsValue(val)]))
const records={projects:[{id:'portfolio',name:'Portfolio Web',description:'A carefully designed interface',tags:'React, Firebase'}],skills:[{id:'react',name:'React',group:'Frontend'}],experience:[],education:[],certificates:[],currentWork:[]}
const publicFetch=async url=>{
  const path=new URL(url).pathname.split('/documents/')[1]
  if(path==='settings/general')return Response.json({fields:fields({hero:{title:'Developer'}})})
  if(path==='assistantKnowledge/public'||path==='siteContent/main')return new Response('',{status:404})
  return Response.json({documents:(records[path]||[]).map(({id,...data})=>({name:'documents/'+path+'/'+id,fields:fields(data)}))})
}
const response=()=>{const r={headers:{},code:0,value:null,setHeader(name,value){this.headers[name]=value},status(code){this.code=code;return this},json(value){this.value=value;return this}};return r}
let handler
beforeEach(async()=>{
  vi.resetModules()
  vi.stubEnv('VITE_FIREBASE_PROJECT_ID','demo-assistant')
  vi.stubEnv('GEMINI_API_KEY','mock-gemini')
  vi.stubEnv('OPENAI_API_KEY','mock-openai')
  handler=(await import('../api/ask-charan.js')).default
})
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals()})
const call=async(body,ip='192.0.2.77')=>{const res=response();await handler({method:'POST',headers:{'x-real-ip':ip},body},res);return res}
describe('assistant server',()=>{
  it('handles job matching deterministically and ignores forged caller context',async()=>{
    const mock=vi.fn(publicFetch);vi.stubGlobal('fetch',mock)
    const res=await call({userMessage:'React and Kubernetes',mode:'job-match',portfolioContext:{skills:[{name:'Kubernetes'}]}})
    expect(res.code).toBe(200);expect(res.value.source).toBe('portfolio');expect(res.value.text).toContain('Not confirmed')
    expect(mock.mock.calls.every(([url])=>String(url).includes('firestore.googleapis.com'))).toBe(true)
  })
  it('falls back after invalid citations and failed provider',async()=>{
    const mock=vi.fn(async(url,opts)=>{
      if(String(url).includes('generativelanguage')){expect(JSON.parse(opts.body).contents[0].parts[0].text).toBe('How was the interface designed?');return Response.json({candidates:[{content:{parts:[{text:'{"text":"Fake claim","citations":["S99"]}'}]}}]})}
      if(String(url).includes('api.openai'))return new Response('',{status:503})
      return publicFetch(url)
    });vi.stubGlobal('fetch',mock)
    const res=await call({userMessage:'How was the interface designed?'})
    expect(res.value.source).toBe('portfolio');expect(res.value.text).toContain('carefully designed interface');expect(res.value.text).not.toContain('Fake claim')
    expect(mock.mock.calls.some(([url])=>String(url).includes('api.openai'))).toBe(true)
  })
  it('returns validated provider citations, not provider-controlled URLs',async()=>{
    vi.stubGlobal('fetch',vi.fn(async(url)=>{
      if(String(url).includes('generativelanguage'))return Response.json({candidates:[{content:{parts:[{text:'{"text":"A carefully designed interface","citations":["S1"]}'}]}}]})
      return publicFetch(url)
    }))
    const res=await call({userMessage:'How was the interface designed?'})
    expect(res.value.source).toBe('gemini');expect(res.value.sources[0].href).toBe('/projects/portfolio')
  })
  it('fails closed on settings read failure and bounds request mode',async()=>{
    const mock=vi.fn(async url=>String(url).includes('settings/general')?new Response('',{status:403}):publicFetch(url));vi.stubGlobal('fetch',mock)
    expect((await call({userMessage:'projects'})).value).toEqual({fallback:true})
    expect((await call({userMessage:'React',mode:'unknown'})).code).toBe(400)
    expect((await call({userMessage:'a'.repeat(6001),mode:'job-match'})).code).toBe(400)
  })
  it('enforces request budget and returns Retry-After',async()=>{
    vi.stubGlobal('fetch',vi.fn(publicFetch))
    for(let i=0;i<10;i++)expect((await call({userMessage:'What are the skills?'})).code).toBe(200)
    const res=await call({userMessage:'What are the skills?'})
    expect(res.code).toBe(429);expect(Number(res.headers['Retry-After'])).toBeGreaterThan(0)
  })
})
