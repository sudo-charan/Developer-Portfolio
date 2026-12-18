import { normalizeSections } from '../../domain/sections'
import { ArrowUp, ArrowDown } from 'lucide-react'
export default function SectionSettings({ value, onChange }) {
  const sections = normalizeSections(value)
  const move = (index, delta) => {
    const next = [...sections]
    const target = index + delta
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    onChange(next.map(({ id, visible }) => ({ id, visible })))
  }
  const toggle = index => onChange(sections.map((item, i) => ({ id: item.id, visible: i === index ? !item.visible : item.visible })))
  return <div className="border border-dark-border bg-dark-surface p-6">
    <h2 className="text-lg font-semibold mb-2 font-mono">SECTION MANAGEMENT</h2>
    <p className="text-sm text-text-secondary mb-4">Reorder and show or hide homepage sections. The hero remains first.</p>
    {sections.map((item, i) => <div key={item.id} className="flex items-center justify-between gap-3 border-b border-dark-border py-3">
      <label className="flex items-center gap-2"><input type="checkbox" checked={item.visible} onChange={() => toggle(i)}/>{item.label}</label>
      <div className="flex gap-2">
        <button type="button" disabled={i === 0} aria-label={'Move ' + item.label + ' up'} onClick={() => move(i,-1)} className="btn-secondary p-2 disabled:opacity-40"><ArrowUp size={16}/></button>
        <button type="button" disabled={i === sections.length - 1} aria-label={'Move ' + item.label + ' down'} onClick={() => move(i,1)} className="btn-secondary p-2 disabled:opacity-40"><ArrowDown size={16}/></button>
      </div>
    </div>)}
  </div>
}
