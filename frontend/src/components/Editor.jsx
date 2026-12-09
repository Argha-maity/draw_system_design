import { useCallback, useEffect, useRef, useState } from 'react'
import Canvas from './Canvas.jsx'
import Palette from './Palette.jsx'
import StylePanel from './StylePanel.jsx'
import Menu, { MOD } from './Menu.jsx'
import Search from './Search.jsx'
import UiIcon from './UiIcon.jsx'
import { boardStore } from '../lib/api.js'
import { boundsOf, clone, detach, translate, uid, unionBounds } from '../lib/geometry.js'
import { exportJson, exportPng, exportSvg, readImage } from '../lib/export.js'
import { parseBoardFile } from '../lib/schema.js'
import { ICONS } from '../lib/icons.js'

// [id, label, shortcut]. Toolbar order; the highlighter lives under "More".
const TOOLS = [
  ['pan', 'Hand', 'H'], ['select', 'Select', 'V'], ['rect', 'Rectangle', 'R'], ['diamond', 'Diamond', 'D'],
  ['ellipse', 'Ellipse', 'O'], ['arrow', 'Arrow', 'A'], ['line', 'Line', 'L'], ['pen', 'Pencil', 'P'],
  ['text', 'Text', 'T'], ['note', 'Note', 'N'], ['eraser', 'Eraser', 'E'], ['highlight', 'Highlighter', 'M'],
]

const HINTS = {
  select: 'To move the canvas, hold Space or the scroll wheel while dragging, or use the Hand tool',
  pan: 'Drag to move the canvas',
  text: 'Click on the canvas to type',
  eraser: 'Drag across what you want to erase',
  arrow: 'Drag from one shape to another to connect them',
  line: 'Drag from one shape to another to connect them',
  pen: 'Drag to draw',
  highlight: 'Drag to highlight',
}

