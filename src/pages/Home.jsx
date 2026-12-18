import { useSiteContent, useProjects, useSkills, useExperience, useEducation, useCertificates, useCurrentWork } from '../hooks/useFirestore'
import { lazy, Suspense } from 'react'
import { useOutletContext } from 'react-router-dom'
import Hero from './sections/Hero'
import About from './sections/About'
import HowIWork from './sections/HowIWork'
import Footer from '../components/Footer'
import SectionState, { SectionSkeleton } from '../components/SectionState'
import usePageMetadata, { SITE_ORIGIN } from '../hooks/usePageMetadata'

const Projects = lazy(() => import('./sections/Projects'))
const Skills = lazy(() => import('./sections/Skills'))
const Experience = lazy(() => import('./sections/Experience'))
const Education = lazy(() => import('./sections/Education'))
const Certificates = lazy(() => import('./sections/Certificates'))
const CurrentWork = lazy(() => import('./sections/CurrentWork'))
const Contact = lazy(() => import('./sections/Contact'))

export default function Home() {
  const { data: siteContent } = useSiteContent()
  const { settings } = useOutletContext() || {}
  const projects = useProjects()
  const skills = useSkills({ defer: 100 })
  const experience = useExperience({ defer: 150 })
  const education = useEducation({ defer: 200 })
  const certificates = useCertificates({ defer: 250 })
  const currentWork = useCurrentWork({ defer: 300 })
  const hero = settings?.hero || siteContent?.hero || {}
  const name = hero.name || 'Charanraj M'
  const title = hero.title || 'Full-Stack Developer · Cybersecurity Enthusiast · ISE Student'
  const description = hero.description ||
    'Building practical software, exploring AI and cybersecurity, and continuously learning new technologies.'
  const sameAs = Object.values(settings?.socialLinks || {}).filter(
    (url) => typeof url === 'string' && url.startsWith('https://'),
  )

  usePageMetadata({
    title: `${name} | Full-Stack Developer`,
    description,
    path: '/',
    structuredData: {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name,
      jobTitle: title,
      url: SITE_ORIGIN,
      sameAs,
    },
  })

  return (
    <>
      <Hero content={siteContent} resumeUrl={settings?.resumeUrl} settings={settings} />
      <About content={siteContent} settings={settings} />
      <HowIWork />
      {[
        ['projects', 'Projects', projects, <Projects key="Projects" projects={projects.data || []} />],
        ['skills', 'Skills', skills, <Skills key="Skills" skills={skills.data || []} />],
        ['experience', 'Experience', experience, <Experience key="Experience" experiences={experience.data || []} />],
        ['education', 'Education', education, <Education key="Education" education={education.data || []} />],
        ['certificates', 'Certificates', certificates, <Certificates key="Certificates" certificates={certificates.data || []} />],
        ['current-work', 'Current work', currentWork, <CurrentWork key="CurrentWork" currentWork={currentWork.data || []} />],
      ].map(([id, label, state, component]) => (
        <div key={id} id={id}>
          <Suspense fallback={<SectionSkeleton label={label} />}>
            <SectionState state={state} label={label}>{component}</SectionState>
          </Suspense>
        </div>
      ))}
      <Suspense fallback={<SectionSkeleton label="Contact" />}>
        <Contact settings={settings} />
      </Suspense>
      <Footer settings={settings} />
    </>
  )
}
