const SITE_URL = 'https://charanrajofficial.vercel.app'
import { fetchPublicDocuments } from '../server/publicFirestore.js'

function xmlEscape(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

function publishedDate(fields) {
  const value = fields?.publishedAt
  const raw = value?.timestampValue || value?.stringValue
  if (!raw) return ''
  const date = new Date(raw)
  return Number.isNaN(date.getTime()) ? '' : date.toISOString()
}

async function getPublicEntries(projectId, apiKey, collection = 'blogPosts') {
  return (await fetchPublicDocuments(projectId, apiKey, collection))
    .map(document => ({ id:document.name?.split('/').pop(), publishedAt:publishedDate(document.fields) }))
    .filter(entry => entry.id)
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).send('Method not allowed.')
  }

  const projectId = process.env.VITE_FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID
  if (!projectId) {
    return res.status(503).send('Sitemap is temporarily unavailable.')
  }

  try {
    const [posts, projects] = await Promise.all([getPublicEntries(projectId, process.env.VITE_FIREBASE_API_KEY), getPublicEntries(projectId, process.env.VITE_FIREBASE_API_KEY, "projects")])
    const entries = [
      { path: '/', lastmod: '' },
      { path: '/blog', lastmod: '' },
      ...projects.map(project => ({ path: '/projects/' + encodeURIComponent(project.id), lastmod: '' })),
      ...posts.map((post) => ({
        path: `/blog/${encodeURIComponent(post.id)}`,
        lastmod: post.publishedAt,
      })),
    ]
    const urls = entries.map(({ path, lastmod }) => {
      const lastModified = lastmod ? `<lastmod>${xmlEscape(lastmod)}</lastmod>` : ''
      return `<url><loc>${xmlEscape(new URL(path, SITE_URL).href)}</loc>${lastModified}</url>`
    })

    res.setHeader('Content-Type', 'application/xml; charset=utf-8')
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400')
    return res.status(200).send(
      `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`,
    )
  } catch (error) {
    console.error('Failed to generate sitemap:', error)
    return res.status(503).send('Sitemap is temporarily unavailable.')
  }
}
