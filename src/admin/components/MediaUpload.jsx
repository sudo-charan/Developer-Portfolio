import { useRef, useState } from 'react'
import { uploadMedia } from '../../firebase/mediaServices'
export default function MediaUpload({ kind = 'any', multiple = false, onUploaded, label = 'Upload file', disabled = false, onBusy }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const input = useRef(null)
  async function upload(event) {
    const files = Array.from(event.target.files || [])
    if (!files.length) return
    setBusy(true); onBusy?.(true); setError('')
    try {
      if (files.length > 12) throw new Error('Select at most 12 files.')
      const result = []
      for (const file of files) result.push(await uploadMedia(file, kind))
      onUploaded(result)
    } catch (err) { setError(err.message || 'Upload failed.') }
    finally { setBusy(false); onBusy?.(false); if (input.current) input.current.value = '' }
  }
  return <div className="space-y-2">
    <label className="block text-xs font-medium text-text-secondary">{label}
      <input ref={input} className="block max-w-full mt-2 text-sm" type="file" accept={kind === 'pdf' ? 'application/pdf' : kind === 'image' ? 'image/jpeg,image/png,image/webp,image/gif' : 'image/jpeg,image/png,image/webp,image/gif,application/pdf'} multiple={multiple} disabled={disabled || busy} onChange={upload}/>
    </label>
    {kind === "image" && <p className="text-xs text-text-muted">Larger still images are optimized before upload when this reduces file size.</p>}
    {busy && <p role="status" className="text-sm">Uploading…</p>}
    {error && <p role="alert" className="text-accent-2 text-sm">{error}</p>}
  </div>
}
