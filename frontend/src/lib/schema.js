// Validates anything that comes from outside (imported files) before it reaches the board.
import { ICONS } from './icons.js'
import { uid } from './geometry.js'

const TYPES = ['pen', 'highlight', 'rect', 'ellipse', 'diamond', 'line', 'arrow', 'text', 'note', 'icon', 'image']
const COLOR = /^(ink|none|#[0-9a-fA-F]{6})$/
const IMAGE = /^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+$/
const num = (v) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e7

function cleanElement(raw) {
  if (!raw || !TYPES.includes(raw.type)) return null
  const el = {
    id: typeof raw.id === 'string' && /^[\w-]{1,40}$/.test(raw.id) ? raw.id : uid(),
    type: raw.type,
    color: COLOR.test(raw.color) ? raw.color : 'ink',
    fill: COLOR.test(raw.fill) ? raw.fill : 'none',
    size: num(raw.size) ? Math.min(Math.max(raw.size, 1), 60) : 2,
    dashed: raw.dashed === true,
  }
  if (typeof raw.text === 'string') el.text = raw.text.slice(0, 2000)
  if (el.type === 'pen' || el.type === 'highlight') {
    const pts = Array.isArray(raw.points) ? raw.points.filter((p) => Array.isArray(p) && num(p[0]) && num(p[1])) : []
    return pts.length ? { ...el, points: pts.slice(0, 20000).map((p) => [p[0], p[1]]) } : null
  }
  if (el.type === 'line' || el.type === 'arrow') {
    if (![raw.x1, raw.y1, raw.x2, raw.y2].every(num)) return null
    const ref = (v) => (typeof v === 'string' ? v : null)
    return { ...el, x1: raw.x1, y1: raw.y1, x2: raw.x2, y2: raw.y2, from: ref(raw.from), to: ref(raw.to) }
  }
  if (![raw.x, raw.y, raw.w, raw.h].every(num) || raw.w < 0 || raw.h < 0) return null
  Object.assign(el, { x: raw.x, y: raw.y, w: raw.w, h: raw.h })
  if (el.type === 'icon') {
    if (!Object.hasOwn(ICONS, raw.icon)) return null
    el.icon = raw.icon
  }
  if (el.type === 'image') {
    if (typeof raw.src !== 'string' || !IMAGE.test(raw.src)) return null
    el.src = raw.src
  }
  return el
}

export function parseBoardFile(json) {
  let data
  try { data = JSON.parse(json) } catch { throw new Error('That file is not valid JSON') }
  if (!data || !Array.isArray(data.elements)) throw new Error('That file is not a designBoard export')
  const elements = data.elements.slice(0, 5000).map(cleanElement).filter(Boolean)
  const ids = new Set()
  for (const el of elements) {
    if (ids.has(el.id)) el.id = uid()
    ids.add(el.id)
  }
  for (const el of elements) {
    if (el.from && !ids.has(el.from)) el.from = null
    if (el.to && !ids.has(el.to)) el.to = null
  }
  return {
    name: typeof data.name === 'string' ? data.name.slice(0, 120) : 'Imported board',
    elements,
    skipped: data.elements.length - elements.length,
  }
}
