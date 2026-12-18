import { memo } from 'react'
import { motion } from 'framer-motion'
import { Clock } from 'lucide-react'
import { formatFirestoreDate } from '../../utils/format'

export default memo(function CurrentWork({ currentWork = [], loading = false }) {
  return (
    <section id="current-work" className="portfolio-section">
      <div className="portfolio-container">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-10"
        >
          <p className="section-label">Current Focus</p>
          <h2 className="section-title">Currently Working On</h2>
          <p className="section-subtitle">
            What I'm exploring and building right now.
          </p>
        </motion.div>

        {loading && !currentWork.length ? <div className="portfolio-skeleton" role="status" aria-label="Loading current work" /> : !currentWork.length ? <p className="portfolio-empty">No current work updates yet.</p> : null}
        <div className="grid gap-4 lg:grid-cols-2">
          {(currentWork || []).map((item, index) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              className="portfolio-card p-5 sm:p-7"
            >
              <div className="flex items-start gap-4">
                <div className="portfolio-icon">
                  <Clock className="text-accent" size={24} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-3 mb-2">
                    <h3 className="text-lg font-bold">{item.title}</h3>
                    {item.status && <span className="portfolio-chip">{item.status === 'in-progress' ? 'In progress' : item.status}</span>}
                  </div>
                  <p className="text-text-secondary text-sm leading-7 mb-3 whitespace-pre-line">
                    {item.description}
                  </p>
                  {item.updatedAt && (
                    <p className="text-text-muted text-xs font-mono">
                      Last updated: {formatFirestoreDate(item.updatedAt)}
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
