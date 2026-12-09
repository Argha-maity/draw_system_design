import { ICONS } from './icons.js'

const icon = (id, name, x, y, text) => ({ id, type: 'icon', icon: name, x, y, w: 72, h: 72, color: 'ink', fill: 'none', size: 2, text: text ?? ICONS[name].label })
const link = (id, from, to, dashed = false) => ({ id, type: 'arrow', from, to, x1: 0, y1: 0, x2: 0, y2: 0, color: 'ink', fill: 'none', size: 2, dashed })

export const TEMPLATES = {
  'Blank board': [],
  'Web app architecture': [
    icon('u', 'user', 0, 160, 'Users'),
    icon('cdn', 'cdn', 170, 20),
    icon('lb', 'loadbalancer', 170, 160),
    icon('s1', 'server', 360, 80, 'App server 1'),
    icon('s2', 'server', 360, 240, 'App server 2'),
    icon('cache', 'cache', 560, 20),
    icon('db', 'database', 560, 160, 'Primary DB'),
    icon('q', 'queue', 560, 300),
    icon('w', 'service', 740, 300, 'Worker'),
    link('a', 'u', 'cdn', true), link('b', 'u', 'lb'), link('c', 'lb', 's1'), link('d', 'lb', 's2'),
    link('e', 's1', 'cache'), link('f', 's1', 'db'), link('g', 's2', 'db'), link('h', 's2', 'q'), link('i', 'q', 'w'),
  ],
}
