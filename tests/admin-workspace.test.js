import { describe,it,expect } from 'vitest'
import { draftPayload,stableJson,matchSearch,hasMediaReference } from '../src/domain/adminWorkspace'
import { contactTrend,validateAnalyticsReport } from '../src/domain/adminAnalytics'
import { scheduledProjectPayload } from '../functions/projectDraft'

describe('admin workspace',()=>{
  it('accepts incomplete private draft, rejects publishing until required fields are present',()=>{
    expect(draftPayload('projects',{name:'Work',privateField:'not copied'})).toEqual({name:'Work'})
    expect(()=>draftPayload('projects',{name:'Work'},true)).toThrow('required fields')
    expect(draftPayload('skills',{name:'React',group:'Frontend'},true)).toEqual({name:'React',group:'Frontend'})
    expect(()=>draftPayload('contactMessages',{})).toThrow()
  })
  it('rejects invalid media fields and makes fingerprints order-independent',()=>{
    expect(()=>draftPayload('projects',{images:['javascript:alert(1)']})).toThrow()
    expect(stableJson({b:2,a:[{y:3,x:1}]})).toBe(stableJson({a:[{x:1,y:3}],b:2}))
  })
  it('searches normalized terms and detects references even when storage tokens change',()=>{
    expect(matchSearch([{label:'React portfolio',detail:'Firebase',category:'projects'}],'firebase react')).toHaveLength(1)
    expect(hasMediaReference({images:['https://storage.test/o/portfolioMedia%2Fdemo.png?token=new']},{url:'https://storage.test/old',path:'portfolioMedia/demo.png'})).toBe(true)
    expect(hasMediaReference({not:'different'},{url:'https://storage.test/old',path:'portfolioMedia/demo.png'})).toBe(false)
  })
  it('validates all scheduled project data before Admin SDK writes',()=>{
    const draft={collection:'projects',entityId:'',payload:{name:'P',description:'D',featured:false}}
    expect(scheduledProjectPayload(draft)).toEqual(draft.payload)
    expect(()=>scheduledProjectPayload({...draft,entityId:'existing'})).toThrow()
    expect(()=>scheduledProjectPayload({...draft,payload:{...draft.payload,unexpected:'bad'}})).toThrow()
  })
  it('builds real UTC contact counts and validates aggregate reports',()=>{
    expect(contactTrend([{createdAt:{seconds:Date.parse('2026-12-18T10:00:00Z')/1000}}],new Date('2026-12-19'),2)).toEqual([{date:'2026-12-18',count:1},{date:'2026-12-19',count:0}])
    const report={version:1,days:[{date:'2026-12-18',views:10}],projects:[{name:'P',clicks:2}],resumeClicks:1}
    expect(validateAnalyticsReport(report)).toEqual({days:report.days,projects:report.projects,resumeClicks:1})
    expect(()=>validateAnalyticsReport({...report,days:[{date:'2026-02-30',views:10}]})).toThrow()
  })
})
