// Pure functions over board elements. No DOM, so they are unit-testable.
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
export const isLinear = (el) => el.type === 'line' || el.type === 'arrow'
export const isStroke = (el) => el.type === 'pen' || el.type === 'highlight'

export function normRect(x1, y1, x2, y2) {
  return { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1) }
}

/** Point where the ray from a box centre toward (tx, ty) leaves the box. */
function edgePoint(box, tx, ty, pad = 6) {
  const cx = box.x + box.w / 2
  const cy = box.y + box.h / 2
  const dx = tx - cx
  const dy = ty - cy
  if (!dx && !dy) return [cx, cy]
  const s = Math.min((box.w / 2 + pad) / (Math.abs(dx) || 1e-9), (box.h / 2 + pad) / (Math.abs(dy) || 1e-9), 1)
  return [cx + dx * s, cy + dy * s]
}

/** Endpoints of a line or arrow, following any shapes it is attached to. */
export function endpoints(el, byId) {
  const a = el.from && byId.get(el.from)
  const b = el.to && byId.get(el.to)
  const ca = a ? [a.x + a.w / 2, a.y + a.h / 2] : [el.x1, el.y1]
  const cb = b ? [b.x + b.w / 2, b.y + b.h / 2] : [el.x2, el.y2]
  const p = a ? edgePoint(boundsOf(a), cb[0], cb[1]) : ca
  const q = b ? edgePoint(boundsOf(b), ca[0], ca[1]) : cb
  return [p[0], p[1], q[0], q[1]]
}

export function boundsOf(el, byId = new Map()) {
  if (isStroke(el)) {
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity
    for (const [x, y] of el.points) {
      x1 = Math.min(x1, x); y1 = Math.min(y1, y); x2 = Math.max(x2, x); y2 = Math.max(y2, y)
    }
    return normRect(x1, y1, x2, y2)
  }
  if (isLinear(el)) return normRect(...endpoints(el, byId))
  // Icon labels sit under the icon and are not part of the attach box.
  return { x: el.x, y: el.y, w: el.w, h: el.h }
}

export function unionBounds(elements, byId) {
  if (!elements.length) return null
  const boxes = elements.map((el) => {
    const b = boundsOf(el, byId)
    return el.type === 'icon' && el.text ? { ...b, h: b.h + 22 } : b
  })
  return normRect(
    Math.min(...boxes.map((b) => b.x)), Math.min(...boxes.map((b) => b.y)),
    Math.max(...boxes.map((b) => b.x + b.w)), Math.max(...boxes.map((b) => b.y + b.h)),
  )
}

export function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1
  const len = dx * dx + dy * dy
  const t = len ? Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len)) : 0
  return Math.hypot(px - x1 - t * dx, py - y1 - t * dy)
}

export function hit(el, x, y, byId, tol = 6) {
  const reach = tol + (el.size || 2) / 2
  if (isLinear(el)) return distToSegment(x, y, ...endpoints(el, byId)) <= reach
  if (isStroke(el)) {
    const p = el.points
    if (p.length === 1) return Math.hypot(x - p[0][0], y - p[0][1]) <= reach
    return p.some((pt, i) => i && distToSegment(x, y, p[i - 1][0], p[i - 1][1], pt[0], pt[1]) <= reach)
  }
  const b = boundsOf(el)
  const inside = (m) => x >= b.x - m && x <= b.x + b.w + m && y >= b.y - m && y <= b.y + b.h + m
  // Unfilled shapes are only hit on their border, so things inside them stay selectable.
  if (['rect', 'ellipse', 'diamond'].includes(el.type) && el.fill === 'none' && !el.text) {
    if (el.type === 'rect') return inside(reach) && !inside(-reach)
    const nx = Math.abs(x - b.x - b.w / 2) / (b.w / 2 || 1)
    const ny = Math.abs(y - b.y - b.h / 2) / (b.h / 2 || 1)
    const r = el.type === 'ellipse' ? Math.hypot(nx, ny) : nx + ny
    return Math.abs(r - 1) * (Math.min(b.w, b.h) / 2) <= reach
  }
  return inside(tol)
}

export function topHit(elements, x, y, byId, tol) {
  for (let i = elements.length - 1; i >= 0; i--) {
    if (hit(elements[i], x, y, byId, tol)) return elements[i]
  }
  return null
}

/** Adds in-between points so partial erasing works on fast, sparse strokes. */
function densify(points, step) {
  const out = [points[0]]
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1]
    const [bx, by] = points[i]
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / step))
    for (let k = 1; k <= n; k++) out.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n])
  }
  return out
}

/**
 * Eraser at (x, y). 'object' removes whatever it touches. 'partial' cuts pen strokes
 * where touched and leaves shapes alone.
 */
export function erase(elements, x, y, radius, mode) {
  const byId = new Map(elements.map((e) => [e.id, e]))
  let changed = false
  const out = []
  for (const el of elements) {
    if (!hit(el, x, y, byId, radius)) { out.push(el); continue }
    if (mode === 'object') { changed = true; continue }
    if (!isStroke(el)) { out.push(el); continue }
    changed = true
    let run = []
    const flush = () => {
      if (run.length > 1) out.push({ ...el, id: uid(), points: run })
      run = []
    }
    for (const p of densify(el.points, Math.max(2, radius / 2))) {
      if (Math.hypot(p[0] - x, p[1] - y) <= radius) flush()
      else run.push(p)
    }
    flush()
  }
  if (!changed) return elements
  return detach(out, elements)
}

/** Freezes arrow ends whose target no longer exists at their last drawn position. */
export function detach(next, previous) {
  const ids = new Set(next.map((e) => e.id))
  const byId = new Map(previous.map((e) => [e.id, e]))
  return next.map((el) => {
    if (!isLinear(el) || ((!el.from || ids.has(el.from)) && (!el.to || ids.has(el.to)))) return el
    const [x1, y1, x2, y2] = endpoints(el, byId)
    const out = { ...el }
    if (el.from && !ids.has(el.from)) Object.assign(out, { from: null, x1, y1 })
    if (el.to && !ids.has(el.to)) Object.assign(out, { to: null, x2, y2 })
    return out
  })
}

export function translate(el, dx, dy) {
  if (isStroke(el)) return { ...el, points: el.points.map(([x, y]) => [x + dx, y + dy]) }
  if (isLinear(el)) return { ...el, x1: el.x1 + dx, y1: el.y1 + dy, x2: el.x2 + dx, y2: el.y2 + dy }
  return { ...el, x: el.x + dx, y: el.y + dy }
}

/** Copies elements with new ids, keeping arrows attached to their copied targets. */
export function clone(list, offset, all) {
  const ids = new Map(list.map((e) => [e.id, uid()]))
  const byId = new Map(all.map((e) => [e.id, e]))
  return list.map((el) => {
    let copy = { ...el, id: ids.get(el.id) }
    if (isLinear(el)) {
      const [x1, y1, x2, y2] = endpoints(el, byId)
      copy = { ...copy, x1, y1, x2, y2, from: ids.get(el.from) || null, to: ids.get(el.to) || null }
    }
    return translate(copy, offset, offset)
  })
}
