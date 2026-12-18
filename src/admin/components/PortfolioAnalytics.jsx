import { useState } from 'react'
import { contactTrend,validateAnalyticsReport } from '../../domain/adminAnalytics'
function Bars({items,label,value}) {
  const max=Math.max(1,...items.map(item=>item[value]))
  return <ul className="space-y-2">{items.map(item=><li key={item[label]} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 text-xs"><span className="break-words">{item[label]}</span><span>{item[value]}</span><div className="col-span-2 h-2 bg-dark-bg" aria-hidden="true"><div className="h-full bg-accent" style={{width:(item[value]/max*100)+'%'}}/></div></li>)}</ul>
}
export default function PortfolioAnalytics({messages}) {
  const [report,setReport]=useState(null)
  const [error,setError]=useState('')
  const importReport=async event=>{
    const file=event.target.files?.[0]
    event.target.value=''
    if(!file)return
    try{if(file.size>250000)throw new Error('Choose an aggregate JSON report smaller than 250 KB.');setReport(validateAnalyticsReport(JSON.parse(await file.text())));setError('')}
    catch(err){setError(err.message)}
  }
  const trend=messages?contactTrend(messages):null
  return <section className="border border-dark-border bg-dark-surface p-6 space-y-4">
    <h2 className="font-semibold font-mono">PORTFOLIO ANALYTICS</h2>
    <div>
      <h3 className="font-semibold text-sm mb-2">Contact submissions · last 14 days (UTC)</h3>
      {trend?<><p className="text-2xl font-bold mb-3">{trend.reduce((total,item)=>total+item.count,0)}</p><Bars items={trend} label="date" value="count"/><p className="text-xs text-text-muted mt-2">{messages.filter(item=>item.replyStatus==='needs_reply').length} messages awaiting reply across the inbox.</p></>:<p className="text-sm text-text-muted">Contact data is unavailable.</p>}
    </div>
    <div className="border-t border-dark-border pt-4">
      <h3 className="font-semibold text-sm">Visitor and project analytics</h3>
      <p className="text-sm text-text-secondary my-2">Existing page views and interaction events are tracked with Vercel. Open the provider dashboard for live results. Import a manually prepared aggregate JSON report to visualize them here without sharing credentials.</p>
      <a className="text-accent underline" href="https://vercel.com/dashboard" target="_blank" rel="noopener noreferrer">View Vercel Analytics</a>
      <details className="text-xs mt-3"><summary className="cursor-pointer">Aggregate JSON format</summary><pre className="whitespace-pre-wrap break-all mt-2">{JSON.stringify({version:1,days:[{date:'YYYY-MM-DD',views:0}],projects:[{name:'Project name',clicks:0}],resumeClicks:0},null,2)}</pre><p>Replace the example date and figures with actual aggregate data. No visitor identifiers should be included.</p></details>
      <label className="block text-xs mt-3">Import aggregate report<input type="file" accept=".json,application/json" className="block max-w-full mt-2" onChange={importReport}/></label>
      {error&&<p role="alert" className="text-accent-2 text-sm mt-3">{error}</p>}
      {report&&<div className="space-y-3 mt-4">
        <p className="text-xs text-text-muted">Imported report · {report.days[0].date} to {report.days.at(-1).date} · this page only</p>
        <p className="text-xl font-bold">{report.days.reduce((total,item)=>total+item.views,0)} page views</p>
        <Bars items={report.days.slice(-14)} label="date" value="views"/>
        <p className="font-semibold">Popular projects</p><Bars items={report.projects.slice(0,10)} label="name" value="clicks"/>
        <p>{report.resumeClicks} resume clicks</p><button className="btn-secondary" onClick={()=>setReport(null)}>Clear report</button>
      </div>}
    </div>
  </section>
}
