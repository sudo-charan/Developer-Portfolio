import { trackPortfolioEvent } from '../services/portfolioAnalytics'
import { Link, useParams } from 'react-router-dom'
import { useProject } from '../hooks/useFirestore'
import usePageMetadata, { SITE_ORIGIN } from '../hooks/usePageMetadata'
import MarkdownRenderer from '../components/blog/MarkdownRenderer'

const safeUrl = url => typeof url === 'string' && /^https:\/\//i.test(url) ? url : undefined

export default function ProjectDetail() {
  const { id } = useParams()
  const { data: project, loading, error, retry } = useProject(id)
  const path = '/projects/' + encodeURIComponent(id || '')
  const title = project?.name ? project.name + ' | Charanraj M' : 'Project | Charanraj M'
  const description = project?.description?.slice(0, 160) || 'Explore Charanraj M’s software projects.'
  usePageMetadata({
    title, description, path, image: safeUrl(project?.image), noIndex: !project || Boolean(error),
    structuredData: project ? { '@context': 'https://schema.org', '@type': 'CreativeWork',
      name: project.name, description, url: SITE_ORIGIN + path, image: safeUrl(project.image),
      creator: { '@type': 'Person', name: 'Charanraj M' } } : undefined,
  })
  return <section className="min-h-screen pt-28 pb-16 px-4">
    <div className="max-w-4xl mx-auto">
      <Link to="/#projects" className="text-accent inline-block mb-8">← Back to projects</Link>
      {loading ? <p role="status" className="text-text-secondary">Loading project…</p> :
        error ? <div role="alert"><p>Could not load this project.</p><button className="btn-secondary mt-4" onClick={retry}>Retry</button></div> :
        !project ? <h1 className="section-title">Project not found</h1> :
        <article>
          <h1 className="section-title">{project.name}</h1>
          <p className="text-text-secondary mt-4 whitespace-pre-line">{project.description}</p>
          <div className="flex flex-wrap gap-4 my-6">
            {safeUrl(project.github) && <a className="btn-secondary" href={project.github} onClick={() => trackPortfolioEvent("project_source_click", project.id)} target="_blank" rel="noopener noreferrer">Source code</a>}
            {safeUrl(project.demo) && <a className="btn-primary" href={project.demo} onClick={() => trackPortfolioEvent("project_demo_click", project.id)} target="_blank" rel="noopener noreferrer">Live demo</a>}
          </div>
          {safeUrl(project.image) && <img src={project.image} alt={project.name} className="w-full max-h-[500px] object-contain border border-dark-border" decoding="async" />}
          {project.caseStudy && <div className="mt-8"><MarkdownRenderer content={project.caseStudy} /></div>}
          {project.images.length > 0 && <div className="grid gap-4 sm:grid-cols-2 mt-8">{project.images.map((url, index) => <img key={url + index} src={url} alt={project.name + ' screenshot ' + (index + 1)} loading="lazy" decoding="async" className="w-full aspect-video object-contain border border-dark-border" />)}</div>}
        </article>}
    </div>
  </section>
}
