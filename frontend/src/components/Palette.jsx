import { useState } from 'react'
import { ICON_GROUPS } from '../lib/icons.js'

export default function Palette({ onPick }) {
  const [query, setQuery] = useState('')
  const groups = ICON_GROUPS
    .map(([title, list]) => [title, list.filter(([, label]) => `${title} ${label}`.toLowerCase().includes(query.toLowerCase()))])
    .filter(([, list]) => list.length)

  return (
    <aside className="panel absolute top-20 right-3 bottom-16 z-20 flex w-56 flex-col p-2">
      <input className="field mb-2" placeholder="Search icons" aria-label="Search icons" value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="overflow-y-auto">
        {groups.map(([title, list]) => (
          <details key={title} open={!!query || title === 'System design' || title === 'Clients & network'}>
            <summary className="cursor-pointer py-1 text-xs font-semibold text-slate-500 uppercase">{title}</summary>
            <div className="grid grid-cols-3 gap-1 pb-2">
              {list.map(([id, label, d]) => (
                <button key={id} className="btn flex flex-col items-center !px-0.5" title={`${label}: click or drag onto the board`} aria-label={label}
                  draggable onDragStart={(e) => e.dataTransfer.setData('text/icon', id)} onClick={() => onPick(id)}>
                  <svg viewBox="0 0 48 48" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
                  <span className="w-full truncate text-[10px]">{label}</span>
                </button>
              ))}
            </div>
          </details>
        ))}
        {!groups.length && <p className="p-2 text-xs text-slate-500">No icons match.</p>}
      </div>
    </aside>
  )
}
