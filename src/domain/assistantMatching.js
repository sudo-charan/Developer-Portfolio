// Explicit technology mentions only. No inferred years of experience or fit scores.
const definitions = [
  ['React Native','react native'],['React','react.js','reactjs'],['Next.js','nextjs','next.js'],
  ['Node.js','nodejs','node.js'],['JavaScript','javascript','ecmascript','js'],['TypeScript','typescript','ts'],['Python','python'],
  ['Java','java'],['Spring Boot','spring boot','springboot'],['Spring','spring framework'],['C++','c++'],['C#','c#','c sharp'],['.NET','.net','dotnet'],
  ['HTML','html5','html'],['CSS','css3','css'],['Tailwind CSS','tailwindcss','tailwind css','tailwind'],
  ['Angular','angular'],['Vue.js','vue.js','vuejs','vue'],['Svelte','svelte'],['Express.js','express.js','expressjs','express'],
  ['Django','django'],['Flask','flask'],['FastAPI','fastapi'],['PHP','php'],['Laravel','laravel'],
  ['Kotlin','kotlin'],['Swift','swift'],['Flutter','flutter'],['Dart','dart'],['Go','golang'],['Rust','rust'],
  ['SQL','sql'],['PostgreSQL','postgresql','postgres'],['MySQL','mysql'],['MongoDB','mongodb'],['Redis','redis'],
  ['Firebase','firebase'],['Firestore','firestore'],['Supabase','supabase'],['SQLite','sqlite'],
  ['AWS','amazon web services','aws'],['Azure','azure'],['Google Cloud','google cloud','gcp'],['Docker','docker'],['Kubernetes','kubernetes','k8s'],
  ['Git','git'],['GitHub','github'],['GitHub Actions','github actions'],['CI/CD','ci/cd','continuous integration','continuous delivery'],
  ['REST API','rest api','restful api','restful apis','rest apis'],['GraphQL','graphql'],
  ['Machine Learning','machine learning','ml'],['Artificial Intelligence','artificial intelligence','ai'],['TensorFlow','tensorflow'],
  ['PyTorch','pytorch'],['scikit-learn','scikit-learn','sklearn'],['Pandas','pandas'],['NumPy','numpy'],['OpenCV','opencv'],
  ['Linux','linux'],['Bash','bash'],['PowerShell','powershell'],['Jest','jest'],['Vitest','vitest'],['Playwright','playwright'],
  ['Selenium','selenium'],['Expo','expo'],['React Router','react router'],['Vite','vite'],['Figma','figma'],
]
const exactMap = new Map()
const aliases = []
for (const [name,...values] of definitions) {
  for (const alias of new Set([name.toLowerCase(),...values])) {
    exactMap.set(alias,name)
    // Go is easily confused with the English verb; only match Golang in prose.
    if (alias !== 'go') aliases.push({name,alias})
  }
}
const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
const normalize = value => String(value || '').trim().replace(/\s+/g,' ').toLowerCase()
export function canonicalTech(value) {
  const key = normalize(value)
  return exactMap.get(key) || (key && String(value).trim().slice(0,80))
}
function techNames(knowledge) {
  return [...knowledge.skills.map(item=>item.name),...knowledge.projects.flatMap(project=>project.technologies)]
}
export function detectTechnologies(text, knownNames = []) {
  const candidates = [...aliases]
  for (const name of knownNames) {
    const key = normalize(name)
    if (key.length >= 3 && key.length <= 80 && !exactMap.has(key)) candidates.push({name:canonicalTech(name),alias:key})
  }
  const matches = []
  for (const {name,alias} of candidates) {
    const re = new RegExp('(^|[^a-zA-Z0-9_])('+escapeRegex(alias)+')(?=$|[^a-zA-Z0-9_])','gi')
    for (const match of text.matchAll(re)) {
      const start = match.index+match[1].length
      matches.push({start,end:start+match[2].length,name})
    }
  }
  // Prefer the longest overlapping named technology, e.g. React Native over React.
  matches.sort((a,b)=>(b.end-b.start)-(a.end-a.start)||a.start-b.start)
  const chosen = []
  for (const item of matches) if (!chosen.some(other=>item.start<other.end && other.start<item.end)) chosen.push(item)
  return [...new Set(chosen.sort((a,b)=>a.start-b.start).map(item=>item.name))].slice(0,40)
}
export function projectTechnologies(tags) {
  const parts = Array.isArray(tags) ? tags : typeof tags === 'string' ? tags.split(/[,;|\n]/) : []
  return [...new Set(parts.filter(value=>typeof value==='string' && value.trim()).map(canonicalTech))].slice(0,30)
}
const same = (a,b) => normalize(a) === normalize(b)
export function compareRequirements(text,knowledge) {
  const requirements = detectTechnologies(text,techNames(knowledge))
  const matches = requirements.map(name=>{
    const skills = knowledge.skills.filter(skill=>same(canonicalTech(skill.name),name))
    const projects = knowledge.projects.filter(project=>project.technologies.some(tech=>same(tech,name)))
    return {name,skills,projects,listed:skills.length>0||projects.length>0}
  })
  return {requirements,matches:matches.filter(item=>item.listed),unconfirmed:matches.filter(item=>!item.listed).map(item=>item.name)}
}
export function recommendProjects(text,knowledge) {
  const requirements = detectTechnologies(text,techNames(knowledge))
  // No recommendations based merely on unverified concepts or job titles.
  const ranked = knowledge.projects.map(project=>({project,matched:requirements.filter(name=>project.technologies.some(tech=>same(tech,name)))}))
    .filter(item=>item.matched.length).sort((a,b)=>b.matched.length-a.matched.length||Number(Boolean(b.project.featured))-Number(Boolean(a.project.featured))||a.project.name.localeCompare(b.project.name))
  return {requirements,ranked:ranked.slice(0,5)}
}
