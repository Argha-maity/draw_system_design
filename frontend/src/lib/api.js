import { uid } from './geometry.js'

const API =
  import.meta.env?.DEV
    ? 'http://localhost:9000/api'
    : 'https://draw-system-design-backend.onrender.com/api'

const read = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback }
}

export const session = {
  get: () => read('db.session', null),
  set: (s) => { try { localStorage.setItem('db.session', JSON.stringify(s)) } catch { /* storage blocked */ } },
  clear: () => { try { localStorage.removeItem('db.session') } catch { /* storage blocked */ } },
}

async function request(path, { method = 'GET', body } = {}) {
  const token = session.get()?.token
  let res
  try {
    res = await fetch(API + path, {
      method,
      headers: {
        ...(body && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body && JSON.stringify(body),
    })
  } catch {
    throw new Error('Cannot reach the server')
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null)
  if (!res.ok) {
    // An expired token sends the user back to sign-in. A wrong password on /auth does not.
    if (res.status === 401 && !path.startsWith('/auth/')) window.dispatchEvent(new Event('db:expired'))
    const error = new Error(data?.message || `Request failed (${res.status})`)
    error.status = res.status
    throw error
  }
  return data
}

export const auth = {
  register: (body) => request('/auth/register', { method: 'POST', body }),
  login: (body) => request('/auth/login', { method: 'POST', body }),
}

const remote = {
  list: () => request('/boards'),
  get: (id) => request(`/boards/${id}`),
  create: (body) => request('/boards', { method: 'POST', body }),
  update: (id, body) => request(`/boards/${id}`, { method: 'PUT', body }),
  remove: (id) => request(`/boards/${id}`, { method: 'DELETE' }),
}

const all = () => read('db.guest', [])
const write = (boards) => {
  try { localStorage.setItem('db.guest', JSON.stringify(boards)) } catch {
    throw new Error('Browser storage is full. Export the board or sign in.')
  }
}
const local = {
  list: async () => all().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
  get: async (id) => {
    const board = all().find((b) => b.id === id)
    if (!board) throw new Error('Board not found')
    return board
  },
  create: async (body) => {
    const board = { ...body, id: uid(), updatedAt: new Date().toISOString(), version: 0 }
    write([...all(), board])
    return board
  },
  update: async (id, body) => {
    const board = { ...body, id, updatedAt: new Date().toISOString(), version: (body.version ?? 0) + 1 }
    write(all().map((b) => (b.id === id ? board : b)))
    return board
  },
  remove: async (id) => write(all().filter((b) => b.id !== id)),
}

export const boardStore = (user) => (user.guest ? local : remote)
