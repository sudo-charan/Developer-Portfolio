import { track } from '@vercel/analytics'
// Fixed event names and no visitor details.
export function trackPortfolioEvent(name, projectId) {
  try {
    track(name, projectId ? { projectId: String(projectId).slice(0, 100) } : undefined)
  } catch { /* Metrics must never block portfolio actions. */ }
}