export default function Editor({ user, boardId, onBack, onSignOut, theme }) {
  const [elements, setElements] = useState([])
  const [name, setName] = useState('')
  const [loaded, setLoaded] = useState(false)
  const [status, setStatus] = useState('Loading…')
  const [message, setMessage] = useState('')
  const [tool, setToolState] = useState('select')
  const [style, setStyle] = useState({ color: 'ink', fill: 'none', size: 2, dashed: false })
  const [eraserMode, setEraserMode] = useState('object')
  const [selection, setSelection] = useState([])
  const [view, setView] = useState({ x: 300, y: 120, zoom: 1 })
  const [grid, setGrid] = useState(false)
  const [snap, setSnap] = useState(false)
  const [palette, setPalette] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [more, setMore] = useState(false)
  const [locked, setLocked] = useState(false)
  const [search, setSearch] = useState(null) // 'commands' | 'find'
  const [help, setHelp] = useState(false)
  const history = useRef({ past: [], future: [] })
  const [, setHistoryTick] = useState(0)
  const svgRef = useRef(null)
  const clipboard = useRef([])
  const importInput = useRef(null)
  const imageInput = useRef(null)

  // The latest board, and what was last saved, so saves never overlap or go stale.
  const latest = useRef({ name, elements })
  latest.current = { name, elements }
  const saved = useRef({ name: '', elements: null, version: 0 })
  const saving = useRef(null)

  useEffect(() => {
    let alive = true
    boardStore(user).get(boardId).then((board) => {
      if (!alive) return
      saved.current = { name: board.name, elements: board.elements, version: board.version }
      setName(board.name)
      setElements(board.elements)
      setLoaded(true)
      setStatus('Saved')
    }).catch((e) => alive && setStatus(e.message))
    return () => { alive = false }
  }, [boardId, user])

  const dirty = () => loaded && (latest.current.name !== saved.current.name || latest.current.elements !== saved.current.elements)

  const save = useCallback(async () => {
    while (saving.current) await saving.current
    const { name: n, elements: els } = latest.current
    if (!saved.current.elements || (n === saved.current.name && els === saved.current.elements)) return true
    setStatus('Saving…')
    saving.current = (async () => {
      try {
        const result = await boardStore(user).update(boardId, { name: n.trim() || 'Untitled board', elements: els, version: saved.current.version })
        saved.current = { name: n, elements: els, version: result.version }
        setStatus('Saved')
        return true
      } catch (e) {
        setStatus(e.status === 409 ? 'Not saved: changed in another tab. Export, then reopen.' : `Not saved: ${e.message}`)
        return false
      }
    })()
    const ok = await saving.current
    saving.current = null
    return ok
  }, [boardId, user])

  // Autosave shortly after the last change.
  useEffect(() => {
    if (!dirty()) return
    setStatus('Unsaved changes')
    const timer = setTimeout(save, 1200)
    return () => clearTimeout(timer)
  }, [name, elements, loaded, save])

  useEffect(() => {
    const warn = (e) => { if (dirty()) e.preventDefault() }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  })

  /** Records the current board so the next change can be undone. */
  const checkpoint = useCallback(() => {
    const h = history.current
    h.past = [...h.past.slice(-99), latest.current.elements]
    h.future = []
    setHistoryTick((t) => t + 1)
  }, [])

  const step = (from, to) => {
    const h = history.current
    if (!h[from].length) return
    h[to].push(latest.current.elements)
    setElements(h[from].pop())
    setSelection([])
    setHistoryTick((t) => t + 1)
  }
  const undo = () => step('past', 'future')
  const redo = () => step('future', 'past')

  const setTool = useCallback((t) => { setToolState(t); setMore(false); setMenuOpen(false); if (t !== 'select') setSelection([]) }, [])

  const change = (next) => { checkpoint(); setElements(next) }
  const chosen = () => elements.filter((e) => selection.includes(e.id))
  const remove = () => {
    if (!selection.length) return
    change(detach(elements.filter((e) => !selection.includes(e.id)), elements))
    setSelection([])
  }
  const add = (list) => {
    if (!list.length) return
    change([...elements, ...list])
    setToolState('select')
    setSelection(list.map((e) => e.id))
  }
  const duplicate = () => add(clone(chosen(), 24, elements))
  const reorder = (toFront) => {
    if (!selection.length) return
    const sel = chosen(), rest = elements.filter((e) => !selection.includes(e.id))
    change(toFront ? [...rest, ...sel] : [...sel, ...rest])
  }
  const restyle = (patch) => {
    setStyle((s) => ({ ...s, ...patch }))
    if (selection.length) change(elements.map((e) => (selection.includes(e.id) ? { ...e, ...patch } : e)))
  }

  const centre = () => {
    const r = svgRef.current.getBoundingClientRect()
    return [(r.width / 2 - view.x) / view.zoom, (r.height / 2 - view.y) / view.zoom]
  }
  const addIcon = (icon) => {
    const [x, y] = centre()
    const offset = (elements.length % 6) * 16
    add([{ id: uid(), type: 'icon', icon, x: x - 36 + offset, y: y - 36 + offset, w: 72, h: 72, color: style.color, fill: 'none', size: 2, text: ICONS[icon].label }])
  }

  const zoomBy = (factor) => {
    const r = svgRef.current.getBoundingClientRect()
    setView((v) => {
      const zoom = Math.min(4, Math.max(0.15, v.zoom * factor))
      return { zoom, x: r.width / 2 - ((r.width / 2 - v.x) / v.zoom) * zoom, y: r.height / 2 - ((r.height / 2 - v.y) / v.zoom) * zoom }
    })
  }
  const fit = () => {
    const b = unionBounds(elements, new Map(elements.map((e) => [e.id, e])))
    const r = svgRef.current.getBoundingClientRect()
    // Keep the drawing clear of the shapes panel when it is open on a wide screen.
    const width = r.width - (palette && r.width >= 768 ? 240 : 0)
    if (!b) return setView({ x: width / 2, y: r.height / 2, zoom: 1 })
    const zoom = Math.min(1, Math.max(0.15, Math.min((width - 80) / (b.w || 1), (r.height - 200) / (b.h || 1))))
    setView({ zoom, x: width / 2 - (b.x + b.w / 2) * zoom, y: r.height / 2 - (b.y + b.h / 2) * zoom })
  }

  // Open a board with its whole drawing in view.
  useEffect(() => {
    if (loaded && latest.current.elements.length) fit()
  }, [loaded])

  const attempt = async (action) => {
    setMessage('')
    try { await action() } catch (e) { setMessage(e.message) }
  }

  const importFile = (file) => attempt(async () => {
    const { elements: incoming, skipped } = parseBoardFile(await file.text())
    add(clone(incoming, 0, incoming))
    if (skipped) setMessage(`Imported. ${skipped} unsupported item(s) were skipped.`)
  })
  const importImage = (file) => attempt(async () => {
    const { src, w, h } = await readImage(file)
    const s = Math.min(1, 480 / Math.max(w, h))
    const [x, y] = centre()
    add([{ id: uid(), type: 'image', src, x: x - (w * s) / 2, y: y - (h * s) / 2, w: w * s, h: h * s, color: 'ink', fill: 'none', size: 2 }])
  })

  useEffect(() => {
    const onKey = (e) => {
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return
      const mod = e.ctrlKey || e.metaKey
      const k = e.key.toLowerCase()
      const handled = () => e.preventDefault()
      if (mod && k === 'z') { handled(); e.shiftKey ? redo() : undo() }
      else if (mod && k === 'y') { handled(); redo() }
      else if (mod && k === 's') { handled(); save() }
      else if (mod && k === 'o') { handled(); actions.open() }
      else if (mod && e.shiftKey && k === 'e') { handled(); actions.png() }
      else if (mod && k === '/') { handled(); actions.commands() }
      else if (mod && k === 'f') { handled(); actions.find() }
      else if (mod && k === 'a') { handled(); setToolState('select'); setSelection(elements.map((x) => x.id)) }
      else if (mod && k === 'd') { handled(); duplicate() }
      else if (mod && k === 'c') { clipboard.current = clone(chosen(), 0, elements) }
      else if (mod && k === 'v') { handled(); add(clone(clipboard.current, 24, clipboard.current)) }
      else if (mod) return
      else if (k === 'delete' || k === 'backspace') { handled(); remove() }
      else if (k === '?') { setHelp((h) => !h) }
      else if (k === 'escape') { setSelection([]); setTool('select'); setHelp(false); setSearch(null) }
      else if (k.startsWith('arrow') && selection.length) {
        handled()
        const n = e.shiftKey ? 10 : 1
        const [dx, dy] = { arrowleft: [-n, 0], arrowright: [n, 0], arrowup: [0, -n], arrowdown: [0, n] }[k]
        change(elements.map((x) => (selection.includes(x.id) ? translate(x, dx, dy) : x)))
      } else {
        const found = TOOLS.find((t) => t[2].toLowerCase() === k)
        if (found) setTool(found[0])
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const back = async () => {
    if (await save() || window.confirm('Changes could not be saved. Leave anyway?')) onBack()
  }

  if (!loaded) {
    return <div className="p-6"><button className="btn" onClick={onBack}>Back to boards</button><p className="mt-3">{status}</p></div>
  }

  const close = (action) => () => { setMenuOpen(false); setMore(false); action() }
  const reset = () => {
    if (elements.length && window.confirm('Clear the whole board? You can undo this.')) { change([]); setSelection([]) }
  }
  const actions = {
    open: close(() => importInput.current.click()),
    saveFile: close(() => exportJson(name, elements)),
    png: close(() => attempt(() => exportPng(name, svgRef.current, elements))),
    svg: close(() => attempt(() => exportSvg(name, svgRef.current, elements))),
    print: close(() => window.print()),
    image: close(() => imageInput.current.click()),
    commands: close(() => setSearch('commands')),
    find: close(() => setSearch('find')),
    help: close(() => setHelp(true)),
    reset: close(reset),
    boards: close(back),
    account: close(async () => {
      if (await save() || window.confirm('Changes could not be saved. Leave anyway?')) onSignOut()
    }),
  }

  const commands = [
    ...TOOLS.map(([id, label]) => ({ label: `Tool: ${label}`, run: () => setTool(id) })),
    { label: 'Open file', run: actions.open }, { label: 'Save to file (JSON)', run: actions.saveFile },
    { label: 'Export PNG image', run: actions.png }, { label: 'Export SVG image', run: actions.svg },
    { label: 'Print / PDF', run: actions.print }, { label: 'Insert image', run: actions.image },
    { label: 'Find on canvas', run: () => setSearch('find') }, { label: 'Show or hide shapes', run: () => setPalette((p) => !p) },
    { label: 'Show or hide grid', run: () => setGrid((g) => !g) }, { label: 'Toggle snap to grid', run: () => setSnap((v) => !v) },
    { label: 'Toggle light / dark theme', run: () => theme.setMode(theme.dark ? 'light' : 'dark') },
    { label: 'Zoom to fit', run: fit }, { label: 'Reset the canvas', run: reset }, { label: 'My boards', run: back },
    ...Object.entries(ICONS).map(([id, icon]) => ({ label: `Add shape: ${icon.label}`, run: () => addIcon(id) })),
  ]

  const byId = new Map(elements.map((e) => [e.id, e]))
  const findable = elements.filter((e) => e.text).map((el) => ({
    key: el.id,
    label: el.text.replace(/\s+/g, ' '),
    run: () => {
      const b = boundsOf(el, byId)
      const r = svgRef.current.getBoundingClientRect()
      setToolState('select')
      setSelection([el.id])
      setView((v) => ({ ...v, x: r.width / 2 - (b.x + b.w / 2) * v.zoom, y: r.height / 2 - (b.y + b.h / 2) * v.zoom }))
    },
  }))

  // True when the board has content but none of it is on screen.
  const lost = (() => {
    const r = svgRef.current?.getBoundingClientRect()
    return !!r && elements.length > 0 && !elements.some((el) => {
      const b = boundsOf(el, byId)
      const x = b.x * view.zoom + view.x, y = b.y * view.zoom + view.y
      return x < r.width && y < r.height && x + b.w * view.zoom > 0 && y + b.h * view.zoom > 0
    })
  })()

  const toolButton = ([id, label, key]) => (
    <button key={id} className={`btn relative flex h-10 w-10 items-center justify-center !p-0 ${tool === id ? 'btn-on' : ''}`}
      aria-label={label} aria-pressed={tool === id} title={`${label} (${key})`} onClick={() => setTool(id)}>
      <UiIcon name={id} /><span className="absolute right-1 bottom-0 text-[9px] opacity-50">{key}</span>
    </button>
  )

  return (
    <div className="relative h-full overflow-hidden">
      <div className="absolute inset-0" onPointerDownCapture={() => { setMenuOpen(false); setMore(false) }}>
        <Canvas {...{ svgRef, elements, setElements, checkpoint, tool, setTool, style, eraserMode, selection, setSelection, view, setView, grid, snap, locked }} />
      </div>

      <button className="chip absolute top-3 left-3 z-20 !px-2.5" aria-label="Menu" title="Menu" aria-expanded={menuOpen} onClick={() => { setMenuOpen(!menuOpen); setMore(false) }}><UiIcon name="menu" /></button>
      {menuOpen && <Menu {...{ actions, name, setName, user, theme, grid, setGrid, snap, setSnap }} empty={!elements.length} />}

      {/* Toolbar sits at the top on wide screens and above the bottom controls on narrow ones. */}
      <div className="absolute bottom-16 left-1/2 z-10 flex w-max max-w-[96%] -translate-x-1/2 flex-col items-center gap-2 lg:top-3 lg:bottom-auto lg:flex-col-reverse lg:justify-end">
        <p className="chrome pointer-events-none hidden text-center text-xs text-slate-500 lg:order-first lg:block">{HINTS[tool] ?? 'Click or drag on the canvas to add a shape'}</p>
        <nav aria-label="Tools" className="panel flex max-w-full items-center gap-0.5 p-1">
          <div className="flex min-w-0 flex-wrap items-center justify-center gap-0.5">
            <button className={`btn flex h-10 w-10 items-center justify-center !p-0 ${locked ? 'btn-on' : ''}`} aria-label="Lock" aria-pressed={locked} title="Keep the selected tool active after drawing" onClick={() => setLocked(!locked)}><UiIcon name={locked ? 'lock' : 'unlock'} /></button>
            <span className="mx-1 h-6 w-px shrink-0 bg-slate-200 dark:bg-slate-800" />
            {TOOLS.filter((t) => t[0] !== 'highlight').map(toolButton)}
          </div>
          <span className="mx-1 h-6 w-px shrink-0 bg-slate-200 dark:bg-slate-800" />
          <button className={`btn flex h-10 w-10 items-center justify-center !p-0 ${more || tool === 'highlight' ? 'btn-on' : ''}`} aria-label="More" title="More tools" aria-expanded={more} onClick={() => { setMore(!more); setMenuOpen(false) }}><UiIcon name="more" /></button>
        </nav>
        {more && (
          <div className="panel absolute right-0 bottom-full mb-1 w-44 p-1 lg:top-13 lg:bottom-auto">
            <button className="item" aria-label="Highlighter M" onClick={() => setTool('highlight')}><span className="flex items-center gap-2"><UiIcon name="highlight" />Highlighter</span><span className="text-xs text-slate-500">M</span></button>
            <button className="item" onClick={actions.image}><span className="flex items-center gap-2"><UiIcon name="image" />Insert image</span></button>
          </div>
        )}
      </div>

      <div className="absolute top-3 right-3 z-20 flex items-center gap-2">
        {user.guest
          ? <button className="chip !bg-indigo-600/10 font-medium text-indigo-600 dark:!bg-indigo-400/15 dark:text-indigo-400" onClick={actions.account}>Sign in</button>
          : <button className="chip max-w-24 truncate max-sm:hidden" onClick={actions.boards} title="My boards">{user.name}</button>}
        <button className={`chip ${palette ? '!bg-[#e0dfff] dark:!bg-[#403e6a]' : ''}`} aria-pressed={palette} onClick={() => setPalette(!palette)}>Shapes</button>
      </div>

      <span data-testid="status" role="status" className="chrome absolute top-14 right-3 z-10 max-w-64 text-right text-xs text-slate-500">{status}</span>

      {palette && <Palette onPick={addIcon} />}

      {!menuOpen && (
        <StylePanel {...{ style, restyle, tool, eraserMode, setEraserMode }} hasSelection={selection.length > 0}
          onDuplicate={duplicate} onDelete={remove} onFront={() => reorder(true)} onBack={() => reorder(false)} />
      )}

      <div className="absolute bottom-3 left-3 z-10 flex gap-2">
        <div className="panel flex items-center p-0.5 !shadow-none">
          <button className="btn" onClick={() => zoomBy(1 / 1.2)} aria-label="Zoom out">−</button>
          <button className="btn w-14" onClick={() => zoomBy(1 / view.zoom)} title="Reset zoom">{Math.round(view.zoom * 100)}%</button>
          <button className="btn" onClick={() => zoomBy(1.2)} aria-label="Zoom in">+</button>
          <button className="btn" onClick={fit}>Fit</button>
        </div>
        <div className="panel flex items-center p-0.5 !shadow-none">
          <button className="btn" onClick={undo} disabled={!history.current.past.length} title={`Undo (${MOD}+Z)`}>Undo</button>
          <button className="btn" onClick={redo} disabled={!history.current.future.length} title={`Redo (${MOD}+Y)`}>Redo</button>
        </div>
      </div>

      {lost && <button className="panel absolute bottom-3 left-1/2 z-10 -translate-x-1/2 cursor-pointer px-5 py-2 text-sm whitespace-nowrap max-lg:top-20 max-lg:bottom-auto" onClick={fit}>Scroll back to content</button>}

      <button className="chip absolute right-3 bottom-3 z-10" onClick={() => setHelp(!help)}>Help</button>

      {message && (
        <div role="alert" className="panel absolute top-20 left-1/2 z-30 -translate-x-1/2 px-4 py-2 text-sm">
          {message} <button className="btn" onClick={() => setMessage('')}>Close</button>
        </div>
      )}
      {help && (
        <div className="panel absolute right-3 bottom-14 z-30 max-h-[75%] w-72 overflow-y-auto p-4 text-sm">
          <p className="mb-2 font-semibold">Shortcuts</p>
          {TOOLS.map(([id, label, key]) => <div key={id} className="flex justify-between"><span>{label}</span><kbd>{key}</kbd></div>)}
          <p className="mt-2 text-slate-500">Space + drag or wheel pans. {MOD} + wheel zooms. Double-click a shape or arrow to label it. {MOD}+C / V / D / A / S. Delete removes. Arrow keys nudge.</p>
        </div>
      )}
      {search === 'commands' && <Search title="Search commands" items={commands} onClose={() => setSearch(null)} />}
      {search === 'find' && <Search title="Find on canvas" items={findable} onClose={() => setSearch(null)} />}

      <input ref={importInput} data-testid="import-json" type="file" accept=".json,application/json" hidden onChange={(e) => { const f = e.target.files[0]; e.target.value = ''; if (f) importFile(f) }} />
      <input ref={imageInput} data-testid="import-image" type="file" accept="image/png,image/jpeg,image/gif,image/webp" hidden onChange={(e) => { const f = e.target.files[0]; e.target.value = ''; if (f) importImage(f) }} />
    </div>
  )
}
