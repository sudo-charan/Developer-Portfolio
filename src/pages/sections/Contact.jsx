import { memo } from 'react'
import { motion } from 'framer-motion'
import { useState } from 'react'
import { Mail, Send } from 'lucide-react'
import { submitContactMessage } from '../../firebase/services'
import SocialLinks from '../../components/SocialLinks'
import Loader from '../../components/Loader'

export default memo(function Contact({ settings }) {
  const [formData, setFormData] = useState({ name: '', email: '', subject: '', message: '' })
  const [status, setStatus] = useState({ type: '', message: '' })
  const [loading, setLoading] = useState(false)

  const socialLinks = settings?.socialLinks || {}

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (loading) return
    setLoading(true)
    setStatus({ type: '', message: '' })
    try {
      await submitContactMessage(formData)
      setStatus({ type: 'success', message: 'Message sent successfully! I\'ll get back to you soon.' })
      setFormData({ name: '', email: '', subject: '', message: '' })
    } catch (err) {
      setStatus({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to send message right now. Please try again later.',
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <section id="contact" className="portfolio-section">
      <div className="portfolio-container">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-10"
        >
          <p className="section-label">Contact</p>
          <h2 className="section-title">Let's build something together.</h2>
          <p className="section-subtitle">Have a project, opportunity, or question? Send me a message.</p>
        </motion.div>

        <div className="grid lg:grid-cols-[1.2fr_0.8fr] gap-5 lg:gap-8">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <form onSubmit={handleSubmit} className="portfolio-card p-5 sm:p-8 space-y-6">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-semibold uppercase tracking-widest text-text-muted mb-2">Name</label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    maxLength={100}
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-3 portfolio-field placeholder:text-text-muted"
                    placeholder="Your name"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-xs font-semibold uppercase tracking-widest text-text-muted mb-2">Email</label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    maxLength={254}
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-4 py-3 portfolio-field placeholder:text-text-muted"
                    placeholder="your@email.com"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="contact-subject" className="block text-xs font-semibold uppercase tracking-widest text-text-muted mb-2">Subject</label>
                <input
                  id="contact-subject"
                  type="text"
                  required
                  maxLength={150}
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  className="w-full px-4 py-3 portfolio-field placeholder:text-text-muted"
                  placeholder="How can I help?"
                />
              </div>
              <div>
                <label htmlFor="contact-message" className="block text-xs font-semibold uppercase tracking-widest text-text-muted mb-2">Message</label>
                <textarea
                  id="contact-message"
                  required
                  maxLength={5000}
                  rows={5}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="w-full px-4 py-3 portfolio-field placeholder:text-text-muted resize-none"
                  placeholder="Tell me about your project..."
                />
              </div>
              {status.message && (
                <p
                  role={status.type === 'error' ? 'alert' : 'status'}
                  aria-live="polite"
                  className={`text-sm ${status.type === 'success' ? 'text-[var(--color-success)]' : 'text-[var(--color-error)]'}`}
                >
                  {status.message}
                </p>
              )}
              <button
                type="submit"
                disabled={loading}
                className="btn-primary flex items-center gap-2"
              >
                {loading ? (
                  <Loader size={20} />
                ) : (
                  <Send size={18} />
                )}
                {loading ? "Sending…" : "Send Message"}
              </button>
            </form>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="flex flex-col justify-center min-w-0"
          >
            <div className="space-y-6">
              <p className="text-text-secondary text-lg leading-relaxed">
                I'm always interested in hearing about new projects and opportunities. Feel free to reach out!
              </p>

              {socialLinks.email && <div className="portfolio-card p-5 flex flex-wrap items-center gap-4">
                <div className="portfolio-icon">
                  <Mail className="text-accent" size={24} />
                </div>
                <div>
                  <p className="text-xs text-text-muted uppercase tracking-widest mb-1">Email</p>
                  {socialLinks.email && (
                    <a
                      href={`mailto:${socialLinks.email}`}
                      className="text-text-primary font-medium hover:text-accent transition-colors break-all"
                    >
                      {socialLinks.email}
                    </a>
                  )}
                </div>
              </div>}

               {Object.values(socialLinks).some(Boolean) && <div>
                 <h3 className="text-sm font-semibold uppercase tracking-widest text-text-muted mb-4">Connect with me</h3>
                 <SocialLinks links={socialLinks} />
               </div>}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
})
