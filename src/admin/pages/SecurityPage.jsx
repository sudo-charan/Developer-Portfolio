import { useState,useEffect,useCallback } from 'react'
import { getIdTokenResult,sendPasswordResetEmail } from '@firebase/auth'
import { auth } from '../../firebase/config'
import { getRecentAdminActivity } from '../../firebase/adminServices'
import { useAdminSession } from '../hooks/useAdminSession'
import { useAdminCache } from '../hooks/useAdminCache'
export default function SecurityPage() {
  const {user,logout}=useAdminSession()
  const {clear}=useAdminCache()
  const [token,setToken]=useState(null)
  const [events,setEvents]=useState([])
  const [busy,setBusy]=useState(true)
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')
  const load=useCallback(async()=>{
    setBusy(true);setError('')
    try{
      const [result,activity]=await Promise.all([getIdTokenResult(auth.currentUser,true),getRecentAdminActivity(100)])
      setToken(result);setEvents(activity.filter(item=>item.collection==='adminSession'&&item.action==='signed_in'))
    }catch(err){setError(err.message)}
    finally{setBusy(false)}
  },[])
  useEffect(()=>{const timer=setTimeout(load,0);return()=>clearTimeout(timer)},[load])
  const reset=async()=>{
    if(!user?.email || !confirm('Send a password reset email to your current admin account?')) return
    setBusy(true);setNotice('');setError('')
    try{await sendPasswordResetEmail(auth,user.email);setNotice('Password reset request sent. Check your inbox.')}
    catch(err){setError(err.message)}
    finally{setBusy(false)}
  }
  return <section>
    <h1 className="text-2xl font-bold font-mono mb-6">ACCOUNT SECURITY</h1>
    {error&&<p role="alert" className="text-accent-2 mb-4">{error}</p>}{notice&&<p role="status" className="text-accent mb-4">{notice}</p>}
    <div className="border border-dark-border bg-dark-surface p-5 space-y-3">
      <h2 className="font-semibold">Current session</h2>
      <p className="break-all">{user?.email}</p>
      <dl className="grid gap-2 text-sm">
        <div><dt className="text-text-muted">Email verification</dt><dd>{user?.emailVerified?'Verified':'Not verified'}</dd></div>
        <div><dt className="text-text-muted">Last sign-in (Firebase)</dt><dd>{user?.metadata?.lastSignInTime?new Date(user.metadata.lastSignInTime).toLocaleString():'Unavailable'}</dd></div>
        <div><dt className="text-text-muted">Admin claim</dt><dd>{token ? token.claims.admin === true ? 'Verified' : 'Not verified' : 'Not checked'}</dd></div>
        <div><dt className="text-text-muted">Token expiry</dt><dd>{token?.expirationTime?new Date(token.expirationTime).toLocaleString():'Unavailable'}</dd></div>
      </dl>
      <div className="flex flex-wrap gap-3"><button className="btn-secondary" disabled={busy} onClick={load}>Recheck session</button><button className="btn-secondary" disabled={busy||!user?.email} onClick={reset}>Send password reset</button><button className="btn-primary" onClick={()=>{clear();logout()}}>Sign out this session</button></div>
      <p className="text-xs text-text-muted">The existing inactivity timeout and periodic admin claim validation remain active. Other-device sessions and global revocation require a trusted backend and are not shown here.</p>
    </div>
    <div className="border border-dark-border bg-dark-surface p-5 mt-6">
      <h2 className="font-semibold mb-3">Recent successful admin logins</h2>
      {busy?<p role="status">Checking…</p>:events.length?events.map(event=><p className="text-sm break-all mb-2" key={event.id}>{event.actor} · {event.createdAt?.toDate().toLocaleString()}</p>):<p className="text-text-muted text-sm">No recorded logins in the recent activity window.</p>}
      <p className="text-xs text-text-muted mt-3">Best-effort records from this login screen, not a complete authentication audit.</p>
    </div>
  </section>
}
