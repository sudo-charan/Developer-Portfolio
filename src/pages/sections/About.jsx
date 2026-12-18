import { memo } from 'react'
import { motion } from 'framer-motion'
import { Code2, ShieldCheck, Sparkles } from 'lucide-react'

const focuses = [
  { label: 'Engineering', description: 'Useful, reliable products built with care.', Icon: Code2 },
  { label: 'Security', description: 'Thinking about privacy and trust from the start.', Icon: ShieldCheck },
  { label: 'Curiosity', description: 'Always learning and exploring what comes next.', Icon: Sparkles },
]

export default memo(function About({ content, settings }) {
  const aboutData = settings?.about || content?.about || {}
  return (
    <section id="about" className="portfolio-section px-5 py-20 sm:px-8 lg:px-12">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <motion.div initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <p className="section-label">01 / The person behind the code</p>
          <h2 className="section-title">Building with <span className="text-accent">purpose.</span></h2>
          <p className="text-sm font-mono text-text-muted">Developer. Problem solver. Lifelong learner.</p>
        </motion.div>
        <div className="space-y-7">
          <p className="max-w-2xl text-lg leading-9 text-text-secondary">{aboutData.text || "I'm an Information Science and Engineering student with hands-on experience in full-stack web development. I'm passionate about building practical software, exploring AI-based systems, cybersecurity, and networking. I believe in learning by doing — every project is a chance to understand something deeper."}</p>
          <div className="grid gap-3 sm:grid-cols-3">
            {focuses.map(({ label, description, Icon }) => (
              <div key={label} className="portfolio-card p-5">
                <Icon size={21} className="mb-5 text-accent" />
                <h3 className="mb-2 font-semibold text-text-primary">{label}</h3>
                <p className="text-sm leading-6 text-text-muted">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
})
