import { useCallback,useEffect,useState } from 'react'
import { listContentVersions,restoreContentVersion } from '../../firebase/adminWorkspace'
import { useAdminCache } from '../hooks/useAdminCache'
export default function HistoryPage() {
  const {clear} = useAdminCache()
  const [versions,setVersions] = useState([])
  const [filter,setFilter] = useState('')
  const [busy,setBusy] = useState(true)
  const [error,setError] = useState('')
  const [notice,setNotice] = useState('')
  const load = useCallback(async () => {
    setBusy(true);setError('')
    try {setVersions(await listContentVersions())}
    catch (err) {setError(err.message)}
    finally {setBusy(false)}
  },[])
  useEffect(() => {const timer = setTimeout(load,0);return () => clearTimeout(timer)},[load])
  const restore = async version => {
    if (!confirm('Restore the saved version of '+version.label+' to live content? The current version will be saved first.')) return
    setBusy(true);setError('');setNotice('')
    try {await restoreContentVersion(version.id);clear();setNotice('Version restored.');await load()}
    catch(err){setError(err.message);setBusy(false)}
  }
  return <section>
    <h1 className="text-2xl font-bold font-mono mb-2">CONTENT HISTORY</h1>
    <p className="text-sm text-text-secondary mb-6">Review up to 100 recent pre-change snapshots. Restoring changes live content and saves the current version first. New history begins after deployment.</p>
    <div className="flex flex-wrap gap-3 mb-5"><input aria-label="Filter content history" placeholder="Search content history" className="bg-dark-bg border border-dark-border p-2" value={filter} onChange={e=>setFilter(e.target.value)}/><button disabled={busy} className="btn-secondary" onClick={load}>Refresh</button></div>
    {error && <p role="alert" className="text-accent-2 mb-4">{error}</p>}
    {notice && <p role="status" className="text-accent mb-4">{notice}</p>}
    {busy && <p role="status">Loading versions…</p>}
    {!busy && !error && !versions.length && <p>No versions yet. Edit or delete existing content to start recording them.</p>}
    <div className="space-y-4">
      {versions.filter(item => (item.label+' '+item.collection).toLowerCase().includes(filter.toLowerCase())).map(item => <article className="border border-dark-border bg-dark-surface p-4" key={item.id}>
        <h2 className="font-semibold break-words">{item.label}</h2>
        <p className="text-xs text-text-muted mt-1">{item.collection} · Before {item.action} · {item.createdAt?.toDate().toLocaleString()} · {item.actor}</p>
        <details className="my-3"><summary className="cursor-pointer text-accent">View saved version</summary><pre className="text-xs whitespace-pre-wrap break-all mt-2 max-h-72 overflow-auto">{JSON.stringify(item.snapshot,null,2)}</pre></details>
        <button className="btn-secondary" disabled={busy} onClick={()=>restore(item)}>Restore version</button>
      </article>)}
    </div>
  </section>
}
