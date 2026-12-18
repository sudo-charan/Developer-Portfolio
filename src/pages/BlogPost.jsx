import { useParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, Calendar, Clock } from 'lucide-react'
import { useBlogPost } from '../hooks/useFirestore'
import { formatFirestoreDate } from '../utils/format'
import BlogPostSkeleton from '../components/blog/BlogPostSkeleton'
import MarkdownRenderer from '../components/blog/MarkdownRenderer'
import usePageMetadata, { SITE_ORIGIN, toIsoDate } from '../hooks/usePageMetadata'

export default function BlogPost() {
  const { id } = useParams()
  const { data: post, loading, error, retry } = useBlogPost(id)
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
      <div className="min-h-screen flex flex-col items-center justify-center bg-dark-bg">
        <h1 className="text-2xl font-bold mb-4">{error ? "Unable to load post" : "Post not found"}</h1>
        {error && <button className="btn-secondary mb-4" onClick={retry}>Retry</button>}
        <p className="text-text-muted mb-4 text-sm">This post may have been removed or is no longer available.</p>
        <Link to="/blog" className="text-accent hover:underline">← Back to blog</Link>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-dark-bg pt-24 pb-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link to="/blog" className="inline-flex items-center gap-2 text-text-muted hover:text-accent transition-colors mb-8">
          <ArrowLeft size={16} />
          Back to blog
        </Link>

        <motion.article
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {post.coverImage && (
            <img
              src={post.coverImage}
              alt={post.title}
              loading="lazy"
              decoding="async"
              className="w-full h-64 md:h-96 object-cover border border-dark-border mb-8"
            />
          )}

          <div className="flex items-center gap-4 mb-6">
            {post.category && (
              <span className="px-3 py-1 text-xs font-medium border border-accent/30 text-accent">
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

          <h1 className="text-3xl md:text-5xl font-extrabold mb-8 leading-tight tracking-tight text-text-primary font-mono">{post.title}</h1>

          <div className="mt-8">
            <MarkdownRenderer content={post.content} />
          </div>
        </motion.article>
      </div>
    </div>
  )
}
