import { useState } from 'react'
export default function ProjectImage({ src, alt, className }) {
  const [failed, setFailed] = useState(false)
  return failed
    ? <div className="flex items-center justify-center min-h-48 bg-dark-bg text-text-muted" role="img" aria-label={alt + ' image unavailable'}>Image unavailable</div>
    : <img src={src} alt={alt} loading="lazy" decoding="async" className={className} onError={() => setFailed(true)} />
}
