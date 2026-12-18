import { collection, doc, getDoc, getDocs, query, orderBy, limit, runTransaction, serverTimestamp, Timestamp, deleteDoc } from '@firebase/firestore'
import { getIdTokenResult } from '@firebase/auth'
import { db, auth } from './config'
import { CONTENT_ROUTES, draftPayload, contentLabel, stableJson } from '../domain/adminWorkspace'
import { invalidatePublicCache } from '../hooks/publicCache'
import { withTimeout } from './errors'

export async function requireWorkspaceAdmin() {
  if (!db || !auth?.currentUser || !(await getIdTokenResult(auth.currentUser,true)).claims.admin) throw new Error('Admin authentication is required.')
}
const validId = id => typeof id === 'string' && id.length > 0 && id.length <= 500 && !id.includes('/') && id !== '.' && id !== '..'
const validateTarget = (name,id) => {
  if (!Object.hasOwn(CONTENT_ROUTES,name) || !validId(id) || name === 'settings' && id !== 'general' || name === 'siteContent' && id !== 'main') throw new Error('Invalid content target.')
}
function activity(tx, action, name, id, label) {
  tx.set(doc(collection(db,'adminActivity')), { action, collection:name, entityId:id, label:String(label).slice(0,120), actor:auth.currentUser.email || 'admin', createdAt:serverTimestamp() })
}
export function recordContentVersion(tx, name, id, snapshot, action) {
  if (!Object.hasOwn(CONTENT_ROUTES,name) || !snapshot.exists()) return
  tx.set(doc(collection(db,'adminVersions')), { collection:name, entityId:id, label:contentLabel(snapshot.data(),id), action, snapshot:snapshot.data(), actor:auth.currentUser.email || 'admin', createdAt:serverTimestamp() })
}
export async function listContentVersions() {
  await requireWorkspaceAdmin()
  const result = await getDocs(query(collection(db,'adminVersions'),orderBy('createdAt','desc'),limit(100)))
  return result.docs.map(entry => ({...entry.data(),id:entry.id}))
}
export async function restoreContentVersion(id) {
  await requireWorkspaceAdmin()
  if (!validId(id)) throw new Error('Invalid version.')
  await withTimeout(runTransaction(db, async tx => {
    const version = await tx.get(doc(db,'adminVersions',id))
    if (!version.exists()) throw new Error('Version not found.')
    const { collection:name, entityId, snapshot, label } = version.data()
    validateTarget(name,entityId)
    const target = doc(db,name,entityId)
    const current = await tx.get(target)
    recordContentVersion(tx,name,entityId,current,'restored')
    tx.set(target,{...snapshot,updatedAt:serverTimestamp()})
    activity(tx,'restored',name,entityId,label)
  }),15000)
  invalidatePublicCache()
}
async function fingerprint(data) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(stableJson(data)))
  return Array.from(new Uint8Array(digest),b => b.toString(16).padStart(2,'0')).join('')
}
export async function saveAdminDraft(name, entityId, data, existingId = null) {
  await requireWorkspaceAdmin()
  const payload = draftPayload(name,data)
  if (entityId) validateTarget(name,entityId)
  if (existingId && !validId(existingId)) throw new Error('Invalid draft.')
  const draft = existingId ? doc(db,'adminDrafts',existingId) : doc(collection(db,'adminDrafts'))
  await withTimeout(runTransaction(db,async tx => {
    const existing = await tx.get(draft)
    if (existingId && (!existing.exists() || existing.data().collection !== name || existing.data().entityId !== (entityId || '') || existing.data().scheduledAt)) throw new Error('Draft is unavailable or scheduled. Cancel its schedule before editing.')
    let base = existing.exists() ? existing.data().base : ''
    if (!existing.exists() && entityId) {
      const current = await tx.get(doc(db,name,entityId))
      if (!current.exists()) throw new Error('Original content no longer exists.')
      base = await fingerprint(current.data())
    }
    tx.set(draft,{collection:name,entityId:entityId || '',payload,label:contentLabel(payload),base,updatedAt:serverTimestamp(),actor:auth.currentUser.email || 'admin'})
  }),15000)
  return draft.id
}
export async function listAdminDrafts() {
  await requireWorkspaceAdmin()
  const result = await getDocs(query(collection(db,'adminDrafts'),orderBy('updatedAt','desc'),limit(100)))
  return result.docs.map(entry => ({...entry.data(),id:entry.id}))
}
export async function getAdminDraft(id) {
  await requireWorkspaceAdmin()
  if (!validId(id)) throw new Error('Invalid draft.')
  const result = await getDoc(doc(db,'adminDrafts',id))
  if (!result.exists()) throw new Error('Draft not found.')
  return {...result.data(),id:result.id}
}
export async function discardAdminDraft(id) {
  await requireWorkspaceAdmin()
  if (!validId(id)) throw new Error('Invalid draft.')
  await deleteDoc(doc(db,'adminDrafts',id))
}
export async function publishAdminDraft(id, data, expectedCollection) {
  await requireWorkspaceAdmin()
  if (!validId(id)) throw new Error('Invalid draft.')
  await withTimeout(runTransaction(db,async tx => {
    const ref = doc(db,'adminDrafts',id)
    const result = await tx.get(ref)
    if (!result.exists()) throw new Error('Draft no longer exists.')
    const draft = result.data()
    if (draft.collection !== expectedCollection || draft.scheduledAt) throw new Error('Cancel its schedule before publishing manually.')
    const payload = draftPayload(draft.collection,data,true)
    const targetId = draft.entityId || id
    validateTarget(draft.collection,targetId)
    const target = doc(db,draft.collection,targetId)
    const previous = await tx.get(target)
    if (draft.entityId ? !previous.exists() || await fingerprint(previous.data()) !== draft.base : previous.exists()) throw new Error('The original content changed or was removed. Create a fresh draft to avoid overwriting it.')
    recordContentVersion(tx,draft.collection,targetId,previous,'published')
    const next = {...payload,updatedAt:serverTimestamp()}
    if (draft.entityId) tx.update(target,next)
    else tx.set(target,{...next,order:Date.now(),...(['projects','experience','education','certificates','currentWork'].includes(draft.collection) ? {createdAt:serverTimestamp()} : {})})
    activity(tx,'published',draft.collection,targetId,contentLabel(payload))
    tx.delete(ref)
  }),15000)
  invalidatePublicCache()
}
export async function scheduleProjectDraft(id,date) {
  await requireWorkspaceAdmin()
  if (!validId(id) || !(date instanceof Date) || !Number.isFinite(date.getTime()) || date.getTime() <= Date.now()) throw new Error('Choose a future publication time.')
  await withTimeout(runTransaction(db,async tx => {
    const ref = doc(db,'adminDrafts',id)
    const snapshot = await tx.get(ref)
    const draft = snapshot.data()
    if (!draft || draft.collection !== 'projects' || draft.entityId) throw new Error('Only new project drafts can be scheduled.')
    draftPayload('projects',draft.payload,true)
    tx.update(ref,{scheduledAt:Timestamp.fromDate(date),updatedAt:serverTimestamp()})
  }),15000)
}
export async function cancelDraftSchedule(id) {
  await requireWorkspaceAdmin()
  if (!validId(id)) throw new Error('Invalid draft.')
  await withTimeout(runTransaction(db,async tx => {
    const ref = doc(db,'adminDrafts',id)
    const snapshot = await tx.get(ref)
    if (!snapshot.exists()) throw new Error('Draft no longer exists.')
    const {scheduledAt: _, ...draft} = snapshot.data()
    tx.set(ref,{...draft,updatedAt:serverTimestamp()})
  }),15000)
}
export async function loadWorkspaceSearch() {
  await requireWorkspaceAdmin()
  const names = [...Object.keys(CONTENT_ROUTES), 'contactMessages', 'adminDrafts']
  const results = await Promise.allSettled(names.map(async name => {
    const snap = await getDocs(query(collection(db,name),limit(200)))
    return snap.docs.map(entry => {
      const data = entry.data()
      const label = name === 'adminDrafts' ? data.label : contentLabel(data,entry.id)
      return { id: entry.id,label,category:name,detail:[data.company,data.institution,data.group,data.description,data.subject,data.email,data.message,data.tags].filter(Boolean).join(' ').slice(0,3000), route:name === 'contactMessages' ? 'messages' : name === 'adminDrafts' ? 'drafts' : CONTENT_ROUTES[name],raw:data }
    })
  }))
  return {items:results.flatMap(result => result.status === 'fulfilled' ? result.value : []),failed:names.filter((_,i) => results[i].status === 'rejected')}
}
export async function scanMediaReferences() {
  await requireWorkspaceAdmin()
  const names = [...Object.keys(CONTENT_ROUTES),'adminDrafts','adminVersions']
  // No limits: only report a possible unused file when all scans succeed.
  const results = await Promise.all(names.map(name => getDocs(collection(db,name))))
  return results.flatMap(result => result.docs.map(entry => entry.data()))
}
