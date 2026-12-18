import { memo } from 'react'
import { Code2, Cpu, Database, Terminal, ShieldCheck } from 'lucide-react'

const groupOrder = ['Programming Languages', 'Frontend', 'Backend & Development', 'Databases & Cloud', 'Tools & Other Technologies']
const icons = [Code2, Cpu, Terminal, Database, ShieldCheck]

export default memo(function Skills({ skills = [], loading = false }) {
  const grouped = new Map()
  for (const skill of skills) {
    const group = skill.group || 'Other'
    if (!grouped.has(group)) grouped.set(group, [])
    grouped.get(group).push(skill)
  }
  const orderedGroups = [...groupOrder.filter((group) => grouped.has(group)), ...[...grouped.keys()].filter((group) => !groupOrder.includes(group))]
  return (
    <section id="skills" className="portfolio-section">
      <div className="portfolio-container">
        <div className="mb-8">
          <p className="section-label">Technical skills</p>
          <h2 className="section-title">My developer toolkit.</h2>
          <p className="section-subtitle">Languages, frameworks, platforms and tools I use to build software.</p>
        </div>
        {loading && !skills.length ? <div className="portfolio-skeleton" role="status" aria-label="Loading skills" /> : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
            {orderedGroups.map((group, index) => {
              const Icon = icons[groupOrder.indexOf(group)] || Cpu
              return (
                <article key={group} className={'portfolio-card p-6 ' + (index < 2 ? 'lg:col-span-3' : 'lg:col-span-2')}>
                  <div className="mb-6 flex items-center gap-3"><span className="portfolio-icon"><Icon size={22} /></span><h3 className="text-lg font-semibold">{group}</h3></div>
                  <div className="flex flex-wrap gap-2">{grouped.get(group).map((skill) => <span key={skill.id} className="portfolio-chip">{skill.name}</span>)}</div>
                </article>
              )
            })}
          </div>
        )}
        {!loading && !skills.length && <p className="portfolio-empty">No skills listed yet.</p>}
      </div>
    </section>
  )
})
