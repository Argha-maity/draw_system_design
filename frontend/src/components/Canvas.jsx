import { useEffect, useMemo, useRef, useState } from 'react'
import ElementView from './ElementView.jsx'
import { ICONS } from '../lib/icons.js'
import { boundsOf, erase, hit, isLinear, isStroke, normRect, topHit, translate, uid } from '../lib/geometry.js'

const GRID = 20
const ERASER = 12
const CONNECTABLE = ['rect', 'ellipse', 'diamond', 'icon', 'note', 'image']

export default function Canvas({ svgRef, elements, setElements, checkpoint, tool, setTool, style,
  eraserMode, selection, setSelection, view, setView, grid, snap, locked }) {
  const drag = useRef(null)
  const pointers = useRef(new Map())
  const [draft, setDraft] = useState(null)
  const [marquee, setMarquee] = useState(null)
  const [editing, setEditing] = useState(null)
  const [cursor, setCursor] = useState(null)
  const [space, setSpace] = useState(false)

  const byId = useMemo(() => new Map(elements.map((e) => [e.id, e])), [elements])

  useEffect(() => {
    const key = (e) => { if (e.code === 'Space' && !/INPUT|TEXTAREA/.test(e.target.tagName)) { e.preventDefault(); setSpace(e.type === 'keydown') } }
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', key)
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('keyup', key) }
  }, [])

  // Wheel pans; Ctrl/Cmd + wheel (and trackpad pinch) zooms around the pointer.
  useEffect(() => {
    const svg = svgRef.current
    const wheel = (e) => {
      e.preventDefault()
      const r = svg.getBoundingClientRect()
      setView((v) => {
        if (!e.ctrlKey && !e.metaKey) return { ...v, x: v.x - e.deltaX, y: v.y - e.deltaY }
        const zoom = Math.min(4, Math.max(0.15, v.zoom * Math.exp(-e.deltaY * 0.01)))
        const px = e.clientX - r.left, py = e.clientY - r.top
        return { zoom, x: px - ((px - v.x) / v.zoom) * zoom, y: py - ((py - v.y) / v.zoom) * zoom }
      })
    }
    svg.addEventListener('wheel', wheel, { passive: false })
    return () => svg.removeEventListener('wheel', wheel)
  }, [svgRef, setView])

  const screen = (e) => {
    const r = svgRef.current.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }
  const world = (e) => {
    const [x, y] = screen(e)
    return [(x - view.x) / view.zoom, (y - view.y) / view.zoom]
  }
  const snapped = (v) => (snap ? Math.round(v / GRID) * GRID : v)
  const target = (x, y) => topHit(elements.filter((e) => CONNECTABLE.includes(e.type)).map((e) => ({ ...e, fill: 'ink' })), x, y, byId, 8)?.id ?? null

  function eraseAt(x, y) {
    // Work from the drag's own copy: several moves can arrive before React re-renders.
    const next = erase(drag.current.list, x, y, ERASER / view.zoom, eraserMode)
    if (next !== drag.current.list) {
      drag.current.list = next
      if (!drag.current.saved) { checkpoint(); drag.current.saved = true }
      setElements(next)
    }
  }

  function onPointerDown(e) {
    if (editing) return
    svgRef.current.setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, screen(e))
    if (pointers.current.size === 2) { // two fingers: pinch to zoom and pan
      setDraft(null); setMarquee(null)
      const [a, b] = [...pointers.current.values()]
      drag.current = { kind: 'pinch', dist: Math.hypot(a[0] - b[0], a[1] - b[1]), mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], view }
      return
    }
    const [x, y] = world(e)
    if (tool === 'pan' || space || e.button === 1) {
      drag.current = { kind: 'pan', start: screen(e), view }
    } else if (e.button !== 0) {
      return
    } else if (tool === 'select') {
      const sel = elements.filter((el) => selection.includes(el.id))
      const only = sel.length === 1 && !isLinear(sel[0]) && !isStroke(sel[0]) ? sel[0] : null
      if (only && Math.hypot(x - only.x - only.w, y - only.y - only.h) * view.zoom < 10) {
        drag.current = { kind: 'resize', el: only }
        return
      }
      const found = topHit(elements, x, y, byId, 6 / view.zoom)
      if (found) {
        let ids = selection
        if (e.shiftKey) ids = selection.includes(found.id) ? selection.filter((i) => i !== found.id) : [...selection, found.id]
        else if (!selection.includes(found.id)) ids = [found.id]
        setSelection(ids)
        drag.current = { kind: 'move', start: [x, y], ids: new Set(ids), original: elements }
      } else {
        setSelection([])
        drag.current = { kind: 'marquee', start: [x, y] }
      }
    } else if (tool === 'eraser') {
      drag.current = { kind: 'erase', list: elements }
      eraseAt(x, y)
    } else if (tool === 'text') {
      const found = topHit(elements, x, y, byId, 6)
      if (found?.type === 'text') startEditing(found)
      else setEditing({ el: { id: uid(), type: 'text', x, y, w: 40, h: 26, ...style, fill: 'none', text: '' }, isNew: true })
      e.preventDefault()
    } else if (tool === 'pen' || tool === 'highlight') {
      drag.current = { kind: 'draw' }
      setDraft({ id: uid(), type: tool, points: [[x, y]], ...style, fill: 'none', dashed: false, size: tool === 'highlight' ? style.size * 6 : style.size })
    } else if (tool === 'line' || tool === 'arrow') {
      const from = target(x, y)
      drag.current = { kind: 'link' }
      setDraft({ id: uid(), type: tool, x1: x, y1: y, x2: x, y2: y, from, to: null, ...style })
    } else {
      drag.current = { kind: 'shape', start: [snapped(x), snapped(y)] }
      setDraft({ id: uid(), type: tool, x: snapped(x), y: snapped(y), w: 0, h: 0, ...style })
    }
  }

  function onPointerMove(e) {
    const [x, y] = world(e)
    if (tool === 'eraser') setCursor([x, y])
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, screen(e))
    const d = drag.current
    if (!d) return
    if (d.kind === 'pinch') {
      if (pointers.current.size < 2) return
      const [a, b] = [...pointers.current.values()]
      const zoom = Math.min(4, Math.max(0.15, d.view.zoom * (Math.hypot(a[0] - b[0], a[1] - b[1]) / d.dist)))
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
      setView({ zoom, x: mid[0] - ((d.mid[0] - d.view.x) / d.view.zoom) * zoom, y: mid[1] - ((d.mid[1] - d.view.y) / d.view.zoom) * zoom })
    } else if (d.kind === 'pan') {
      const [sx, sy] = screen(e)
      setView({ ...d.view, x: d.view.x + sx - d.start[0], y: d.view.y + sy - d.start[1] })
    } else if (d.kind === 'move') {
      const dx = snapped(x - d.start[0]), dy = snapped(y - d.start[1])
      if (!d.saved) {
        if (Math.hypot(dx, dy) * view.zoom < 2) return
        checkpoint(); d.saved = true
      }
      setElements(d.original.map((el) => {
        if (!d.ids.has(el.id)) return el
        const moved = translate(el, dx, dy)
        // Dragging an arrow away from an unselected shape detaches that end.
        if (isLinear(el)) {
          const a = endCentre(el, 'from'), b = endCentre(el, 'to')
          if (el.from && !d.ids.has(el.from)) Object.assign(moved, { from: null, x1: a[0] + dx, y1: a[1] + dy })
          if (el.to && !d.ids.has(el.to)) Object.assign(moved, { to: null, x2: b[0] + dx, y2: b[1] + dy })
        }
        return moved
      }))
    } else if (d.kind === 'resize') {
      if (!d.saved) { checkpoint(); d.saved = true }
      let w = Math.max(16, snapped(x) - d.el.x), h = Math.max(16, snapped(y) - d.el.y)
      if (d.el.type === 'image' || d.el.type === 'icon') h = w * (d.el.h / d.el.w)
      setElements((list) => list.map((el) => (el.id === d.el.id ? { ...el, w, h } : el)))
    } else if (d.kind === 'marquee') {
      setMarquee(normRect(d.start[0], d.start[1], x, y))
    } else if (d.kind === 'erase') {
      eraseAt(x, y)
    } else if (d.kind === 'draw') {
      setDraft((el) => el && { ...el, points: [...el.points, [Math.round(x * 10) / 10, Math.round(y * 10) / 10]] })
    } else if (d.kind === 'link') {
      setDraft((el) => el && { ...el, x2: x, y2: y })
    } else if (d.kind === 'shape') {
      const r = normRect(d.start[0], d.start[1], snapped(x), snapped(y))
      setDraft((el) => el && { ...el, ...r })
    }
  }

  function endCentre(el, end) {
    const shape = el[end] && byId.get(el[end])
    if (!shape) return end === 'from' ? [el.x1, el.y1] : [el.x2, el.y2]
    const b = boundsOf(shape)
    return [b.x + b.w / 2, b.y + b.h / 2]
  }

  function onPointerUp(e) {
    pointers.current.delete(e.pointerId)
    const d = drag.current
    if (!d) return
    drag.current = null
    if (d.kind === 'marquee' && marquee) {
      const inside = (b) => b.x >= marquee.x && b.y >= marquee.y && b.x + b.w <= marquee.x + marquee.w && b.y + b.h <= marquee.y + marquee.h
      setSelection(elements.filter((el) => inside(boundsOf(el, byId))).map((el) => el.id))
      setMarquee(null)
    }
    if (!draft) return
    let el = draft
    setDraft(null)
    if (d.kind === 'link') {
      const [x, y] = world(e)
      const to = target(x, y)
      el = { ...el, x2: x, y2: y, to: to !== el.from ? to : null }
      if (!el.to && Math.hypot(el.x2 - el.x1, el.y2 - el.y1) < 8) return
    }
    if (d.kind === 'shape' && (el.w < 8 || el.h < 8)) {
      el = { ...el, w: el.type === 'note' ? 160 : 140, h: el.type === 'note' ? 120 : 90 } // a click drops a default size
    }
    checkpoint()
    setElements((list) => [...list, el])
    if (d.kind === 'shape' || d.kind === 'link') finishWith(el.id)
  }

  /** After adding something, go back to Select unless the tool is locked. */
  function finishWith(id) {
    if (locked) return
    setSelection([id])
    setTool('select')
  }

  function startEditing(el) {
    setSelection([])
    setEditing({ el, isNew: false })
  }

  function onDoubleClick(e) {
    if (tool !== 'select') return
    const [x, y] = world(e)
    const found = topHit(elements, x, y, byId, 6) ?? [...elements].reverse().find((el) => hit({ ...el, fill: 'ink' }, x, y, byId))
    if (found && !isStroke(found) && found.type !== 'image') startEditing(found)
  }

  function finishEditing(value) {
    if (!editing) return
    const { el, isNew } = editing
    setEditing(null)
    const text = value.replace(/\s+$/, '')
    if (text === (el.text || '')) return
    checkpoint()
    const lines = text.split('\n')
    const size = el.type === 'text' ? { w: Math.max(40, ...lines.map((l) => l.length * 10)), h: lines.length * 24 + 4 } : {}
    const next = { ...el, ...size, text }
    setElements((list) => {
      if (el.type === 'text' && !text) return list.filter((o) => o.id !== el.id)
      return isNew ? [...list, next] : list.map((o) => (o.id === el.id ? next : o))
    })
    if (isNew && !locked) setTool('select')
  }

  function onDrop(e) {
    const name = e.dataTransfer.getData('text/icon')
    if (!Object.hasOwn(ICONS, name)) return
    e.preventDefault()
    const [x, y] = world(e)
    const el = { id: uid(), type: 'icon', icon: name, x: snapped(x - 36), y: snapped(y - 36), w: 72, h: 72, color: style.color, fill: 'none', size: 2, text: ICONS[name].label }
    checkpoint()
    setElements((list) => [...list, el])
    setSelection([el.id])
    setTool('select')
  }

  const selected = elements.filter((el) => selection.includes(el.id))
  const cursorClass = space || tool === 'pan' ? 'cursor-grab' : tool === 'select' ? 'cursor-default' : tool === 'text' ? 'cursor-text' : tool === 'eraser' ? 'cursor-none' : 'cursor-crosshair'
  const editBox = editing && (() => {
    const el = editing.el
    const b = boundsOf(el, byId)
    const free = el.type === 'text'
    return {
      left: (free ? b.x : b.x + b.w / 2) * view.zoom + view.x,
      top: (free ? b.y : el.type === 'icon' ? b.y + b.h : b.y + b.h / 2 - 14) * view.zoom + view.y,
      transform: free ? undefined : 'translateX(-50%)',
    }
  })()

  return (
    <div className="absolute inset-0" style={{ background: 'var(--board)' }}>
      <svg ref={svgRef} data-testid="canvas" className={`h-full w-full touch-none select-none ${cursorClass}`}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}
        onPointerLeave={() => setCursor(null)} onDoubleClick={onDoubleClick} onDrop={onDrop} onDragOver={(e) => e.preventDefault()}>
        {grid && (
          <>
            <defs>
              <pattern id="grid" width={GRID} height={GRID} patternUnits="userSpaceOnUse" patternTransform={`translate(${view.x} ${view.y}) scale(${view.zoom})`}>
                <circle cx="1" cy="1" r="1" fill="var(--grid)" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </>
        )}
        <g transform={`translate(${view.x} ${view.y}) scale(${view.zoom})`} data-content="">
          {elements.map((el) => (editing?.el.id === el.id && el.type === 'text' ? null : <ElementView key={el.id} el={el} byId={byId} />))}
          {draft && <ElementView el={draft} byId={byId} />}
        </g>
        <g transform={`translate(${view.x} ${view.y}) scale(${view.zoom})`} fill="none" stroke="#6366f1" strokeWidth={1.5 / view.zoom} pointerEvents="none">
          {selected.map((el) => {
            const b = boundsOf(el, byId)
            return <rect key={el.id} data-testid="selection" x={b.x - 4} y={b.y - 4} width={b.w + 8} height={b.h + 8} strokeDasharray={`${4 / view.zoom}`} />
          })}
          {selected.length === 1 && !isLinear(selected[0]) && !isStroke(selected[0]) && (
            <rect x={selected[0].x + selected[0].w - 5 / view.zoom} y={selected[0].y + selected[0].h - 5 / view.zoom} width={10 / view.zoom} height={10 / view.zoom} fill="#6366f1" />
          )}
          {marquee && <rect {...{ x: marquee.x, y: marquee.y, width: marquee.w, height: marquee.h }} fill="#6366f120" />}
          {tool === 'eraser' && cursor && <circle cx={cursor[0]} cy={cursor[1]} r={ERASER / view.zoom} />}
        </g>
      </svg>
      {editing && (
        <textarea autoFocus aria-label="Element text" defaultValue={editing.el.text || ''} rows={Math.max(1, (editing.el.text || '').split('\n').length)}
          className="absolute min-w-40 resize rounded border border-indigo-500 bg-white p-1 text-sm text-slate-900 outline-none"
          style={editBox} onBlur={(e) => finishEditing(e.target.value)}
          onKeyDown={(e) => {
            e.stopPropagation()
            if (e.key === 'Escape' || (e.key === 'Enter' && !e.shiftKey)) { e.preventDefault(); finishEditing(e.target.value) }
          }} />
      )}
    </div>
  )
}
