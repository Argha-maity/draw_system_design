import test from 'node:test'
import assert from 'node:assert/strict'
import { clone, detach, endpoints, erase, hit } from '../src/lib/geometry.js'
import { parseBoardFile } from '../src/lib/schema.js'
import { ICONS, ICON_GROUPS } from '../src/lib/icons.js'
import { TEMPLATES } from '../src/lib/templates.js'

const box = (id, x) => ({ id, type: 'rect', x, y: 0, w: 100, h: 100, size: 2, fill: 'none' })
const arrow = { id: 'a', type: 'arrow', from: 'l', to: 'r', x1: 0, y1: 0, x2: 0, y2: 0, size: 2 }
const map = (list) => new Map(list.map((e) => [e.id, e]))

test('arrows attach to the edges of shapes and follow them', () => {
  assert.deepEqual(endpoints(arrow, map([box('l', 0), box('r', 300), arrow])), [106, 50, 294, 50])
  assert.deepEqual(endpoints(arrow, map([box('l', 0), box('r', 500), arrow])), [106, 50, 494, 50])
})

test('deleting a shape leaves the arrow where it was', () => {
  const all = [box('l', 0), box('r', 300), arrow]
  const [, kept] = detach([all[0], arrow], all)
  assert.equal(kept.to, null)
  assert.equal(kept.x2, 294)
})

test('partial eraser splits a stroke; object eraser removes it', () => {
  const pen = { id: 'p', type: 'pen', size: 2, points: [[0, 0], [100, 0]] }
  const parts = erase([pen], 50, 0, 10, 'partial')
  assert.equal(parts.length, 2)
  assert.ok(parts[0].points.at(-1)[0] < 40 && parts[1].points[0][0] > 60)
  assert.equal(erase([pen], 50, 0, 10, 'object').length, 0)
  const same = [pen]
  assert.equal(erase(same, 50, 80, 10, 'object'), same)
})

test('hollow shapes are selected by their border only', () => {
  assert.equal(hit(box('b', 0), 50, 50, new Map()), false)
  assert.equal(hit(box('b', 0), 0, 50, new Map()), true)
})

test('copies keep arrows connected to the copied shapes', () => {
  const all = [box('l', 0), box('r', 300), arrow]
  const [l, r, a] = clone(all, 10, all)
  assert.notEqual(l.id, 'l')
  assert.equal(a.from, l.id)
  assert.equal(a.to, r.id)
})

test('import rejects bad files and drops unsafe elements', () => {
  assert.throws(() => parseBoardFile('nope'), /valid JSON/)
  assert.throws(() => parseBoardFile('{}'), /not a designBoard/)
  const result = parseBoardFile(JSON.stringify({ elements: [
    box('ok', 0),
    { type: 'image', x: 0, y: 0, w: 1, h: 1, src: 'https://example.com/x.png' },
    { type: 'icon', icon: '__proto__', x: 0, y: 0, w: 1, h: 1 },
    { type: 'script' },
    { ...box('c', 0), color: 'url(http://x)' },
  ] }))
  assert.equal(result.elements.length, 2)
  assert.equal(result.skipped, 3)
  assert.equal(result.elements[1].color, 'ink')
})

test('icons are unique and templates reference real ones', () => {
  const ids = ICON_GROUPS.flatMap(([, l]) => l.map((i) => i[0]))
  assert.equal(new Set(ids).size, ids.length)
  for (const list of Object.values(TEMPLATES)) {
    for (const el of list) if (el.type === 'icon') assert.ok(ICONS[el.icon], el.icon)
    assert.equal(parseBoardFile(JSON.stringify({ elements: list })).skipped, 0)
  }
})
