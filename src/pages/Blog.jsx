import { useState } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Calendar, Clock, Search, ArrowUpRight, Terminal } from 'lucide-react'
import { useBlogPosts } from '../hooks/useFirestore'
import { formatFirestoreDate } from '../utils/format'
import BlogCardSkeleton from '../components/blog/BlogCardSkeleton'
import usePageMetadata, { SITE_ORIGIN } from '../hooks/usePageMetadata'

function BlogCover({ post }) {
  const [failed, setFailed] = useState(false)
  return post.coverImage && !failed ? (
    <img src={post.coverImage} alt={post.title} loading="lazy" decoding="async" onError={() => setFailed(true)} className="portfolio-media w-full aspect-video object-cover mb-5" />
  ) : (
    <div className="portfolio-media portfolio-media-fallback aspect-video mb-5" aria-hidden="true"><Terminal size={42} strokeWidth={1.2} /></div>
  )
}

export default function Blog() {
  const { data: posts = [], loading, error } = useBlogPosts('published')
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  usePageMetadata({
    title: 'Blog | Charanraj M',
    description: 'Articles and research notes on cybersecurity, AI, web development, and technology by Charanraj M.',
    path: '/blog',
    structuredData: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Insights & Research',
      url: `${SITE_ORIGIN}/blog`,
      description: 'Articles and research notes on cybersecurity, AI, web development, and technology.',
    },
  })

  const published = posts || []
  const categories = ['all', ...new Set(published.map((p) => p.category).filter(Boolean))]

  const filtered = published.filter((post) => {
    const matchesSearch = !search ||
      post.title?.toLowerCase().includes(search.toLowerCase()) ||
      post.excerpt?.toLowerCase().includes(search.toLowerCase())
    const matchesCategory = !categories.includes(selectedCategory) || selectedCategory === 'all' || post.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  return (
    <div className="min-h-screen bg-dark-bg pt-32 pb-20">
      <div className="portfolio-container px-5 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10"
        >
          <p className="section-label">Blog</p>
          <h1 className="portfolio-blog-heading mb-5">Insights & Research</h1>
          <p className="text-text-secondary text-lg max-w-2xl">
            Thoughts on cybersecurity, AI, web development, and technology.
          </p>
        </motion.div>

        <div className="portfolio-card flex flex-col sm:flex-row gap-4 mb-8 p-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" size={18} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search posts..."
              aria-label="Search blog posts"
              className="w-full pl-10 pr-4 py-3 portfolio-field placeholder:text-text-muted"
            />
          </div>
          <label htmlFor="category-filter" className="sr-only">Filter by category</label>
          <select
            id="category-filter"
            value={categories.includes(selectedCategory) ? selectedCategory : "all"}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-4 py-3 portfolio-field"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'all' ? 'All Categories' : cat}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="grid md:grid-cols-2 gap-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="portfolio-card overflow-hidden p-2">
                <BlogCardSkeleton />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="portfolio-empty">
            Failed to load blog posts. Please try again later.
          </div>
        ) : filtered.length === 0 ? (
          <div className="portfolio-empty">
            No posts found.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {filtered.map((post, index) => (
              <motion.article
                key={post.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.05 }}
                className="portfolio-card group p-5 sm:p-6 flex flex-col"
              >
                <BlogCover key={post.coverImage || post.id} post={post} />
                <div className="flex flex-wrap items-center gap-3 mb-3">
                  {post.category && (
                    <span className="portfolio-chip">
                      {post.category}
                    </span>
                  )}
                  <span className="text-xs text-text-muted flex items-center gap-1">
                    <Calendar size={12} />
                     {formatFirestoreDate(post.publishedAt)}
                  </span>
                  {post.readingTime && (
                    <span className="text-xs text-text-muted flex items-center gap-1">
                      <Clock size={12} />
                      {post.readingTime} min read
                    </span>
                  )}
                </div>
                <Link to={`/blog/${post.id}`}>
                  <h2 className="text-2xl font-bold mb-3 group-hover:text-accent transition-colors line-clamp-2">
                    {post.title}
                  </h2>
                </Link>
                <p className="text-text-secondary text-sm line-clamp-3 mb-4">
                  {post.excerpt || post.content?.substring(0, 150)}
                </p>
                <Link
                  to={`/blog/${post.id}`}
                  className="mt-auto flex items-center gap-2 text-accent text-sm font-medium hover:underline"
                >
                  Read more <ArrowUpRight size={15} />
                </Link>
              </motion.article>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
