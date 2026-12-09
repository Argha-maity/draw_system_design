import { useCallback, useEffect, useRef, useState } from 'react'
import { boardStore } from '../lib/api.js'
import { TEMPLATES } from '../lib/templates.js'
import { parseBoardFile } from '../lib/schema.js'

export default function Dashboard({ user, onOpen, onSignOut, themeButton }) {
  const [boards, setBoards] = useState(null)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const file = useRef(null)
  const store = boardStore(user)

  const load = useCallback(() => boardStore(user).list().then(setBoards).catch((e) => setError(e.message)), [user])
  useEffect(() => { load() }, [load])

  const run = async (action) => {
    setError('')
    try { await action() } catch (e) { setError(e.message) }
  }
  const create = (name, elements) => run(async () => onOpen((await store.create({ name, elements })).id))

  return (
    <div className="h-full overflow-auto">
      <header className="flex items-center gap-3 border-b border-slate-200 px-5 py-3 dark:border-slate-800">
        <span className="ml-auto truncate text-sm text-slate-500">{user.name}</span>
        {themeButton}
        <button className="btn" onClick={onSignOut}>{user.guest ? 'Sign in' : 'Sign out'}</button>
      </header>
      <main className="mx-auto max-w-5xl p-5">
        {error && <p role="alert" className="mb-3 text-sm text-red-500">{error}</p>}
        <div className="mb-6 flex flex-wrap gap-3">
          {Object.entries(TEMPLATES).map(([name, elements]) => (
            <button key={name} className="btn-primary" onClick={() => create(name === 'Blank board' ? 'Untitled board' : name, elements)}>+ {name}</button>
          ))}
          <button className="btn border border-slate-300 dark:border-slate-700" onClick={() => file.current.click()}>Import JSON</button>
          <input ref={file} type="file" accept=".json,application/json" hidden onChange={(e) => {
            const f = e.target.files[0]
            e.target.value = ''
            if (f) run(async () => {
              const { name, elements } = parseBoardFile(await f.text())
              await create(name, elements)
            })
          }} />
        </div>
        <input className="field mb-4 max-w-xs" placeholder="Search boards" aria-label="Search boards" value={query} onChange={(e) => setQuery(e.target.value)} />
        {boards === null ? <p className="text-sm text-slate-500">{error ? '' : 'Loading…'}</p>
          : boards.length === 0 ? <p className="text-sm text-slate-500">No boards yet. Start with one of the buttons above.</p>
          : (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {boards.filter((b) => b.name.toLowerCase().includes(query.toLowerCase())).map((b) => (
                <li key={b.id} className="panel p-4">
                  <button className="block w-full cursor-pointer text-left" onClick={() => onOpen(b.id)}>
                    <span className="block truncate font-medium">{b.name}</span>
                    <span className="text-xs text-slate-500">Edited {new Date(b.updatedAt).toLocaleString()}</span>
                  </button>
                  <div className="mt-3 flex gap-1">
                    <button className="btn" onClick={() => run(async () => {
                      const full = await store.get(b.id)
                      await store.create({ name: `${full.name} (copy)`.slice(0, 120), elements: full.elements })
                      await load()
                    })}>Duplicate</button>
                    <button className="btn text-red-500" onClick={() => {
                      if (window.confirm(`Delete "${b.name}"? This cannot be undone.`)) run(async () => { await store.remove(b.id); await load() })
                    }}>Delete</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
      </main>
    </div>
  )
}
