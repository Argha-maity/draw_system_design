import { useEffect, useState } from 'react'
import AuthPage from './components/AuthPage.jsx'
import Dashboard from './components/Dashboard.jsx'
import Editor from './components/Editor.jsx'
import { session } from './lib/api.js'

const DEFAULT_BG = { light: '#ffffff', dark: '#121212' }
const stored = (key, fallback) => {
  try { return localStorage.getItem(key) ?? fallback } catch { return fallback }
}
const store = (key, value) => {
  try { localStorage.setItem(key, value) } catch { /* storage blocked */ }
}
const systemDark = () => window.matchMedia('(prefers-color-scheme: dark)')

function initialBackground() {
  try { return { ...DEFAULT_BG, ...JSON.parse(stored('db.background', '{}')) } } catch { return DEFAULT_BG }
}

export default function App() {
  const [user, setUser] = useState(() => session.get()?.user ?? null)
  const [boardId, setBoardId] = useState(null)
  const [mode, setMode] = useState(() => stored('db.theme', 'system'))
  const [prefersDark, setPrefersDark] = useState(() => systemDark().matches)
  const [background, setBackground] = useState(initialBackground)
  const [notice, setNotice] = useState('')
  const dark = mode === 'dark' || (mode === 'system' && prefersDark)

  useEffect(() => {
    const query = systemDark()
    const update = () => setPrefersDark(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  useEffect(() => { store('db.theme', mode) }, [mode])
  useEffect(() => { store('db.background', JSON.stringify(background)) }, [background])
  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', dark)
    root.style.setProperty('--board', background[dark ? 'dark' : 'light'])
  }, [dark, background])

  useEffect(() => {
    const expired = () => { session.clear(); setUser(null); setBoardId(null); setNotice('Your session expired. Please sign in again.') }
    window.addEventListener('db:expired', expired)
    return () => window.removeEventListener('db:expired', expired)
  }, [])

  const signIn = (result) => { session.set(result); setUser(result.user); setNotice('') }
  const signOut = () => { session.clear(); setUser(null); setBoardId(null) }
  const themeButton = (
    <button className="btn" onClick={() => setMode(dark ? 'light' : 'dark')} aria-label="Toggle theme">
      {dark ? 'Light mode' : 'Dark mode'}
    </button>
  )
  const theme = {
    mode, setMode, dark,
    background: background[dark ? 'dark' : 'light'],
    setBackground: (color) => setBackground((b) => ({ ...b, [dark ? 'dark' : 'light']: color })),
  }

  return (
    <div className="h-full bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {!user ? <AuthPage onSignIn={signIn} notice={notice} themeButton={themeButton} />
        : boardId ? <Editor key={boardId} user={user} boardId={boardId} onBack={() => setBoardId(null)} onSignOut={signOut} theme={theme} />
        : <Dashboard user={user} onOpen={setBoardId} onSignOut={signOut} themeButton={themeButton} />}
    </div>
  )
}
