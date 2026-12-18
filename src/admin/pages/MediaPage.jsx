import { useCallback, useEffect, useState } from 'react'
import { listMedia,organizeMedia } from '../../firebase/mediaServices'
import { scanMediaReferences } from '../../firebase/adminWorkspace'
import { hasMediaReference } from '../../domain/adminWorkspace'
import MediaUpload from '../components/MediaUpload'

export default function MediaPage() {
  const [files, setFiles] = useState([])
  const [next, setNext] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState('')
  const [filter,setFilter] = useState('')
  const [kind,setKind] = useState('all')
  const [references,setReferences] = useState(null)
  const [editing,setEditing] = useState(null)
  const [label,setLabel] = useState('')
  const [category,setCategory] = useState('')
  const load = useCallback(async (token) => {
    setBusy(true); setError('')
    try {
      const result = await listMedia(token)
      setFiles(previous => token ? [...previous, ...result.items] : result.items)
      setNext(result.next || null)
      setReferences(null)
    } catch (err) { setError(err.message || 'Unable to load media.') }
    finally { setBusy(false) }
  }, [])
  useEffect(() => { const timer = setTimeout(load, 0); return () => clearTimeout(timer) }, [load])
  const copy = async file => {
    try { await navigator.clipboard.writeText(file.url); setCopied(file.path) }
    catch { setError('Could not copy the link. Open the file to copy its URL.') }
  }
  const scan = async () => {
    setBusy(true);setError('');setReferences(null)
    try {setReferences(await scanMediaReferences())}
    catch(err){setError('Reference scan incomplete: '+err.message)}
    finally{setBusy(false)}
  }
  const save = async file => {
    setBusy(true); setError('')
    try {await organizeMedia(file.path,label,category);setFiles(prev=>prev.map(item=>item.path===file.path ? {...item,label:label.trim(),category:category.trim()} : item));setEditing(null)}
    catch(err){setError(err.message)}
    finally{setBusy(false)}
  }
  const visible = files.filter(file => (kind === 'all' || kind === 'images' && file.type?.startsWith('image/') || kind === 'pdf' && file.type === 'application/pdf') && (file.name+' '+file.label+' '+file.category).toLowerCase().includes(filter.toLowerCase()))
  return <section>
    <h1 className="text-2xl font-bold font-mono mb-6">MEDIA LIBRARY</h1>
    <div className="border border-dark-border bg-dark-surface p-6 mb-6"><MediaUpload multiple onUploaded={() => load()} /></div>
    {error && <p role="alert" className="text-accent-2 mb-4">{error}</p>}
    <div className="flex flex-wrap gap-3 mb-4">
      <input aria-label="Search loaded media" placeholder="Search name or category" value={filter} onChange={e=>setFilter(e.target.value)} className="border border-dark-border bg-dark-bg p-2 max-w-full"/>
      <select aria-label="File type" value={kind} onChange={e=>setKind(e.target.value)} className="border border-dark-border bg-dark-bg p-2"><option value="all">All files</option><option value="images">Images</option><option value="pdf">PDF documents</option></select>
      <button type="button" className="btn-secondary" disabled={busy} onClick={() => load()}>Refresh</button>
      <button type="button" className="btn-secondary" disabled={busy} onClick={scan}>Scan references</button>
    </div>
    {references && <p className="text-sm text-text-secondary mb-4">Checked current content, drafts and version history. “No known reference” does not guarantee a file is unused on external sites. No files are deleted.</p>}
    {busy && <p role="status">Loading media…</p>}
    {!visible.length && !busy && !error && <p>No matching files in the loaded media library.</p>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {visible.map(file => <article key={file.path} className="border border-dark-border bg-dark-surface p-4 min-w-0">
        {file.type?.startsWith('image/') ? <img src={file.url} alt={file.label || file.name} loading="lazy" className="aspect-video w-full object-contain mb-3"/> : <p className="mb-3 text-accent">PDF document</p>}
        <p className="break-all text-sm font-semibold">{file.label || file.name}</p><p className="text-text-muted text-xs break-all">{file.name} · {Math.ceil(file.size / 1024)} KB {file.category && ' · '+file.category}</p>
        {references && <p className="text-xs mt-2">{references.some(data=>hasMediaReference(data,file)) ? 'Referenced in portfolio content' : 'No known reference'}</p>}
        <div className="flex flex-wrap gap-4 mt-3"><a href={file.url} target="_blank" rel="noopener noreferrer" className="text-accent underline">Open</a><button onClick={() => copy(file)} className="text-accent underline">{copied === file.path ? 'Copied' : 'Copy URL'}</button><button onClick={()=>{setEditing(file.path);setLabel(file.label || '');setCategory(file.category || '')}} className="text-accent underline">Organize</button></div>
        {editing===file.path && <div className="mt-3 space-y-2">
          <label className="block text-xs">Display name<input className="block border border-dark-border bg-dark-bg p-2 w-full" value={label} maxLength={120} onChange={e=>setLabel(e.target.value)}/></label>
          <label className="block text-xs">Category<input className="block border border-dark-border bg-dark-bg p-2 w-full" value={category} maxLength={60} onChange={e=>setCategory(e.target.value)}/></label>
          <div className="flex flex-wrap gap-2"><button className="btn-primary" disabled={busy} onClick={()=>save(file)}>Save organization</button><button className="btn-secondary" onClick={()=>setEditing(null)}>Cancel</button></div>
          <p className="text-xs text-text-muted">Display names do not change public file URLs.</p>
        </div>}
      </article>)}
    </div>
    {next && <button className="btn-secondary mt-4" disabled={busy} onClick={() => load(next)}>Load more</button>}
  </section>
}
