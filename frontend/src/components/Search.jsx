import { useState } from 'react'

/** Shared overlay for the command palette and "Find on canvas". */
export default function Search({ title, items, onClose }) {
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const found = items.filter((i) => i.label.toLowerCase().includes(query.toLowerCase()))
  const pick = (item) => { onClose(); item.run() }

  return (
    <div className="chrome absolute inset-0 z-40 flex justify-center bg-black/30 pt-24" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-label={title} className="panel flex h-fit max-h-[70%] w-96 max-w-[92%] flex-col p-2">
        <input autoFocus className="field mb-1.5" placeholder={title} aria-label={title} value={query}
          onChange={(e) => { setQuery(e.target.value); setIndex(0) }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') onClose()
            else if (e.key === 'ArrowDown') { e.preventDefault(); setIndex((i) => Math.min(i + 1, found.length - 1)) }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setIndex((i) => Math.max(i - 1, 0)) }
            else if (e.key === 'Enter' && found[index]) pick(found[index])
          }} />
        <div className="overflow-y-auto">
          {found.map((item, i) => (
            <button key={item.key ?? item.label} className={`item ${i === index ? 'bg-slate-100 dark:bg-slate-800' : ''}`} onClick={() => pick(item)}>
              <span className="truncate">{item.label}</span>
            </button>
          ))}
          {!found.length && <p className="px-3 py-2 text-sm text-slate-500">Nothing found.</p>}
        </div>
      </div>
    </div>
  )
}
