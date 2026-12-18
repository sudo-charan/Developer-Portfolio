import { getStorage, connectStorageEmulator, ref, uploadBytes, getDownloadURL, list, getMetadata } from '@firebase/storage'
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
export async function uploadMedia(file, kind = 'any') {
  validateMedia(file, kind)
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
    return { url, path: item.fullPath, name: item.name.replace(/^[0-9a-f-]{36}-/, ''), type: metadata.contentType, size: metadata.size }
  }))
  return { items, next: result.nextPageToken }
}
export async function checkMediaStorage() {
  const storage = await adminStorage()
  await list(ref(storage, 'portfolioMedia'), { maxResults: 1 })
}
