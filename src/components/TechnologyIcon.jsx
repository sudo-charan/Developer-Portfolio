import { Code2 } from 'lucide-react'
import { siReact, siNextdotjs, siJavascript, siTypescript, siPython, siNodedotjs, siHtml5, siCss, siTailwindcss, siGit, siGithub, siFirebase, siSupabase, siPostgresql, siMongodb, siDocker, siFastapi, siDjango, siVite, siExpo, siSpring, siMysql, siFigma, siLinux } from 'simple-icons'
const icons = {
  react: siReact, reactjs: siReact, reactnative: siReact, nextjs: siNextdotjs,
  javascript: siJavascript, js: siJavascript, typescript: siTypescript, ts: siTypescript,
  python: siPython, nodejs: siNodedotjs, node: siNodedotjs, html: siHtml5, html5: siHtml5,
  css: siCss, css3: siCss, tailwind: siTailwindcss, tailwindcss: siTailwindcss,
  git: siGit, github: siGithub, firebase: siFirebase, firestore: siFirebase, supabase: siSupabase,
  postgresql: siPostgresql, postgres: siPostgresql, mongodb: siMongodb, docker: siDocker,
  fastapi: siFastapi, django: siDjango, vite: siVite, expo: siExpo, spring: siSpring,
  springboot: siSpring, mysql: siMysql, figma: siFigma, linux: siLinux,
}
export default function TechnologyIcon({ name }) {
  const icon = icons[String(name).toLowerCase().replace(/[^a-z0-9]/g, '')]
  return icon ? <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="text-accent shrink-0"><path d={icon.path}/></svg> : <Code2 aria-hidden="true" size={14} className="text-text-muted shrink-0"/>
}
