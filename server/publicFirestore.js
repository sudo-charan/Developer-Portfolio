const MAX_PAGES = 20
const PAGE_SIZE = 1000
const supported = new Set(['projects','blogPosts','settings'])
const endpoint = (projectId, path) => new URL('https://firestore.googleapis.com/v1/projects/' + encodeURIComponent(projectId) + '/databases/(default)/documents' + path)

async function request(url, apiKey, options = {}) {
  if (apiKey) url.searchParams.set('key', apiKey)
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(8000) })
  if (!response.ok) throw new Error('Firestore public content request failed: ' + response.status)
  return response.json()
}

export async function fetchPublicDocuments(projectId, apiKey, collection) {
  if (!projectId) return []
  if (!supported.has(collection)) throw new Error('Unsupported public collection.')
  if (collection === 'blogPosts') {
    // Firestore rules permit only published documents; an unfiltered list can be rejected
    // when draft/scheduled posts exist. Make the access constraint part of the query.
    const entries = await request(endpoint(projectId, ':runQuery'), apiKey, {
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({structuredQuery:{from:[{collectionId:'blogPosts'}],
        where:{fieldFilter:{field:{fieldPath:'status'},op:'EQUAL',value:{stringValue:'published'}}},
        limit:MAX_PAGES * PAGE_SIZE}}),
    })
    return entries.filter(entry=>entry.document?.fields?.status?.stringValue==='published').map(entry=>entry.document)
  }
  const result=[]
  let pageToken
  for (let i=0;i<MAX_PAGES;i++) {
    const url=endpoint(projectId,'/'+collection)
    url.searchParams.set('pageSize',String(PAGE_SIZE))
    if (pageToken) url.searchParams.set('pageToken',pageToken)
    const page=await request(url,apiKey)
    result.push(...(page.documents || []))
    pageToken=page.nextPageToken
    if (!pageToken) return result
  }
  throw new Error('Public content exceeded pagination limit.')
}
