import { useState, useEffect, useCallback, useRef } from 'react'
import { motion } from 'framer-motion'
import { RefreshCw } from 'lucide-react'
import { withTimeout } from '../../firebase/errors'
import { checkMediaStorage } from '../../firebase/mediaServices'
import app, { db, auth } from '../../firebase/config'
import StatusIndicator from '../components/StatusIndicator'

const FIRESTORE_CHECK_COLLECTION = 'settings'
const FIRESTORE_CHECK_DOC = 'general'

async function checkFirestore() {
  if (!db) return { status: 'error', value: 'NOT INITIALIZED' }
  try {
    const { doc, getDocFromServer } = await import('@firebase/firestore')
    const docRef = doc(db, FIRESTORE_CHECK_COLLECTION, FIRESTORE_CHECK_DOC)
    await withTimeout(getDocFromServer(docRef), 10000)
    return { status: 'online', value: 'CONNECTED' }
  } catch (err) {
    console.error('[SystemStatus] Firestore check failed:', err)
    return { status: 'error', value: 'CONNECTION ERROR' }
  }
}

async function checkStorage() {
  if (!app) return { status: 'error', value: 'NOT INITIALIZED' }
  try {
    await withTimeout(checkMediaStorage(), 10000)
    return { status: 'online', value: 'AVAILABLE' }
  } catch (err) {
    console.error('[SystemStatus] Storage check failed:', err)
    return { status: 'warning', value: 'UNAVAILABLE / PERMISSION REQUIRED' }
  }
}

export default function SystemStatus({ onResult }) {
  const [status, setStatus] = useState({
    firebase: { status: 'loading', value: 'CHECKING' },
    firestore: { status: 'loading', value: 'CHECKING' },
    auth: { status: 'loading', value: 'CHECKING' },
    storage: { status: 'loading', value: 'CHECKING' },
    website: { status: 'online', value: 'ONLINE' },
  })

  const isMountedRef = useRef(true)

  const runChecks = useCallback(async () => {
    if (!isMountedRef.current) return
    const firebaseStatus = db ? { status: 'online', value: 'INITIALIZED' } : { status: 'error', value: 'NOT INITIALIZED' }
    const authStatus = auth?.currentUser ? { status: 'online', value: 'SIGNED IN' } : { status: 'error', value: 'NO ACTIVE SESSION' }
    const [firestoreStatus, storageStatus] = await Promise.all([checkFirestore(), checkStorage()])

    if (isMountedRef.current) {
      const result = {
        firebase: firebaseStatus,
        firestore: firestoreStatus,
        auth: authStatus,
        storage: storageStatus,
        website: { status: 'online', value: 'ONLINE' },
      }
      setStatus(result)
      onResult?.(result)
    }
  }, [onResult])

  useEffect(() => {
    isMountedRef.current = true
    runChecks()
    return () => {
      isMountedRef.current = false
    }
  }, [runChecks])

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="border border-dark-border bg-dark-surface p-6"
    >
      <div className="flex items-center justify-between mb-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-text-muted">System Status</p>
        <button
          onClick={runChecks}
          className="p-1.5 border border-dark-border hover:border-accent hover:text-accent transition-colors"
          aria-label="Refresh system status"
        >
          <RefreshCw size={12} />
        </button>
      </div>
      <div className="space-y-4">
        <StatusIndicator label="Firebase" status={status.firebase.status} value={status.firebase.value} />
        <StatusIndicator label="Firestore" status={status.firestore.status} value={status.firestore.value} />
        <StatusIndicator label="Authentication" status={status.auth.status} value={status.auth.value} />
        <StatusIndicator label="Storage" status={status.storage.status} value={status.storage.value} />
        <StatusIndicator label="Website" status={status.website.status} value={status.website.value} />
      </div>
    </motion.div>
  )
}
