import { lazy, memo, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Outlet, useNavigate, useLocation, Link } from 'react-router-dom'
import { motion, AnimatePresence, MotionConfig } from 'framer-motion'
import { Bot, Menu, X, Sun, Moon, Download, Sparkles } from 'lucide-react'
import { useTheme } from '../hooks/useTheme'
import { useSettings } from '../hooks/useFirestore'
import Footer from './Footer'
import '../styles/public.css'

const AiAssistantDrawer = lazy(() => import('./AiAssistant/AiAssistantDrawer'))

const navLinks = [
  { name: 'Home', href: '#home' },
  { name: 'About', href: '#about' },
  { name: 'Projects', href: '#projects' },
  { name: 'Experience', href: '#experience' },
  { name: 'Blog', href: '/blog' },
  { name: 'Contact', href: '#contact' },
]

export default memo(function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [assistantLoaded, setAssistantLoaded] = useState(false)
  const [assistantOpen, setAssistantOpen] = useState(false)
  const assistantLauncherRef = useRef(null)
  const [activeSection, setActiveSection] = useState('home')
  const { theme, toggleTheme } = useTheme()
  const { data: settings } = useSettings()
  const resumeUrl = settings?.resumeUrl || null
  const navigate = useNavigate()
  const location = useLocation()
  const closeAssistant = useCallback(() => setAssistantOpen(false), [])
  const openAssistant = () => {
    setAssistantLoaded(true)
    setAssistantOpen(true)
  }

  useEffect(() => {
    const handleScroll = () => {
      const sections = ['home', 'about', 'projects', 'experience', 'contact']
      for (const id of sections) {
        const el = document.getElementById(id)
        if (el && el.offsetTop - 200 <= window.scrollY) {
          setActiveSection(id)
        }
      }
    }
    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll, { passive: true })
  }, [])

  useEffect(() => {
    if (!location.hash) {
      window.scrollTo({ top: 0, behavior: "instant" })
      return undefined
    }
    if (location.pathname !== '/') return undefined
    const id = location.hash.slice(1)
    let observer
    const scroll = () => {
      const el = document.getElementById(id)
      if (!el) return false
      el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
      return true
    }
    if (!scroll()) {
      observer = new MutationObserver(() => {
        if (scroll()) observer.disconnect()
      })
      observer.observe(document.getElementById('main-content') || document.body, { childList: true, subtree: true })
    }
    return () => observer?.disconnect()
  }, [location.pathname, location.hash])

  useEffect(() => {
    if (!mobileOpen) return undefined
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setMobileOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [mobileOpen])

  const scrollTo = (href) => {
    setMobileOpen(false)
    if (href.startsWith('/')) {
      navigate(href)
    } else if (location.pathname === '/' && document.getElementById(href.slice(1))) {
      document.getElementById(href.slice(1)).scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      })
    } else {
      navigate('/' + href)
    }
  }

  return (
    <MotionConfig reducedMotion="user">
    <div className="portfolio-public min-h-screen bg-dark-bg">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-dark-surface focus:px-4 focus:py-3 focus:text-text-primary">
        Skip to content
      </a>
      <nav
        aria-label="Main navigation"
        className="fixed top-3 left-3 right-3 z-50 mx-auto max-w-[1200px] portfolio-nav"
      >
        <div className="mx-auto px-4 sm:px-5">
          <div className="flex items-center justify-between h-14 lg:h-16">
            <Link to="/" className="text-lg font-bold tracking-tight font-mono" aria-label="Charanraj home">
              <span className="text-accent">&lt;</span>CHARANRAJ<span className="text-accent">/&gt;</span>
            </Link>

            <div className="hidden lg:flex items-center gap-1">
              {navLinks.map((link) => {
                const isBlog = link.name === 'Blog'
                const isActive = isBlog
                  ? location.pathname === '/blog' || location.pathname.startsWith('/blog/')
                  : location.pathname === '/' && activeSection === link.href.replace('#', '')

                return (
                  <button
                    key={link.name}
                    onClick={() => scrollTo(link.href)}
                    aria-current={isActive ? (isBlog ? "page" : "location") : undefined}
                    className="portfolio-nav-link"
                  >
                    {link.name}
                  </button>
                )
              })}
            </div>

            <div className="hidden lg:flex items-center gap-3">
              <button
                onClick={toggleTheme}
                className="p-2.5 rounded-lg border border-dark-border hover:border-accent hover:text-accent transition-colors"
                aria-label="Toggle theme"
              >
                {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              </button>
              {resumeUrl && (
                <a
                  href={resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary"
                >
                  <Download size={16} />
                  Resume
                </a>
              )}
            </div>

            <div className="lg:hidden flex items-center gap-2">
              <button
                onClick={toggleTheme}
                className="p-2.5 rounded-lg border border-dark-border hover:border-accent hover:text-accent transition-colors"
                aria-label="Toggle theme"
              >
                {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
              </button>
              <button
                onClick={() => setMobileOpen(!mobileOpen)}
                className="p-2.5 rounded-lg border border-dark-border hover:border-accent hover:text-accent transition-colors"
                aria-label="Toggle menu"
                aria-expanded={mobileOpen}
                aria-controls="mobile-navigation"
              >
                {mobileOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
        </div>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              id="mobile-navigation"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="lg:hidden bg-dark-surface/95 backdrop-blur-xl border-t border-dark-border rounded-b-2xl"
            >
              <div className="px-4 py-4 space-y-2 max-h-[calc(100dvh-90px)] overflow-y-auto">
                {navLinks.map((link) => {
                  const isBlog = link.name === 'Blog'
                  const isActive = isBlog
                    ? location.pathname === '/blog' || location.pathname.startsWith('/blog/')
                    : location.pathname === '/' && activeSection === link.href.replace('#', '')

                  return (
                    <button
                      key={link.name}
                      onClick={() => scrollTo(link.href)}
                      aria-current={isActive ? (isBlog ? "page" : "location") : undefined}
                      className={`block w-full rounded-lg text-left px-4 py-3 text-sm font-medium transition-colors border-l-2 ${
                        isActive
                          ? 'text-accent bg-accent/5 border-accent'
                          : 'text-text-secondary hover:text-accent border-transparent'
                      }`}
                    >
                      {link.name}
                    </button>
                  )
                })}
                {resumeUrl && (
                  <a
                    href={resumeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block px-4 py-3 text-sm font-medium text-accent border-l-2 border-accent"
                  >
                    Download Resume
                  </a>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      <main id="main-content" tabIndex="-1"><Outlet context={{ settings }} /></main>
      {location.pathname.startsWith("/blog") && <Footer settings={settings} />}
      <div className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-40">
        <motion.button
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          ref={assistantLauncherRef}
          onClick={openAssistant}
          className="portfolio-launcher relative group flex items-center gap-2.5 px-3.5 py-2.5 bg-dark-surface/95 backdrop-blur-md border border-accent/40 text-accent hover:border-accent hover:shadow-[0_0_20px_rgba(249,115,22,0.25)] transition-all duration-300 font-mono text-xs rounded-full cursor-pointer"
          aria-label="Open Ask Charan AI Assistant"
          aria-haspopup="dialog"
        >
          <Bot size={16} />
          <span className="font-semibold tracking-wider text-text-primary group-hover:text-accent transition-colors">Ask Charan AI</span>
          <Sparkles size={12} className="text-accent/70 group-hover:text-accent" />
        </motion.button>
      </div>
      {assistantLoaded && (
        <Suspense fallback={null}>
          <AiAssistantDrawer
            isOpen={assistantOpen}
            onClose={closeAssistant}
            returnFocusRef={assistantLauncherRef}
            onNavigateSection={scrollTo}
          />
        </Suspense>
      )}
    </div>
    </MotionConfig>
  )
})
