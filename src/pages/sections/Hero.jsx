import { memo } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowDownRight, ArrowUpRight, Download } from 'lucide-react'
import BackgroundFX from '../../components/BackgroundFX'
import SocialLinks from '../../components/SocialLinks'
import HeroVisual from '../../components/portfolio/HeroVisual'

export default memo(function Hero({ content, resumeUrl, settings }) {
  const heroData = settings?.hero || content?.hero || {}
  const socialLinks = settings?.socialLinks || {}
  const reduceMotion = useReducedMotion()
  const enter = (delay = 0) => reduceMotion ? {} : {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] },
  }

  return (
    <section id="home" className="relative isolate flex min-h-[min(860px,100svh)] items-center overflow-hidden pt-32 pb-24 lg:min-h-screen lg:pt-28">
      <BackgroundFX />
      <div className="cinematic-vignette pointer-events-none" />
      <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-10 lg:px-12">
        <div className="text-center lg:text-left">
          <motion.div {...enter(0.08)} className="mb-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent/5 px-4 py-2 text-xs font-mono text-text-secondary">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,.6)]" />
              {heroData.badge || 'Available for opportunities'}
            </span>
          </motion.div>
          <motion.p {...enter(0.14)} className="mb-3 text-xs font-mono uppercase tracking-[0.25em] text-accent">Software engineering · Thoughtful design</motion.p>
          <motion.h1 {...enter(0.2)} className="mb-6 text-[clamp(3.2rem,6.8vw,6.8rem)] font-extrabold leading-[1.04] tracking-[-0.055em] text-text-primary">
            Hi, I'm <span className="text-accent">{heroData.name || 'Charanraj M'}</span><span className="text-accent">.</span>
          </motion.h1>
          <motion.p {...enter(0.29)} className="mb-5 max-w-2xl text-lg font-medium leading-snug text-text-secondary sm:text-xl lg:text-2xl">
            {heroData.title || 'Full-Stack Developer · Cybersecurity Enthusiast · ISE Student'}
          </motion.p>
          <motion.p {...enter(0.35)} className="mx-auto mb-9 max-w-xl text-base leading-8 text-text-muted lg:mx-0">
            {heroData.description || 'Building practical software, exploring AI and cybersecurity, and turning curiosity into code.'}
          </motion.p>
          <motion.div {...enter(0.43)} className="flex flex-wrap items-center justify-center gap-3 lg:justify-start">
            <a href="#projects" className="btn-primary inline-flex items-center gap-2">Explore projects <ArrowUpRight size={17}/></a>
            {resumeUrl && <a href={resumeUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary inline-flex items-center gap-2"><Download size={17}/> Resume</a>}
            <a href="#contact" className="btn-secondary inline-flex items-center gap-2">Let's talk <ArrowUpRight size={17}/></a>
          </motion.div>
          <motion.div {...enter(0.5)} className="mt-9 flex justify-center lg:justify-start">
            <SocialLinks links={socialLinks} />
          </motion.div>
        </div>
        <motion.div {...enter(0.28)} className="hidden w-full sm:block">
          <HeroVisual />
        </motion.div>
      </div>
      <a href="#about" className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 text-xs font-mono text-text-muted transition-colors hover:text-accent lg:left-12 lg:translate-x-0">
        Scroll to explore <ArrowDownRight size={15}/>
      </a>
    </section>
  )
})
