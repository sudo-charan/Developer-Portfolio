import { useSiteContent, useProjects, useSkills, useExperience, useEducation, useCertificates, useCurrentWork } from '../hooks/useFirestore'
import { lazy, Suspense } from 'react'
import { useOutletContext } from 'react-router-dom'
import Hero from './sections/Hero'
import About from './sections/About'
import HowIWork from './sections/HowIWork'
import Footer from '../components/Footer'
import { normalizeSections } from '../domain/sections'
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
      {normalizeSections(settings?.sections).filter(item => item.visible).map(({ id, label }) => {
        const content = {
          about: <About content={siteContent} settings={settings} />,
          'how-i-work': <HowIWork />,
          contact: <Contact settings={settings} />,
        }
        const data = {
          projects: [projects, <Projects key="Projects" projects={projects.data || []}/>],
          skills: [skills, <Skills key="Skills" skills={skills.data || []}/>],
          experience: [experience, <Experience key="Experience" experiences={experience.data || []}/>],
          education: [education, <Education key="Education" education={education.data || []}/>],
          certificates: [certificates, <Certificates key="Certificates" certificates={certificates.data || []}/>],
          'current-work': [currentWork, <CurrentWork key="CurrentWork" currentWork={currentWork.data || []}/>],
        }
        const item = data[id]
        return item ? <div key={id} id={id}><Suspense fallback={<SectionSkeleton label={label}/>}>
          <SectionState state={item[0]} label={label}>{item[1]}</SectionState></Suspense></div> :
          <Suspense key={id} fallback={<SectionSkeleton label={label}/>}>{content[id]}</Suspense>
      })}
      <Footer settings={settings} />
    </>
  )
}
