import { describe, it, expect, vi } from 'vitest'
import { fetchPublicDocuments } from '../server/publicFirestore'
describe('public SEO data fetch', () => {
  it('queries published blog posts without reading drafts', async () => {
    const fetch = vi.fn().mockResolvedValue({ ok:true, json:async()=>[
      {document:{name:'posts/public',fields:{status:{stringValue:'published'}}}},
      {document:{name:'posts/draft',fields:{status:{stringValue:'draft'}}}},
    ] })
    vi.stubGlobal('fetch',fetch)
    try {
      const result=await fetchPublicDocuments('demo',null,'blogPosts')
      expect(result.map(d=>d.name)).toEqual(['posts/public'])
      expect(JSON.parse(fetch.mock.calls[0][1].body).structuredQuery.where.fieldFilter.value.stringValue).toBe('published')
    } finally { vi.unstubAllGlobals() }
  })
  it('follows pagination for public projects',async()=>{
    const fetch=vi.fn().mockResolvedValueOnce({ok:true,json:async()=>({documents:[{name:'one'}],nextPageToken:'next'})}).mockResolvedValueOnce({ok:true,json:async()=>({documents:[{name:'two'}]})})
    vi.stubGlobal('fetch',fetch)
    try {
      expect(await fetchPublicDocuments('demo',null,'projects')).toHaveLength(2)
      expect(fetch.mock.calls[1][0].searchParams.get('pageToken')).toEqual('next')
    } finally { vi.unstubAllGlobals() }
  })
})
