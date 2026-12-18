import { initializeApp, getApps, getApp } from '@firebase/app'
import { getAuth, connectAuthEmulator } from '@firebase/auth'
import { getFirestore, connectFirestoreEmulator } from '@firebase/firestore'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

let app = null
try {
  if (!firebaseConfig.apiKey || !firebaseConfig.projectId) throw new Error('Firebase configuration is missing')
  const hasExisting = getApps().length > 0
  app = hasExisting ? getApp() : initializeApp(firebaseConfig)
} catch (error) {
  console.error('Firebase initialization error:', error)
}

export const auth = app ? getAuth(app) : null
export const db = app ? getFirestore(app) : null

// Isolated browser tests only; production builds can never connect to emulators.
export const localEmulator = import.meta.env.DEV && import.meta.env.VITE_PORTFOLIO_EMULATOR === 'true'
  && firebaseConfig.projectId === 'demo-portfolio-e2e'
  && typeof window !== 'undefined' && ['127.0.0.1', 'localhost'].includes(window.location.hostname)

if (localEmulator && auth && db) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
}

export default app
