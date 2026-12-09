import { useState } from 'react'
import { auth } from '../lib/api.js'

export default function AuthPage({ onSignIn, notice, themeButton }) {
  const [mode, setMode] = useState('login')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const signup = mode === 'signup'

  async function submit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    const form = Object.fromEntries(new FormData(e.target))
    try {
      onSignIn(await (signup ? auth.register(form) : auth.login(form)))
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <div className="flex h-full items-center justify-center overflow-auto p-4">
      <div className="absolute top-3 right-3">{themeButton}</div>
      <div className="panel w-full max-w-sm p-7">
        <h1 className="text-2xl font-bold">designBoard</h1>
        <p className="mb-5 text-sm text-slate-500 dark:text-slate-400">A whiteboard for system and engineering design.</p>
        {notice && <p className="mb-3 text-sm text-amber-600">{notice}</p>}
        <form key={mode} onSubmit={submit} className="space-y-3">
          {signup && <input className="field" name="name" placeholder="Name" aria-label="Name" required maxLength={80} autoComplete="name" />}
          <input className="field" name="email" type="email" placeholder="Email" aria-label="Email" required autoComplete="email" />
          <input className="field" name="password" type="password" placeholder={signup ? 'Password (7+ characters)' : 'Password'} aria-label="Password"
            required minLength={signup ? 8 : undefined} maxLength={72} autoComplete={signup ? 'new-password' : 'current-password'} />
          {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
          <button className="btn-primary w-full" disabled={busy}>{busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'}</button>
        </form>
        <button className="btn mt-3 w-full text-indigo-600 dark:text-indigo-400" onClick={() => { setMode(signup ? 'login' : 'signup'); setError('') }}>
          {signup ? 'I already have an account' : 'Create a new account'}
        </button>
        <button className="btn w-full text-slate-500" onClick={() => onSignIn({ user: { name: 'Guest', guest: true } })}>
          Continue as guest
        </button>
      </div>
    </div>
  )
}
