import { useState } from 'react'
import { exportContent, validateBackup, restoreContent } from '../../firebase/backupServices'
import { useAdminCache } from '../hooks/useAdminCache'

export default function BackupPage() {
  const [backup, setBackup] = useState(null)
  const [count, setCount] = useState(0)
  const [confirmed, setConfirmed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const { clear } = useAdminCache()
  const report = async action => {
    setBusy(true); setError(''); setMessage('')
    try { await action() } catch (err) { setError(err.message || 'Operation failed.') } finally { setBusy(false) }
  }
  const download = () => report(async () => {
    const data = await exportContent()
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a'); link.href = url; link.download = 'portfolio-content-' + new Date().toISOString().slice(0,10) + '.json'; link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setMessage('Content export prepared.')
  })
  const select = event => report(async () => {
    setBackup(null); setCount(0); setConfirmed(false)
    const file = event.target.files?.[0]
    if (!file || file.size > 5 * 1024 * 1024) throw new Error('Choose a JSON backup under 5 MB.')
    const parsed = JSON.parse(await file.text())
    const entries = validateBackup(parsed)
    setCount(entries.length); setBackup(parsed)
  })
  const restore = () => report(async () => {
    if (!backup || !confirmed) return
    const restored = await restoreContent(backup); clear(); setBackup(null); setCount(0); setConfirmed(false)
    setMessage('Restored ' + restored + ' documents.')
  })
  return <section>
    <h1 className="text-2xl font-bold font-mono mb-6">CONTENT BACKUP</h1>
    <div className="border border-dark-border bg-dark-surface p-6 space-y-4">
      <p>Export portfolio content and settings, including blog drafts. Account details, contact messages, activity records and media files are excluded.</p>
      <button type="button" className="btn-primary" disabled={busy} onClick={download}>Export JSON</button>
      <hr className="border-dark-border"/>
      <label className="block">Select backup JSON<input className="block mt-2 max-w-full" type="file" accept=".json,application/json" onChange={select} disabled={busy}/></label>
      {backup && <div className="space-y-3"><p role="status">{count} documents ready. Restore merges existing IDs and may overwrite their fields; it never deletes other documents. Export a fresh backup first.</p>
        <label className="flex gap-2 items-center"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)}/>I understand that matching content will be overwritten.</label>
        <button type="button" className="btn-primary" disabled={!confirmed || busy} onClick={restore}>Restore content</button></div>}
      {busy && <p role="status">Working…</p>}{error && <p role="alert" className="text-accent-2">{error}</p>}{message && <p role="status">{message}</p>}
    </div>
  </section>
}
