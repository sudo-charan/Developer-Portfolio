import { getStorage, connectStorageEmulator, ref, uploadBytes, getDownloadURL, list, getMetadata, updateMetadata } from '@firebase/storage'
import { getIdTokenResult } from '@firebase/auth'
import app, { auth, localEmulator } from './config'
const imageTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
export const validateMedia = (file, kind = 'any') => {
  if (!file || !file.size || file.size > 10 * 1024 * 1024) throw new Error('Choose a file between 1 byte and 10 MB.')
  const pdf = file.type === 'application/pdf'
  if ((kind === 'image' && !imageTypes.has(file.type)) || (kind === 'pdf' && !pdf) || (!pdf && !imageTypes.has(file.type))) throw new Error('Choose a JPEG, PNG, WebP, GIF or PDF of the required type.')
}
let emulatorConnected = false
async function adminStorage() {
  if (!app || !auth?.currentUser || !(await getIdTokenResult(auth.currentUser, true)).claims.admin) throw new Error('Admin authentication is required.')
  const storage = getStorage(app)
  if (localEmulator && !emulatorConnected) { connectStorageEmulator(storage, "127.0.0.1", 9199); emulatorConnected = true }
  return storage
}
// Project screenshots retain aspect ratio and are resized only when it saves bytes.
export async function optimizeProjectImage(file) {
  if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size < 150_000 || typeof createImageBitmap !== 'function') return file
  let bitmap
  try {
    bitmap = await createImageBitmap(file)
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) return file
    ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
    const blob = await new Promise(resolve => canvas.toBlob(resolve,'image/webp',0.86))
    if (blob?.type !== 'image/webp' || blob.size >= file.size) return file
    return new File([blob],file.name.replace(/\.[^.]+$/,'')+'.webp',{type:'image/webp'})
  } catch { return file }
  finally { bitmap?.close() }
}
export async function uploadMedia(file, kind = 'any') {
  validateMedia(file, kind)
  if (kind === 'image') file = await optimizeProjectImage(file)
  const storage = await adminStorage()
  const name = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-120)
  const target = ref(storage, 'portfolioMedia/' + crypto.randomUUID() + '-' + name)
  await uploadBytes(target, file, { contentType: file.type })
  return { url: await getDownloadURL(target), name, path: target.fullPath }
}
export async function listMedia(pageToken) {
  const storage = await adminStorage()
  const result = await list(ref(storage, 'portfolioMedia'), { maxResults: 40, ...(pageToken ? { pageToken } : {}) })
  const items = await Promise.all(result.items.map(async item => {
    const [url, metadata] = await Promise.all([getDownloadURL(item), getMetadata(item)])
    return { url, path: item.fullPath, name: item.name.replace(/^[0-9a-f-]{36}-/, ''), label: metadata.customMetadata?.label || '', category: metadata.customMetadata?.category || '', type: metadata.contentType, size: metadata.size }
  }))
  return { items, next: result.nextPageToken }
}
export async function checkMediaStorage() {
  const storage = await adminStorage()
  await list(ref(storage, 'portfolioMedia'), { maxResults: 1 })
}

export async function organizeMedia(path, label, category) {
  if (typeof path !== 'string' || !/^portfolioMedia\/[^/]+$/.test(path)) throw new Error('Invalid media path.')
  const storage = await adminStorage()
  const target = ref(storage,path)
  const metadata = await getMetadata(target)
  await updateMetadata(target,{customMetadata:{...metadata.customMetadata,label:String(label).trim().slice(0,120),category:String(category).trim().slice(0,60)}})
}
