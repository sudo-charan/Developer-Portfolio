import { memo } from 'react'
import { motion } from 'framer-motion'
import { GraduationCap, Calendar, MapPin, Award } from 'lucide-react'

export default memo(function Education({ education = [], loading = false }) {
  return (
    <section id="education" className="portfolio-section">
      <div className="portfolio-container">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-10"
        >
          <p className="section-label">Education</p>
          <h2 className="section-title">Academic Background</h2>
          <p className="section-subtitle">
            My formal education and qualifications.
          </p>
        </motion.div>

        {loading && !education.length ? <div className="portfolio-skeleton" role="status" aria-label="Loading education" /> : !education.length ? <p className="portfolio-empty">No education listed yet.</p> : null}
        <div className="grid gap-4 lg:grid-cols-2">
          {(education || []).map((edu, index) => (
            <motion.div
              key={edu.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              className="portfolio-card p-5 sm:p-7"
            >
              <div className="flex items-start gap-4">
                <div className="portfolio-icon">
                  <GraduationCap className="text-accent" size={24} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-xl font-bold mb-1">{edu.degree}</h3>
                  {edu.branch && (
                    <p className="text-text-primary font-medium mb-2">{edu.branch}</p>
                  )}
                  <p className="text-text-primary font-medium mb-2">{edu.institution}</p>
                  <div className="flex flex-wrap items-center gap-4 text-sm text-text-muted">
                    <span className="flex items-center gap-1 font-mono text-xs">
                      <Calendar size={14} />
                       {edu.startYear} – {edu.endYear || 'Present'}
                    </span>
                    <span className="flex items-center gap-1 font-mono text-xs">
                      <MapPin size={14} />
                      {edu.location}
                    </span>
                    {edu.grade && (
                      <span className="flex items-center gap-1 font-mono text-xs">
                        <Award size={14} />
                        {edu.grade}
                      </span>
                    )}
                  </div>
                  {edu.description && (
                    <p className="text-text-secondary text-sm mt-3 leading-7 whitespace-pre-line">
                      {edu.description}
                    </p>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
})
