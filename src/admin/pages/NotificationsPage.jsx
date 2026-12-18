import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useUnreadMessageCount } from '../hooks/useUnreadMessageCount'
import SystemStatus from '../components/SystemStatus'
import LinkHealth from '../components/LinkHealth'
export default function NotificationsPage() {
  const unread=useUnreadMessageCount()
  const [services,setServices]=useState(null)
  const [links,setLinks]=useState(null)
  const failures=Object.entries(services || {}).filter(([,value])=>['error','warning'].includes(value.status))
  const linkIssues=(links || []).filter(item=>item.status!=='Reachable')
  return <section>
    <h1 className="text-2xl font-bold font-mono mb-2">NOTIFICATIONS</h1>
    <p className="text-sm text-text-secondary mb-6">In-app alerts from your current inbox and service checks. These are not background push or email notifications.</p>
    <div aria-live="polite" className="border border-dark-border bg-dark-surface p-5 mb-6 space-y-3">
      <Link to="/admin/messages" className="block text-accent underline">{unread ? unread+' unread contact messages' : 'No unread contact messages reported'}</Link>
      {!services ? <p>Checking service availability…</p> : !failures.length ? <p>All checked services available.</p> : failures.map(([name,value])=><p key={name} className="text-accent-2">{name}: {value.value}</p>)}
      {!links ? <p className="text-text-muted">Run the link check below to check for link issues.</p> : <p>{linkIssues.length} links need review (including unverified or restricted requests).</p>}
    </div>
    <div className="grid gap-6 lg:grid-cols-2"><SystemStatus onResult={setServices}/><LinkHealth onResult={setLinks}/></div>
  </section>
}
