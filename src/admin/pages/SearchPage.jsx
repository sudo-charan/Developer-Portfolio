import { useState,useEffect,useCallback } from 'react'
import { Link } from 'react-router-dom'
import { loadWorkspaceSearch } from '../../firebase/adminWorkspace'
import { matchSearch,DRAFT_FIELDS } from '../../domain/adminWorkspace'
export default function SearchPage() {
  const [data,setData] = useState({items:[],failed:[]})
  const [search,setSearch] = useState('')
  const [busy,setBusy] = useState(true)
  const [error,setError] = useState('')
  const load = useCallback(async () => {
    setBusy(true);setError('')
    try {setData(await loadWorkspaceSearch())}
    catch(err){setError(err.message)}
    finally{setBusy(false)}
  },[])
  useEffect(()=>{const timer=setTimeout(load,0);return()=>clearTimeout(timer)},[load])
  const results = matchSearch(data.items,search)
  return <section>
    <h1 className="text-2xl font-bold font-mono mb-6">ADMIN SEARCH</h1>
    <div className="flex gap-3 flex-wrap mb-4"><input aria-label="Search admin content" autoFocus placeholder="Search projects, skills, messages…" className="bg-dark-bg border border-dark-border p-3 flex-1 min-w-0" value={search} onChange={e=>setSearch(e.target.value)}/><button className="btn-secondary" disabled={busy} onClick={load}>Refresh</button></div>
    {error && <p role="alert" className="text-accent-2">{error}</p>}
    {data.failed.length>0 && <p role="alert" className="text-accent-2">Some collections could not be loaded: {data.failed.join(', ')}</p>}
    {busy ? <p role="status">Loading search index…</p> : search.trim() && <p role="status" className="text-sm mb-4">{results.length} matching results (up to 60)</p>}
    <ul className="space-y-2">{results.map(item=><li key={item.category+item.id}><Link to={'/admin/'+item.route+(Object.hasOwn(DRAFT_FIELDS,item.category) ? '?item='+encodeURIComponent(item.id) : '')} className="block border border-dark-border bg-dark-surface p-3 hover:border-accent"><span className="block font-semibold break-words">{item.label}</span><span className="text-xs text-text-muted">{item.category}</span></Link></li>)}</ul>
    {!busy && search.trim() && !results.length && <p>No matching content found.</p>}
    <p className="text-xs text-text-muted mt-6">Searches up to 200 records per collection for this admin session. Results are not uploaded or persisted locally.</p>
  </section>
}
