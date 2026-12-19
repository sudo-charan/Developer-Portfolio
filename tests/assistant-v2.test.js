import { describe,it,expect } from 'vitest'
import { detectTechnologies,compareRequirements,recommendProjects } from '../src/domain/assistantMatching'
import { approvedKnowledge,sanitizeSources,validateKnowledge } from '../src/domain/assistantConfig'
import { knowledgeFromContext,prepareAssistantAnswer,validateProviderAnswer } from '../src/domain/assistantKnowledge'
import { evaluateAssistant } from '../src/domain/assistantEvaluation'

const ctx={
  settings:{hero:{name:'Charan',title:'Developer',badge:'Available in January'},resumeUrl:'https://example.test/public-resume.pdf',socialLinks:{email:'charan@example.com'}},
  projects:[{id:'web-project',name:'Portfolio Web',description:'A web app',tags:'React, JavaScript, Firebase'},{id:'mobile-app',name:'Social Mobile',tags:'React Native, Expo'},{id:'python-tool',name:'Python Tool',tags:'Python, SQL'}],
  skills:[{name:'React',group:'Frontend'},{name:'Python',group:'Backend'}],
  experience:[{title:'Software intern',company:'Verified employer',description:'Developed web features'}],
  education:[{degree:'B.Tech',institution:'College',endYear:'2027'}],
  assistantKnowledge:{published:true,resumeUrl:'https://example.test/public-resume.pdf',resumeSummary:'Reviewed summary from resume.',faqs:[{question:'Which workflow method do you follow?',answer:'I review changes before publication.'}]},
}
describe('Ask Charan AI v2',()=>{
  it('matches explicit technology names and avoids substring/React Native false matches',()=>{
    expect(detectTechnologies('React Native, JavaScript, C++, .NET, PostgreSQL, React and Java')).toEqual(['React Native','JavaScript','C++','.NET','PostgreSQL','React','Java'])
    expect(detectTechnologies('JavaScript and PostgreSQL only')).not.toContain('Java')
    expect(detectTechnologies('React Native only')).toEqual(['React Native'])
  })
  it('compares actual published skills/tags without estimating years or fit',()=>{
    const res=compareRequirements('React, Python, Kubernetes and Java',knowledgeFromContext(ctx))
    expect(res.matches.map(item=>item.name)).toEqual(['React','Python'])
    expect(res.unconfirmed).toEqual(['Kubernetes','Java'])
    const answer=prepareAssistantAnswer('We require React, Python, Kubernetes and Java.',ctx,{mode:'job-match'}).answer
    expect(answer.text).toContain('Not confirmed')
    expect(answer.text).toContain('not a hiring recommendation')
    expect(answer.sources.map(s=>s.href)).toContain('/projects/web-project')
  })
  it('ranks recommendations by exact listed tags',()=>{
    const res=recommendProjects('React and Firebase',knowledgeFromContext(ctx))
    expect(res.ranked.map(item=>item.project.id)).toEqual(['web-project'])
    expect(res.ranked[0].matched).toEqual(['React','Firebase'])
    expect(prepareAssistantAnswer('What projects use Python?',ctx).answer.sources[0].href).toBe('/projects/python-tool')
  })
  it('links exact projects and resolves a short follow-up',()=>{
    const answer=prepareAssistantAnswer('Tell me about Portfolio Web',ctx).answer
    expect(answer.sources).toEqual([{kind:'project',href:'/projects/web-project',label:'Portfolio Web'}])
    expect(prepareAssistantAnswer('Tell me more',ctx,{history:[{sender:'user',text:'Tell me about Portfolio Web'}]}).answer.sources).toEqual(answer.sources)
  })
  it('honors hidden sections and prevents links to hidden project data',()=>{
    const hidden={...ctx,settings:{...ctx.settings,sections:[{id:'projects',visible:false},{id:'skills',visible:false}]}}
    expect(knowledgeFromContext(hidden).projects).toEqual([])
    expect(prepareAssistantAnswer('React and Python',hidden,{mode:'job-match'}).answer.sources).toEqual([])
    expect(prepareAssistantAnswer('What projects has Charan built?',hidden).answer.text).not.toContain('Portfolio Web')
  })
  it('uses approved resume only if its URL is still current, and rejects unpublished FAQs',()=>{
    expect(prepareAssistantAnswer('Show resume',ctx).answer.text).toContain('Reviewed summary')
    expect(prepareAssistantAnswer('Show resume',{...ctx,settings:{...ctx.settings,resumeUrl:'https://example.test/new.pdf'}}).answer.text).not.toContain('Reviewed summary')
    expect(approvedKnowledge({...ctx.assistantKnowledge,published:false},ctx.settings.resumeUrl).faqs).toEqual([])
    expect(prepareAssistantAnswer('Which workflow method do you follow?',ctx).answer.text).toContain('review changes')
    expect(()=>validateKnowledge({resumeSummary:'',faqs:[{question:'Q',answer:''}]})).toThrow()
  })
  it('omits unsafe source links and bogus provider citations',()=>{
    expect(sanitizeSources([{kind:'project',href:'/projects/%2e%2e',label:'bad'},{kind:'project',href:'/projects/%252fadmin',label:'bad'},{kind:'resume',href:'javascript:alert(1)',label:'bad'},{kind:'section',href:'/#admin',label:'bad'}])).toEqual([])
    const evidence=[{id:'S1',fact:'A web app developed in 2025',source:{kind:'project',href:'/projects/web-project',label:'Portfolio Web'}}]
    expect(validateProviderAnswer('{"text":"A web app","citations":["S2"]}',evidence)).toBeNull()
    expect(validateProviderAnswer('{"text":"100% production uptime","citations":["S1"]}',evidence)).toBeNull()
    expect(validateProviderAnswer('{"text":"A web app https://bad.test","citations":["S1"]}',evidence)).toBeNull()
    expect(validateProviderAnswer('{"text":"A web app developed in 2025","citations":["S1"]}',evidence)?.sources).toHaveLength(1)
  })
  it('runs local accuracy checks against actual available data',()=>{
    expect(evaluateAssistant(ctx).every(item=>item.status==='passed')).toBe(true)
  })
})
