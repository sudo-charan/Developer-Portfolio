export function SectionSkeleton({ label = 'content' }) {
  return <div role="status" aria-label={'Loading ' + label} className="py-16 px-4">
    <div className="max-w-5xl mx-auto motion-safe:animate-pulse">
      <div className="bg-dark-border w-28 h-4 mb-4" />
      <div className="bg-dark-border w-56 max-w-full h-8 mb-8" />
      <div className="grid sm:grid-cols-2 gap-4">{[0, 1].map(n => <div key={n} className="border border-dark-border bg-dark-surface h-36 p-6"><div className="h-4 w-2/3 bg-dark-border mb-4"/><div className="h-3 w-full bg-dark-border"/></div>)}</div>
    </div>
  </div>
}
export default function SectionState({ state, label, children }) {
  if (state.loading && !state.data?.length) return <SectionSkeleton label={label} />
  if (state.error && !state.data?.length) return <section className="py-16 px-4"><div className="max-w-5xl mx-auto" role="alert">
    <h2 className="section-title">{label}</h2><p className="text-text-secondary">Unable to load this section.</p>
    <button type="button" className="btn-secondary mt-4" onClick={state.retry}>Retry {label.toLowerCase()}</button>
  </div></section>
  if (!state.data?.length) return <section className="py-16 px-4"><div className="max-w-5xl mx-auto">
    <h2 className="section-title">{label}</h2><p className="text-text-secondary">No entries available yet.</p></div></section>
  return <>{state.error && <div className="max-w-5xl mx-auto px-4 text-sm text-text-muted" role="status">Showing previously loaded content. <button type="button" className="underline text-accent" onClick={state.retry}>Retry</button></div>}{children}</>
}
