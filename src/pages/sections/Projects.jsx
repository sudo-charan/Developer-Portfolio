import { memo, useMemo, useState } from 'react'
import { Code2, ExternalLink, Star, Terminal } from 'lucide-react'

const workflowStages = [
  { label: 'Input', desc: 'User prompt ingestion' },
  { label: 'Intent analysis', desc: 'Semantic classification' },
  { label: 'Risk estimation', desc: 'Threat scoring model' },
  { label: 'Decision engine', desc: 'Policy enforcement' },
  { label: 'Action', desc: 'Allow / Sanitize / Block' },
]

function GuardGPTWorkflow() {
  return (
    <div className="mt-6 border-t border-dark-border pt-5">
      <p className="mb-3 flex items-center gap-2 text-xs font-semibold text-text-secondary"><Terminal size={15} className="text-accent" /> Execution pipeline</p>
      <ol className="grid gap-2 sm:grid-cols-5">
        {workflowStages.map((stage) => (
          <li key={stage.label} className="rounded-lg border border-dark-border bg-dark-bg p-2.5">
            <p className="text-xs font-semibold text-accent">{stage.label}</p>
            <p className="mt-1 text-[11px] leading-relaxed text-text-muted">{stage.desc}</p>
          </li>
        ))}
      </ol>
    </div>
  )
}

const getTags = (project) => [...new Set((Array.isArray(project.tags) ? project.tags : (project.tags || '').split(',')).map((tag) => String(tag).trim()).filter(Boolean))]

function ProjectMedia({ project }) {
  const [failed, setFailed] = useState(false)
  return (
    <div className="portfolio-media self-start">
      {project.image && !failed ? (
        <img src={project.image} alt={project.name} loading="lazy" decoding="async" onError={() => setFailed(true)} className="w-full aspect-video object-cover" />
      ) : (
        <div className="portfolio-media-fallback aspect-video" aria-hidden="true">
          <Code2 size={48} strokeWidth={1.2} />
        </div>
      )}
    </div>
  )
}

function ProjectCard({ project }) {
  const featured = Boolean(project.featured)
  const isGuardGPT = featured && project.name?.toLowerCase().includes('guard')
  return (
    <article className={'portfolio-card p-5 sm:p-7 flex flex-col gap-5 ' + (featured ? 'lg:col-span-2 lg:grid lg:grid-cols-[1.3fr_1fr] lg:gap-8' : '')}>
      <div className={'min-w-0 flex flex-col ' + (featured ? 'lg:order-1' : 'order-2')}>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {featured && <span className="portfolio-chip text-accent"><Star size={13} /> Featured project</span>}
          {project.status && <span className="portfolio-chip">{project.status}</span>}
        </div>
        <h3 className="mb-3 text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">{project.name}</h3>
        <p className="mb-5 whitespace-pre-line text-sm leading-7 text-text-secondary sm:text-base">{project.description}</p>
        <div className="flex flex-wrap gap-2">
          {getTags(project).map((tag) => <span className="portfolio-chip font-mono" key={tag}>{tag}</span>)}
        </div>
        {isGuardGPT && <GuardGPTWorkflow />}
        <div className="mt-auto flex flex-wrap gap-3 pt-6">
          {project.github && <a href={project.github} target="_blank" rel="noopener noreferrer" className="btn-secondary"><Code2 size={16} /> Source code</a>}
          {project.demo && <a href={project.demo} target="_blank" rel="noopener noreferrer" className="btn-primary"><ExternalLink size={16} /> Live demo</a>}
        </div>
      </div>
      <div className={featured ? 'order-first lg:order-2' : 'order-first'}><ProjectMedia key={project.image || project.id} project={project} /></div>
    </article>
  )
}

export default memo(function Projects({ projects = [], loading = false }) {
  const [activeTag, setActiveTag] = useState('all')
  const tags = useMemo(() => ['all', ...new Set(projects.flatMap(getTags))].sort((a, b) => a === 'all' ? -1 : b === 'all' ? 1 : a.localeCompare(b)), [projects])
  const selected = tags.includes(activeTag) ? activeTag : 'all'
  const filtered = projects.filter((project) => selected === 'all' || getTags(project).includes(selected))
  const ordered = [...filtered.filter((project) => project.featured), ...filtered.filter((project) => !project.featured)]
  return (
    <section id="projects" className="portfolio-section">
      <div className="portfolio-container">
        <div className="mb-8">
          <p className="section-label">Selected work</p>
          <h2 className="section-title">Projects that solve real problems.</h2>
          <p className="section-subtitle">Explore my software, AI and cybersecurity projects, from implementation to deployment.</p>
          {tags.length > 1 && (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter projects by technology">
              {tags.map((tag) => <button key={tag} type="button" aria-pressed={selected === tag} onClick={() => setActiveTag(tag)} className="portfolio-filter">{tag === 'all' ? 'All projects' : tag}</button>)}
            </div>
          )}
        </div>
        {loading && !projects.length ? (
          <div className="grid gap-4 md:grid-cols-2" role="status" aria-label="Loading projects"><div className="portfolio-skeleton" /><div className="portfolio-skeleton" /></div>
        ) : ordered.length ? (
          <div className="grid gap-5 lg:grid-cols-2">{ordered.map((project) => <ProjectCard key={project.id} project={project} />)}</div>
        ) : (
          <div className="portfolio-empty"><p>{projects.length ? 'No projects match this technology filter.' : 'No projects available yet.'}</p>{selected !== 'all' && <button type="button" onClick={() => setActiveTag('all')} className="mt-4 text-accent underline">Show all projects</button>}</div>
        )}
      </div>
    </section>
  )
})
