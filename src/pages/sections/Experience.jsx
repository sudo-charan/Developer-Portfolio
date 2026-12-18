import { memo } from 'react'
import { motion } from 'framer-motion'
import { MapPin, Calendar } from 'lucide-react'

export default memo(function Experience({ experiences = [], loading = false }) {
  return (
    <section id="experience" className="portfolio-section">
      <div className="portfolio-container">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-10"
        >
          <p className="section-label">Experience</p>
          <h2 className="section-title">Professional Experience</h2>
        </motion.div>

        {loading && !experiences.length ? <div className="portfolio-skeleton" role="status" aria-label="Loading experience" /> : !experiences.length ? <p className="portfolio-empty">No experience listed yet.</p> : null}
        <div className="portfolio-timeline space-y-5">
          {(experiences || []).map((exp, index) => (
            <motion.div
              key={exp.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              className="portfolio-timeline-item portfolio-card p-5 sm:p-7"
            >
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-4">
                <div>
                  <h3 className="text-xl font-bold mb-1">{exp.title}</h3>
                  <p className="text-text-primary font-medium">{exp.company}</p>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-sm text-text-muted">
                  <span className="flex items-center gap-1 font-mono text-xs">
                    <Calendar size={14} />
                    {exp.startDate} – {exp.endDate || 'Present'}
                  </span>
                  <span className="flex items-center gap-1 font-mono text-xs">
                    <MapPin size={14} />
                    {exp.location}
                  </span>
                </div>
              </div>
              <p className="text-text-secondary text-base leading-7 whitespace-pre-line">
                {exp.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
})
