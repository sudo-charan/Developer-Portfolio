import { useState } from 'react'
import { getProjects, getSettings } from '../../firebase/services'
export default function LinkHealth({ onResult }) {
  const [checks, setChecks] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const check = async () => {
    setBusy(true); setError('')
    try {
      const [projects, settings] = await Promise.all([getProjects(), getSettings()])
      const links = [...projects.flatMap(project => [['Source: ' + project.name, project.github], ['Demo: ' + project.name, project.demo], ['Image: ' + project.name, project.image]]), ['Resume', settings?.resumeUrl], ...Object.entries(settings?.socialLinks || {}).filter(([key]) => key !== 'email')]
        .filter(([, url]) => url).slice(0, 60)
      const results = []
      for (let i = 0; i < links.length; i += 6) {
        results.push(...await Promise.all(links.slice(i,i+6).map(async ([label, url]) => {
          try {
            const parsed = new URL(url)
            if (parsed.protocol !== 'https:') return { label, status: 'Invalid HTTPS URL' }
            const response = await fetch(parsed.href, { method:'HEAD', mode:'cors', credentials:'omit', signal:AbortSignal.timeout(5000) })
            return { label, url: parsed.href, status: response.ok ? 'Reachable' : 'HTTP ' + response.status }
          } catch { return { label, status: 'Unverified — blocked or unavailable' } }
        })))
      }
      setChecks(results)
      onResult?.(results)
    } catch (err) { setError(err.message || 'Link check failed.') }
    finally { setBusy(false) }
  }
  return <section className="border border-dark-border bg-dark-surface p-6">
    <h2 className="font-semibold font-mono mb-3">LINK HEALTH</h2>
    <p className="text-sm text-text-secondary mb-4">Check public project and profile links. Some sites restrict browser requests; unverified does not necessarily mean broken.</p>
    <button type="button" className="btn-secondary" disabled={busy} onClick={check}>{busy ? 'Checking…' : 'Check links'}</button>
    {error && <p role="alert">{error}</p>}
    <ul className="mt-3 space-y-2">{checks.map((item,i) => <li key={i} className="text-sm flex justify-between gap-4 flex-wrap"><span>{item.label}</span><span className="text-text-muted">{item.status}</span></li>)}</ul>
  </section>
}
