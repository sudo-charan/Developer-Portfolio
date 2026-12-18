import { useCallback, useEffect, useState } from 'react'
import { listMedia } from '../../firebase/mediaServices'
import MediaUpload from '../components/MediaUpload'

export default function MediaPage() {
  const [files, setFiles] = useState([])
  const [next, setNext] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState('')
  const load = useCallback(async (token) => {
    setBusy(true); setError('')
    try {
      const result = await listMedia(token)
      setFiles(previous => token ? [...previous, ...result.items] : result.items)
      setNext(result.next || null)
    } catch (err) { setError(err.message || 'Unable to load media.') }
    finally { setBusy(false) }
  }, [])
  useEffect(() => { const timer = setTimeout(load, 0); return () => clearTimeout(timer) }, [load])
  const copy = async file => {
    try { await navigator.clipboard.writeText(file.url); setCopied(file.path) }
    catch { setError('Could not copy the link. Open the file to copy its URL.') }
  }
  return <section>
    <h1 className="text-2xl font-bold font-mono mb-6">MEDIA LIBRARY</h1>
    <div className="border border-dark-border bg-dark-surface p-6 mb-6"><MediaUpload multiple onUploaded={() => load()} /></div>
    {error && <p role="alert" className="text-accent-2 mb-4">{error}</p>}
    <button type="button" className="btn-secondary mb-4" disabled={busy} onClick={() => load()}>Refresh</button>
    {busy && <p role="status">Loading media…</p>}
    {!files.length && !busy && !error && <p>No files in the media library yet.</p>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {files.map(file => <article key={file.path} className="border border-dark-border bg-dark-surface p-4 min-w-0">
        {file.type?.startsWith('image/') ? <img src={file.url} alt={file.name} loading="lazy" className="aspect-video w-full object-contain mb-3"/> : <p className="mb-3 text-accent">PDF document</p>}
        <p className="break-all text-sm">{file.name}</p><p className="text-text-muted text-xs">{Math.ceil(file.size / 1024)} KB</p>
        <div className="flex gap-4 mt-3"><a href={file.url} target="_blank" rel="noopener noreferrer" className="text-accent underline">Open</a><button onClick={() => copy(file)} className="text-accent underline">{copied === file.path ? 'Copied' : 'Copy URL'}</button></div>
      </article>)}
    </div>
    {next && <button className="btn-secondary mt-4" disabled={busy} onClick={() => load(next)}>Load more</button>}
  </section>
}
