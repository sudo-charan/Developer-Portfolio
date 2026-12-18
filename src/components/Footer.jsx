import { memo } from 'react'
import { ArrowUp } from 'lucide-react'
import { Link } from 'react-router-dom'
import SocialLinks from './SocialLinks'

export default memo(function Footer({ settings }) {
  return (
    <footer className="border-t border-dark-border bg-dark-surface">
      <div className="portfolio-container px-5 py-10 sm:px-8">
        <div className="flex flex-col justify-between gap-7 sm:flex-row sm:items-center">
          <div>
            <Link to="/" className="text-lg font-bold tracking-tight font-mono" aria-label="Charanraj home">
              <span className="text-accent">&lt;</span>CHARANRAJ<span className="text-accent">/&gt;</span>
            </Link>
            <p className="text-text-muted text-sm mt-3 max-w-md leading-6">{settings?.hero?.title || 'Full-Stack Developer · Cybersecurity Enthusiast · ISE Student'}</p>
          </div>
          <SocialLinks links={settings?.socialLinks || {}} />
        </div>
        <div className="divider my-7" />
        <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-text-muted">
          <p>© {new Date().getFullYear()} {settings?.hero?.name || 'Charanraj M'}. All rights reserved.</p>
          <button onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })} className="flex items-center gap-2 hover:text-accent transition-colors">Back to top <ArrowUp size={16} /></button>
        </div>
      </div>
    </footer>
  )
})
