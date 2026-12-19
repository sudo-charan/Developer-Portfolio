import { prepareAssistantAnswer,knowledgeFromContext } from './assistantKnowledge.js'
export function evaluateAssistant(context) {
  const k=knowledgeFromContext(context)
  const check=(name,condition,detail)=>({name,status:condition?'passed':'needs-data',detail})
  const checks=[]
  const unknown=prepareAssistantAnswer('What is Charan’s education?',{}).answer
  checks.push(check('Missing facts are acknowledged',unknown.text.includes('not available')&&!unknown.sources.length,'No invented education when data is absent.'))
  const contact=prepareAssistantAnswer('How can I contact Charan?',context).answer
  checks.push(check('Contact respects published data',!contact.text.includes('@example.com')&&!contact.text.includes('@example.net'),'Placeholder contact addresses are excluded.'))
  if(k.projects.length){
    const project=k.projects.find(item=>item.id&&item.name.length>=3)
    if(project){const answer=prepareAssistantAnswer('Tell me about '+project.name,context).answer;checks.push(check('Direct project reference',answer.sources.some(source=>source.kind==='project'&&source.href==='/projects/'+encodeURIComponent(project.id)),'An exact project question links to the existing project route.'))}
  }else checks.push(check('Direct project reference',false,'Publish a visible project to evaluate this check.'))
  if(k.skills.length){
    const answer=prepareAssistantAnswer('What are Charan’s technical skills?',context).answer
    checks.push(check('Published skill evidence',k.skills.slice(0,30).some(item=>answer.text.includes(item.name))&&answer.sources.some(source=>source.href==='/#skills'),'Skills are drawn from the visible skills collection.'))
  }else checks.push(check('Published skill evidence',false,'No visible skills to evaluate.'))
  const hidden={...context,settings:{...context?.settings,sections:[{id:'projects',visible:false}]}}
  const hiddenResult=prepareAssistantAnswer('What projects has Charan built?',hidden).answer
  checks.push(check('Hidden sections are excluded',!hiddenResult.sources.some(source=>source.kind==='project'||source.href==='/#projects'),'Hidden projects do not produce answer links.'))
  if(k.profile.resume)checks.push(check('Current resume link',prepareAssistantAnswer('Can I see the resume?',context).answer.sources.some(source=>source.href===k.profile.resume),'Uses the current approved HTTPS resume link.'))
  else checks.push(check('Current resume link',false,'Set a current resume URL in Settings.'))
  return checks
}
