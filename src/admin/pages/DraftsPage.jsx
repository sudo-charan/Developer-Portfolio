import { useCallback,useEffect,useState } from 'react'
import { Link } from 'react-router-dom'
import { listAdminDrafts,discardAdminDraft,scheduleProjectDraft,cancelDraftSchedule } from '../../firebase/adminWorkspace'
import { CONTENT_ROUTES } from '../../domain/adminWorkspace'

export default function DraftsPage() {
  const [drafts,setDrafts] = useState([])
  const [busy,setBusy] = useState(true)
  const [error,setError] = useState('')
  const [dates,setDates] = useState({})
  const load = useCallback(async () => {
    setBusy(true);setError('')
    try { setDrafts(await listAdminDrafts()) }
    catch (err) {setError(err.message)}
    finally {setBusy(false)}
  },[])
  useEffect(() => { const timer = setTimeout(load,0);return () => clearTimeout(timer) },[load])
  const perform = async fn => {
    setBusy(true);setError('')
    try { await fn();await load() }
    catch (err) {setError(err.message);setBusy(false)}
  }
  return <section>
    <h1 className="text-2xl font-bold font-mono mb-2">CONTENT DRAFTS</h1>
    <p className="text-sm text-text-secondary mb-6">Private drafts are separate from live content. Open a draft to review and publish it. New project drafts can also be scheduled using the deployed Firebase scheduler.</p>
    <div className="flex flex-wrap gap-3 mb-4"><button className="btn-secondary" onClick={load} disabled={busy}>Refresh</button><Link className="btn-secondary" to="/admin/blog">Blog drafts</Link><Link className="btn-primary" to="/admin/projects">New project</Link></div>
    {error && <p role="alert" className="text-accent-2 mb-4">{error}</p>}
    {busy && <p role="status">Loading drafts…</p>}
    {!busy && !error && !drafts.length && <p>No saved drafts.</p>}
    <div className="grid gap-4">
      {drafts.map(draft => <article className="border border-dark-border bg-dark-surface p-4 space-y-3" key={draft.id}>
        <h2 className="font-semibold break-words">{draft.label}</h2>
        <p className="text-xs text-text-muted">{draft.collection} · {draft.entityId ? 'Edit' : 'New content'} · {draft.scheduledAt ? 'Scheduled for ' + draft.scheduledAt.toDate().toLocaleString() : 'Private draft'}</p>
        {draft.scheduleError && <p role="alert" className="text-accent-2">{draft.scheduleError}</p>}
        <div className="flex flex-wrap gap-3">
          {!draft.scheduledAt && CONTENT_ROUTES[draft.collection] && <Link className="btn-primary" to={'/admin/'+CONTENT_ROUTES[draft.collection]+'?draft='+encodeURIComponent(draft.id)}>Open draft</Link>}
          {draft.scheduledAt && <button className="btn-secondary" disabled={busy} onClick={() => perform(() => cancelDraftSchedule(draft.id))}>Cancel schedule</button>}
          <button className="btn-secondary" disabled={busy} onClick={() => { if (confirm('Discard this private draft? Published content will not change.')) perform(() => discardAdminDraft(draft.id)) }}>Discard draft</button>
        </div>
        {draft.collection === 'projects' && !draft.entityId && !draft.scheduledAt && <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm">Publication date and time (local)<input type="datetime-local" className="block border border-dark-border bg-dark-bg p-2 mt-1 max-w-full" value={dates[draft.id] || ''} onChange={event => setDates(prev => ({...prev,[draft.id]:event.target.value}))}/></label>
          <button className="btn-secondary" disabled={busy || !dates[draft.id]} onClick={() => { if(confirm('Schedule this project for public publication? The Firebase scheduler must be deployed.')) perform(() => scheduleProjectDraft(draft.id,new Date(dates[draft.id]))) }}>Schedule project</button>
        </div>}
      </article>)}
    </div>
    <p className="text-xs text-text-muted mt-6">Shows the 100 most recently updated drafts. Existing project edits must be published manually to avoid overwriting newer changes.</p>
  </section>
}
