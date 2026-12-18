import { Code2, Database, ShieldCheck, Terminal } from 'lucide-react'

/** Lightweight, CSS-only visual: no WebGL dependency or data requests. */
export default function HeroVisual() {
  return (
    <div className="hero-visual relative mx-auto w-full max-w-[510px]" aria-hidden="true">
      <div className="absolute -inset-6 rounded-full bg-accent/10 blur-3xl" />
      <div className="relative overflow-hidden rounded-[28px] border border-dark-border bg-dark-surface/90 shadow-2xl shadow-black/20 backdrop-blur-xl">
        <div className="flex items-center gap-2 border-b border-dark-border px-5 py-4">
          <span className="h-2.5 w-2.5 rounded-full bg-red-400/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
          <span className="ml-auto text-[11px] font-mono text-text-muted">developer.config</span>
        </div>
        <div className="space-y-5 p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-accent/30 bg-accent/10 p-3 text-accent"><Terminal size={24} /></div>
            <div><p className="text-xs font-mono text-text-muted">workspace / charanraj</p><p className="font-semibold text-text-primary">Ideas into production</p></div>
          </div>
          <div className="rounded-xl border border-dark-border bg-dark-bg/80 p-5 font-mono text-[12px] sm:text-sm leading-7">
            <p className="text-text-muted">// what I care about</p>
            <p><span className="text-accent">const</span> developer = {'{'}</p>
            <p className="pl-5"><span className="text-text-secondary">focus:</span> <span className="text-emerald-400">'Full-stack engineering'</span>,</p>
            <p className="pl-5"><span className="text-text-secondary">mindset:</span> <span className="text-emerald-400">'Security first'</span>,</p>
            <p className="pl-5"><span className="text-text-secondary">approach:</span> <span className="text-emerald-400">'Build. Learn. Improve.'</span></p>
            <p>{'}'}</p>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[{ Icon: Code2, title: 'Develop' }, { Icon: ShieldCheck, title: 'Secure' }, { Icon: Database, title: 'Scale' }].map(({ Icon, title }) => (
              <div key={title} className="flex flex-col items-center gap-2 rounded-xl border border-dark-border bg-dark-bg/60 py-4 text-text-secondary">
                <Icon size={20} className="text-accent" /><span className="text-[11px] font-mono">{title}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
