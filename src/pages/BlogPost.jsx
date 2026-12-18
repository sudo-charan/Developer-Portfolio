import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, Calendar, Clock } from 'lucide-react'
import { useBlogPost } from '../hooks/useFirestore'
import { formatFirestoreDate } from '../utils/format'
import BlogPostSkeleton from '../components/blog/BlogPostSkeleton'
import MarkdownRenderer from '../components/blog/MarkdownRenderer'
import usePageMetadata, { SITE_ORIGIN, toIsoDate } from '../hooks/usePageMetadata'

function ArticleCover({ src, title }) {
  const [failed, setFailed] = useState(false)
  if (!src || failed) return null
  return <img src={src} alt={title} decoding="async" onError={() => setFailed(true)} className="portfolio-media w-full aspect-video object-cover mb-8" />
}

export default function BlogPost() {
  const { id } = useParams()
  const { data: post, loading, error } = useBlogPost(id)
  const description = post?.excerpt || post?.content?.replace(/[#*_`[\]()]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160) ||
    'Read articles and research notes on cybersecurity, AI, web development, and technology by Charanraj M.'
  const publishedAt = toIsoDate(post?.publishedAt)
  usePageMetadata({
    title: post?.title ? `${post.title} | Charanraj M` : 'Blog | Charanraj M',
    description,
    path: `/blog/${id || ''}`,
    image: post?.coverImage || undefined,
    type: 'article',
    noIndex: !loading && (!post || post.status !== 'published' || Boolean(error)),
    structuredData: post?.status === 'published' ? {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: post.title,
      description,
      image: post.coverImage || undefined,
      datePublished: publishedAt,
      author: {
        '@type': 'Person',
        name: 'Charanraj M',
        url: SITE_ORIGIN,
      },
      mainEntityOfPage: `${SITE_ORIGIN}/blog/${encodeURIComponent(id || '')}`,
    } : undefined,
  })

  if (loading) {
    return <BlogPostSkeleton />
  }

  if (error || !post || post.status !== 'published') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-dark-bg px-5 text-center">
        <h1 className="text-2xl font-bold mb-4">Post not found</h1>
        <p className="text-text-muted mb-4 text-sm">This post may have been removed or is no longer available.</p>
        <Link to="/blog" className="text-accent hover:underline">← Back to blog</Link>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-dark-bg pt-32 pb-20">
      <div className="max-w-[820px] mx-auto px-5 sm:px-8">
        <Link to="/blog" className="inline-flex items-center gap-2 text-text-muted hover:text-accent transition-colors mb-8">
          <ArrowLeft size={16} />
          Back to blog
        </Link>

        <motion.article
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <ArticleCover key={post.coverImage || id} src={post.coverImage} title={post.title} />

          <div className="flex flex-wrap items-center gap-4 mb-6">
            {post.category && (
              <span className="portfolio-chip">
                {post.category}
              </span>
            )}
            <span className="text-sm text-text-muted flex items-center gap-1">
              <Calendar size={14} />
              {formatFirestoreDate(post.publishedAt)}
            </span>
            {post.readingTime && (
              <span className="text-sm text-text-muted flex items-center gap-1">
                <Clock size={14} />
                {post.readingTime} min read
              </span>
            )}
          </div>

          <h1 className="portfolio-blog-heading mb-8 text-text-primary">{post.title}</h1>

          <div className="mt-8 border-t border-dark-border pt-8">
            <MarkdownRenderer content={post.content} />
          </div>
        </motion.article>
      </div>
    </div>
  )
}
