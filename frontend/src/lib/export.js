import { unionBounds } from './geometry.js'

export function download(filename, blob) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

export const safeName = (name) => name.replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || 'board'

export function exportJson(name, elements) {
  const data = JSON.stringify({ app: 'designboard', format: 1, name, elements }, null, 2)
  download(`${safeName(name)}.json`, new Blob([data], { type: 'application/json' }))
}

/** Builds a standalone SVG from the live board, with theme colours baked in. */
function buildSvg(svg, elements) {
  const byId = new Map(elements.map((e) => [e.id, e]))
  const b = unionBounds(elements, byId)
  if (!b) throw new Error('The board is empty')
  const pad = 40
  const [x, y, w, h] = [b.x - pad, b.y - pad, b.w + pad * 2, b.h + pad * 2]
  const css = getComputedStyle(document.documentElement)
  const color = (name) => css.getPropertyValue(name).trim()
  const group = svg.querySelector('[data-content]').cloneNode(true)
  group.removeAttribute('transform') // export at 100%, wherever the user has panned or zoomed
  const content = new XMLSerializer().serializeToString(group)
    .replaceAll('var(--ink)', color('--ink'))
    .replaceAll('var(--board)', color('--board'))
  const text = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}" font-family="system-ui, sans-serif"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color('--board')}"/>${content}</svg>`
  return { text, w, h }
}

export function exportSvg(name, svg, elements) {
  download(`${safeName(name)}.svg`, new Blob([buildSvg(svg, elements).text], { type: 'image/svg+xml' }))
}

export async function exportPng(name, svg, elements) {
  const { text, w, h } = buildSvg(svg, elements)
  const img = new Image()
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(text)
  await img.decode()
  const scale = Math.min(2, 8000 / Math.max(w, h))
  const canvas = Object.assign(document.createElement('canvas'), { width: w * scale, height: h * scale })
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('The board is too large to export as PNG')
  download(`${safeName(name)}.png`, blob)
}

/** Shrinks an imported picture so boards stay small enough to save. */
export async function readImage(file) {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const scale = Math.min(1, 1200 / Math.max(img.width, img.height))
    const canvas = Object.assign(document.createElement('canvas'), {
      width: Math.round(img.width * scale), height: Math.round(img.height * scale),
    })
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
    let src = canvas.toDataURL('image/png')
    if (src.length > 1_500_000) src = canvas.toDataURL('image/jpeg', 0.8)
    return { src, w: canvas.width, h: canvas.height }
  } catch {
    throw new Error('Could not read that image')
  } finally {
    URL.revokeObjectURL(url)
  }
}
