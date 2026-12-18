export default function PortfolioAnalytics() {
  return <section className="border border-dark-border bg-dark-surface p-6">
    <h2 className="font-semibold font-mono">PORTFOLIO ANALYTICS</h2>
    <p className="text-sm text-text-secondary my-3">Project views, source/demo clicks, resume clicks and successful contact submissions are instrumented as privacy-conscious Vercel custom events. Results are available if your deployment plan supports custom events.</p>
    <a className="text-accent underline" href="https://vercel.com/dashboard" target="_blank" rel="noopener noreferrer">View Vercel Analytics</a>
  </section>
}
