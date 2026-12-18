import { collection, doc, getDocs, writeBatch, Timestamp, serverTimestamp } from '@firebase/firestore'
import { getIdTokenResult } from '@firebase/auth'
import { db, auth } from './config'
import { invalidatePublicCache } from '../hooks/publicCache'

const schemas = {
  projects: ['name','description','github','demo','image','images','caseStudy','tags','status','featured','createdAt','updatedAt','order','id'],
  skills: ['name','group','order','updatedAt','id','createdAt','category'],
  experience: ['title','company','location','startDate','endDate','description','order','createdAt','updatedAt','id'],
  education: ['degree','branch','institution','location','startYear','endYear','grade','description','order','createdAt','updatedAt','id'],
  certificates: ['name','issuer','year','category','verifyUrl','image','order','createdAt','updatedAt','id'],
  currentWork: ['title','description','status','order','createdAt','updatedAt','id'],
  blogPosts: ['title','content','excerpt','category','tags','status','readingTime','coverImage','publishedAt','scheduledAt','createdAt','updatedAt'],
  settings: ['hero','about','socialLinks','resumeUrl','sections','updatedAt'],
  siteContent: ['hero','about','updatedAt'],
}
async function assertAdmin() {
  if (!db || !auth?.currentUser || !(await getIdTokenResult(auth.currentUser, true)).claims.admin) throw new Error('Admin authentication required.')
}
function serialize(data) {
  return JSON.parse(JSON.stringify(data, (_, value) => value?.type === 'firestore/timestamp/1.0' ? { __timestamp: [value.seconds, value.nanoseconds] } : value))
}
function deserialize(value) {
  if (Array.isArray(value)) return value.map(deserialize)
  if (value && typeof value === 'object') {
    if (Array.isArray(value.__timestamp) && value.__timestamp.length === 2) return new Timestamp(...value.__timestamp)
    if (typeof value.seconds === 'number' && typeof value.nanoseconds === 'number' && Object.keys(value).every(key => ['seconds','nanoseconds','type'].includes(key))) return new Timestamp(value.seconds,value.nanoseconds)
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, deserialize(entry)]))
  }
  return value
}
export async function exportContent() {
  await assertAdmin()
  const collections = Object.fromEntries(await Promise.all(Object.keys(schemas).map(async name => {
    const snapshot = await getDocs(collection(db,name))
    return [name, snapshot.docs.map(item => ({ id: item.id, data: serialize(item.data()) }))]
  })))
  return { version: 1, exportedAt: new Date().toISOString(), collections }
}
export function validateBackup(backup) {
  if (backup?.version !== 1 || !backup.collections || typeof backup.collections !== 'object' || Array.isArray(backup.collections)) throw new Error('Unsupported backup format.')
  const entries = []
  for (const [name, records] of Object.entries(backup.collections)) {
    if (!Object.hasOwn(schemas, name) || !Array.isArray(records)) throw new Error('Unsupported collection: ' + name)
    const ids = new Set()
    for (const record of records) {
      const { id, data } = record || {}
      if (typeof id !== 'string' || !id || id.length > 500 || id.includes('/') || id === '.' || id === '..' || ids.has(id) || !data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Invalid or duplicate document ID in ' + name)
      if (Object.keys(data).some(key => !schemas[name].includes(key))) throw new Error('Unsupported fields in ' + name + '/' + id)
      if (name === 'settings' && id !== 'general' || name === 'siteContent' && id !== 'main') throw new Error('Unsupported settings document ID.')
      ids.add(id)
      entries.push({ name, id, data: deserialize(data) })
    }
  }
  if (!entries.length || entries.length > 400) throw new Error('Backup must contain 1–400 documents.')
  return entries
}
export async function restoreContent(backup) {
  await assertAdmin()
  const entries = validateBackup(backup)
  const batch = writeBatch(db)
  // Merge, never delete: new content remains intact and all rules still apply.
  entries.forEach(({ name, id, data }) => batch.set(doc(db,name,id), data, { merge: true }))
  batch.set(doc(collection(db,'adminActivity')), { action:'restored', collection:'backup', entityId:'content', label: 'Restored ' + entries.length + ' documents', actor: auth.currentUser.email || 'admin', createdAt: serverTimestamp() })
  await batch.commit()
  invalidatePublicCache()
  return entries.length
}
