import { memo, useMemo, useState } from 'react'
import { Award, ExternalLink, Eye, ChevronLeft, ChevronRight } from 'lucide-react'

function normalizeCategoryName(cat) {
  if (!cat || typeof cat !== 'string') return 'Other'
  const trimmed = cat.trim()
  const lower = trimmed.toLowerCase().replace(/[-_]/g, ' ')
  if (lower.includes('cyber') || lower.includes('security')) return 'Cyber Security'
  if (lower.includes('full') || lower.includes('stack') || lower.includes('web')) return 'Full-Stack'
  if (lower.includes('cloud') || lower.includes('aws')) return 'Cloud'
  if (lower.includes('network')) return 'Networking'
  return trimmed ? trimmed.charAt(0).toUpperCase() + trimmed.slice(1) : 'Other'
}

function CertificatePreview({ cert }) {
  const [failed, setFailed] = useState(false)
  return (
    <div className="portfolio-media flex items-center justify-center min-h-[210px] sm:min-h-[300px] p-3">
      {cert.image && !failed ? (
        <img src={cert.image} alt={cert.name} onError={() => setFailed(true)} loading="lazy" decoding="async" className="w-full max-h-[340px] object-contain" />
      ) : (
        <div className="flex flex-col items-center gap-3 text-text-muted"><span className="portfolio-icon"><Award size={27} /></span><span className="text-sm">Certificate preview unavailable</span></div>
      )}
    </div>
  )
}

export default memo(function Certificates({ certificates = [], loading = false }) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [activeCategory, setActiveCategory] = useState('All')
  const normalized = useMemo(() => certificates.map((cert) => ({ ...cert, displayCategory: normalizeCategoryName(cert.category) })), [certificates])
  const counts = new Map()
  normalized.forEach((cert) => counts.set(cert.displayCategory, (counts.get(cert.displayCategory) || 0) + 1))
  const selected = counts.has(activeCategory) ? activeCategory : 'All'
  const filtered = selected === 'All' ? normalized : normalized.filter((cert) => cert.displayCategory === selected)
  const total = filtered.length
  const index = total ? activeIndex % total : 0
  const cert = filtered[index]
  const verifyUrl = cert?.verifyUrl || cert?.certificateUrl || cert?.url || cert?.link
  const selectCategory = (category) => { setActiveCategory(category); setActiveIndex(0) }
  const navigate = (direction) => { if (total > 1) setActiveIndex((index + direction + total) % total) }

  return (
    <section id="certificates" className="portfolio-section">
      <div className="portfolio-container">
        <div className="mb-8">
          <p className="section-label">Credentials</p>
          <h2 className="section-title">Certifications</h2>
          <p className="section-subtitle">Professional certifications and continued learning.</p>
        </div>
        {counts.size > 0 && (
          <div role="group" aria-label="Filter certificates by category" className="mb-6 flex flex-wrap gap-2">
            <button type="button" aria-label="Filter all certificates" aria-pressed={selected === 'All'} onClick={() => selectCategory('All')} className="portfolio-filter">All ({normalized.length})</button>
            {[...counts].map(([name, count]) => <button key={name} type="button" aria-label={'Filter ' + name + ' certificates'} aria-pressed={selected === name} onClick={() => selectCategory(name)} className="portfolio-filter">{name} ({count})</button>)}
          </div>
        )}
        {loading && !total ? <div className="portfolio-skeleton" role="status" aria-label="Loading certificates" /> : !cert ? (
          <div className="portfolio-empty">No certificates found in this category.</div>
        ) : (
          <div aria-label="Certificate carousel" role="region" aria-roledescription="carousel" className="portfolio-card p-4 sm:p-6" onKeyDown={(event) => {
            if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
              event.preventDefault()
              navigate(event.key === 'ArrowRight' ? 1 : -1)
            }
          }}>
            <div className="grid gap-6 md:grid-cols-2 md:items-center">
              <CertificatePreview key={cert.id + ':' + cert.image} cert={cert} />
              <div className="min-w-0 space-y-4 p-1 sm:p-4">
                <div className="flex flex-wrap gap-2"><span className="portfolio-chip">{cert.displayCategory}</span>{cert.year && <span className="portfolio-chip">{cert.year}</span>}</div>
                <div aria-live="polite" aria-atomic="true"><h3 className="text-2xl font-bold leading-snug tracking-tight">{cert.name}</h3><p className="mt-2 text-text-secondary">{cert.issuer}</p></div>
                {verifyUrl && <a href={verifyUrl} target="_blank" rel="noopener noreferrer" aria-label={'View certificate ' + cert.name} className="btn-secondary"><Eye size={16} /> View Certificate <ExternalLink size={13} /></a>}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-dark-border">
                  <button type="button" onClick={() => navigate(-1)} disabled={total <= 1} aria-label="Previous certificate" className="btn-secondary"><ChevronLeft size={20} /></button>
                  <p role="status" className="text-sm font-mono text-text-muted">{index + 1} / {total}</p>
                  <button type="button" onClick={() => navigate(1)} disabled={total <= 1} aria-label="Next certificate" className="btn-secondary"><ChevronRight size={20} /></button>
                </div>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Choose certificate">
                  {filtered.map((item, idx) => <button key={item.id || idx} type="button" onClick={() => setActiveIndex(idx)} aria-label={'Go to certificate ' + (idx + 1)} aria-pressed={idx === index} className={'min-h-9 min-w-9 rounded-lg border text-xs font-mono ' + (idx === index ? 'border-accent text-accent' : 'border-dark-border text-text-muted hover:border-accent')}>{idx + 1}</button>)}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  )
})
