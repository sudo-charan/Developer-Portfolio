import { useEffect,useState,useCallback } from 'react'
import { getAssistantAdminKnowledge,saveAssistantKnowledge,unpublishAssistantKnowledge } from '../../firebase/assistantAdminServices'
import { fetchPortfolioContext } from '../../services/aiAssistantService'
import { prepareAssistantAnswer } from '../../domain/assistantKnowledge'
import { evaluateAssistant } from '../../domain/assistantEvaluation'
import { KNOWLEDGE_LIMITS } from '../../domain/assistantConfig'

const empty={resumeSummary:'',faqs:[]}
export default function AssistantKnowledgePage(){
  const [draft,setDraft]=useState(empty)
  const [published,setPublished]=useState(null)
  const [resumeUrl,setResumeUrl]=useState('')
  const [busy,setBusy]=useState(true)
  const [loaded,setLoaded]=useState(false)
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')
  const [approved,setApproved]=useState(false)
  const [question,setQuestion]=useState('')
  const [preview,setPreview]=useState(null)
  const [checks,setChecks]=useState([])
  const load=useCallback(async()=>{
    setBusy(true);setError('')
    try{
      const data=await getAssistantAdminKnowledge()
      const initial=data.draft||data.published||empty
      setDraft({resumeSummary:initial.resumeSummary||'',faqs:Array.isArray(initial.faqs)?initial.faqs:[]});setPublished(data.published);setResumeUrl(data.resumeUrl);setApproved(false);setLoaded(true)
    }catch(err){setError(err.message||'Could not load AI knowledge.');setLoaded(false)}
    finally{setBusy(false)}
  },[])
  useEffect(()=>{const timer=setTimeout(load,0);return()=>clearTimeout(timer)},[load])
  const action=async(fn,message)=>{
    setBusy(true);setError('');setNotice('')
    try{await fn();await load();setNotice(message)}
    catch(err){setError(err.message||'Operation failed.');setBusy(false)}
  }
  const change=(field,value)=>{setDraft(prev=>({...prev,[field]:value}));setApproved(false);setPreview(null)}
  const check=async()=>{
    setBusy(true);setError('')
    try{
      const context=await fetchPortfolioContext()
      if(!context)throw new Error('Published portfolio data is unavailable.')
      setChecks(evaluateAssistant(context))
    }catch(err){setError(err.message)}
    finally{setBusy(false)}
  }
  const testDraft=async()=>{
    setBusy(true);setError('');setPreview(null)
    try{
      const context=await fetchPortfolioContext()
      if(!context)throw new Error('Published portfolio data is unavailable.')
      setPreview(prepareAssistantAnswer(question,{...context,assistantKnowledge:{...draft,resumeUrl,published:true}}).answer)
    }catch(err){setError(err.message)}
    finally{setBusy(false)}
  }
  return <section>
    <h1 className="text-2xl font-bold font-mono mb-2">ASK CHARAN AI KNOWLEDGE</h1>
    <p className="text-sm text-text-secondary mb-6">Review the facts used by the assistant. Public projects, skills and experience remain the primary sources. Private drafts are not used in public answers.</p>
    {error&&<p role="alert" className="text-accent-2 mb-4">{error}</p>}{notice&&<p role="status" className="text-accent mb-4">{notice}</p>}
    <div className="flex flex-wrap items-center gap-3 mb-4"><button className="btn-secondary" disabled={busy} onClick={load}>Refresh</button>{published?<span className="text-accent text-sm">Approved knowledge published</span>:<span className="text-sm text-text-muted">No supplemental knowledge published</span>}</div>
    {!loaded&&busy?<p role="status">Loading knowledge…</p>:!loaded?<p>Retry before editing.</p>:<>
      <div className="border border-dark-border bg-dark-surface p-5 space-y-4">
        <h2 className="font-semibold font-mono">RESUME SUMMARY</h2>
        <p className="text-xs text-text-muted">{resumeUrl?'Summary will be linked to the current resume URL. Re-review after replacing the resume.':'Set a current HTTPS resume URL under Settings before publishing a summary.'} Paste only accurate, public facts from your resume. Do not include private contact details, IDs or confidential information.</p>
        <label className="block text-sm">Approved resume facts<textarea className="block mt-2 w-full bg-dark-bg border border-dark-border p-3" rows={6} maxLength={KNOWLEDGE_LIMITS.resumeSummary} value={draft.resumeSummary} onChange={e=>change('resumeSummary',e.target.value)}/></label>
        <p className="text-xs text-text-muted">{draft.resumeSummary.length}/{KNOWLEDGE_LIMITS.resumeSummary}</p>
        <h2 className="font-semibold font-mono">APPROVED FAQS</h2>
        {draft.faqs.map((faq,index)=><div key={index} className="space-y-2 border border-dark-border p-3">
          <label className="block text-sm">Question {index+1}<input className="block w-full bg-dark-bg border border-dark-border p-2" value={faq.question} maxLength={KNOWLEDGE_LIMITS.faqQuestion} onChange={e=>change('faqs',draft.faqs.map((item,i)=>i===index?{...item,question:e.target.value}:item))}/></label>
          <label className="block text-sm">Answer {index+1}<textarea className="block w-full bg-dark-bg border border-dark-border p-2" rows={3} value={faq.answer} maxLength={KNOWLEDGE_LIMITS.faqAnswer} onChange={e=>change('faqs',draft.faqs.map((item,i)=>i===index?{...item,answer:e.target.value}:item))}/></label>
          <button className="btn-secondary" onClick={()=>change('faqs',draft.faqs.filter((_,i)=>i!==index))}>Remove FAQ</button>
        </div>)}
        <button className="btn-secondary" disabled={draft.faqs.length>=KNOWLEDGE_LIMITS.faqs||busy} onClick={()=>change('faqs',[...draft.faqs,{question:'',answer:''}])}>Add FAQ</button>
        <label className="flex gap-2 items-start text-sm"><input type="checkbox" checked={approved} onChange={e=>setApproved(e.target.checked)}/>I reviewed these facts and approve making them public through the assistant.</label>
        <div className="flex flex-wrap gap-3">
          <button className="btn-secondary" disabled={busy} onClick={()=>action(()=>saveAssistantKnowledge(draft),'Private knowledge draft saved.')}>Save private draft</button>
          <button className="btn-primary" disabled={busy||!approved} onClick={()=>action(()=>saveAssistantKnowledge(draft,{publish:true}),'AI knowledge published.')}>Publish approved knowledge</button>
          {published&&<button className="btn-secondary" disabled={busy} onClick={()=>{if(confirm('Remove the published supplemental AI knowledge? Your private draft will remain.'))action(unpublishAssistantKnowledge,'Supplemental knowledge unpublished.')}}>Unpublish knowledge</button>}
        </div>
      </div>
      <div className="border border-dark-border bg-dark-surface p-5 mt-6 space-y-3">
        <h2 className="font-semibold font-mono">PREVIEW DRAFT ANSWERS</h2><p className="text-xs text-text-muted">Local evidence preview, not a provider call. Unsaved draft facts remain in this admin page.</p>
        <label className="block text-sm">Test question<input className="block mt-1 w-full bg-dark-bg border border-dark-border p-2" value={question} maxLength={2000} onChange={e=>setQuestion(e.target.value)}/></label>
        <button className="btn-secondary" disabled={busy||!question.trim()} onClick={testDraft}>Preview answer</button>
        {preview&&<div role="status" className="border border-dark-border p-3 text-sm whitespace-pre-wrap break-words">{preview.text}<p className="text-xs text-text-muted mt-2">{preview.sources.map(source=>source.label).join(' · ')}</p></div>}
      </div>
      <div className="border border-dark-border bg-dark-surface p-5 mt-6 space-y-3">
        <h2 className="font-semibold font-mono">ACCURACY CHECKS</h2>
        <p className="text-xs text-text-muted">Evaluate the current public data using the deterministic answer engine. Provider quality requires separate live evaluation.</p>
        <button className="btn-primary" disabled={busy} onClick={check}>Run accuracy checks</button>
        {checks.map(item=><div key={item.name} className="text-sm"><span className={item.status==='passed'?'text-accent':'text-text-muted'}>{item.status==='passed'?'PASS':'REVIEW'}</span> · {item.name}<p className="text-xs text-text-muted">{item.detail}</p></div>)}
      </div>
      <div className="border border-dark-border bg-dark-surface p-5 mt-6">
        <h2 className="font-semibold font-mono">ASSISTANT USAGE</h2><p className="text-sm text-text-secondary my-2">Fixed-topic interaction events are sent to existing Vercel Analytics if supported by your plan. No raw questions, job descriptions or conversation history are included in these events.</p><a className="text-accent underline" href="https://vercel.com/dashboard" target="_blank" rel="noopener noreferrer">Open analytics</a>
      </div>
    </>}
  </section>
}
