// Original line icons on a 48x48 grid. Each entry: [id, label, SVG path data].
const c = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`
const box = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}Z`

export const ICON_GROUPS = [
  ['System design', [
    ['server', 'Server', box(10, 5, 28, 11) + box(10, 18.5, 28, 11) + box(10, 32, 28, 11) + 'M15 10.5h2M15 24h2M15 37.5h2M25 10.5h8M25 24h8M25 37.5h8'],
    ['database', 'Database', 'M9 11c0-3.5 6.7-6 15-6s15 2.500 15 6-6.700 6-15 6-15-2.500-15-6ZM9 11v26c0 3.500 6.700 6 15 6s15-2.500 15-6V11M9 20c0 3.500 6.700 6 15 6s15-2.500 15-6M9 29c0 3.500 6.700 6 15 6s15-2.500 15-6'],
    ['cache', 'Cache', box(7, 7, 34, 34) + 'M27 11 16 26h8l-3 11 11-15h-8Z'],
    ['loadbalancer', 'Load balancer', c(24, 10, 5) + c(9, 38, 5) + c(24, 38, 5) + c(39, 38, 5) + 'M24 15v18M21 14 11 33M27 14l10 19'],
    ['gateway', 'API gateway', box(18, 6, 12, 36) + 'M4 24h14M30 14h13M30 24h13M30 34h13M39 10l4 4-4 4M39 20l4 4-4 4M39 30l4 4-4 4'],
    ['queue', 'Message queue', box(4, 15, 40, 18) + 'M14 15v18M24 15v18M34 15v18'],
    ['pubsub', 'Pub / Sub', c(11, 24, 6) + c(39, 9, 4) + c(39, 24, 4) + c(39, 39, 4) + 'M17 24h18M16 20l19-9M16 28l19 9'],
    ['service', 'Microservice', 'M24 4 41 14v20L24 44 7 34V14ZM7 14l17 10 17-10M24 24v20'],
    ['container', 'Container', box(5, 14, 38, 22) + 'M11 19v12M18 19v12M25 19v12M32 19v12M37 19v12'],
    ['function', 'Serverless fn', box(6, 6, 36, 36) + 'M15 14h5l13 20h3M24 22l-9 12'],
    ['storage', 'Object storage', 'M7 11h34l-5 31H12Z' + c(24, 11, 0.5) + c(18, 24, 4) + box(26, 26, 8, 8)],
    ['cdn', 'CDN', c(24, 24, 18) + 'M6 24h36M24 6c-12 11-12 25 0 36M24 6c12 11 12 25 0 36'],
    ['dns', 'DNS', box(7, 10, 34, 28) + 'M13 18h22M13 25h14M13 31h18'],
    ['firewall', 'Firewall', box(5, 9, 38, 30) + 'M5 19h38M5 29h38M18 9v10M31 9v10M12 19v10M25 19v10M37 19v10M18 29v10M31 29v10'],
    ['cloud', 'Cloud', 'M13 37a9 9 0 0 1-1-18 12 12 0 0 1 23-3 10.500 10.500 0 0 1 1 21Z'],
    ['search', 'Search index', c(21, 21, 13) + 'M31 31 42 42M15 18h12M15 24h9'],
    ['monitor', 'Monitoring', box(5, 8, 38, 27) + 'M10 25h7l4-10 6 15 4-8h7M17 42h14M24 35v7'],
    ['auth', 'Auth service', 'M24 4 40 10v13c0 10-7 18-16 21C15 41 8 33 8 23V10Z' + c(24, 20, 4) + 'M24 24v9'],
    ['notification', 'Notification', 'M12 34V21a12 12 0 0 1 24 0v13l4 4H8ZM20 42h8M24 5v4'],
    ['scheduler', 'Scheduler', c(24, 24, 18) + 'M24 12v12l9 6'],
  ]],
  ['Clients & network', [
    ['user', 'User', c(24, 14, 8) + 'M8 43c0-10 7-16 16-16s16 6 16 16Z'],
    ['browser', 'Web client', box(5, 8, 38, 32) + 'M5 17h38M10 12.500h2M15 12.500h2M20 12.500h2'],
    ['mobile', 'Mobile client', box(13, 4, 22, 40) + 'M13 10h22M13 36h22M22 40h4'],
    ['desktop', 'Desktop', box(6, 7, 36, 26) + 'M18 42h12M24 33v9'],
    ['router', 'Router', box(6, 26, 36, 14) + 'M12 33h2M19 33h2M34 26V12M28 12a8.500 8.500 0 0 1 12 0M31 16a4 4 0 0 1 6 0'],
    ['switch', 'Network switch', box(5, 15, 38, 18) + 'M10 22h5M19 22h5M28 22h5M37 22h1M10 28h28'],
  ]],
  ['Flowchart & UML', [
    ['process', 'Process', box(5, 12, 38, 24)],
    ['decision', 'Decision', 'M24 5 43 24 24 43 5 24Z'],
    ['terminator', 'Start / End', 'M16 14h16a10 10 0 0 1 0 20H16a10 10 0 0 1 0-20Z'],
    ['io', 'Input / Output', 'M13 12h31l-9 24H4Z'],
    ['document', 'Document', 'M9 6h30v32c-10-6-20 8-30 0Z'],
    ['class', 'UML class', box(6, 6, 36, 36) + 'M6 17h36M6 29h36'],
    ['actor', 'UML actor', c(24, 10, 6) + 'M24 16v16M10 22h28M24 32 13 44M24 32l11 12'],
    ['component', 'UML component', box(12, 7, 31, 34) + box(5, 13, 14, 7) + box(5, 28, 14, 7)],
    ['package', 'UML package', 'M6 10h15v7H6ZM6 17h36v23H6Z'],
  ]],
  ['Electrical', [
    ['resistor', 'Resistor', 'M2 24h8l3-8 6 16 6-16 6 16 4-8h11'],
    ['capacitor', 'Capacitor', 'M2 24h18M20 10v28M28 10v28M28 24h18'],
    ['inductor', 'Inductor', 'M2 28h8a4.500 6 0 0 1 9 0a4.500 6 0 0 1 9 0a4.500 6 0 0 1 9 0h9'],
    ['battery', 'Battery', 'M2 24h16M18 8v32M25 16v16M31 8v32M38 16v16M38 24h8'],
    ['ground', 'Ground', 'M24 4v22M8 26h32M14 33h20M20 40h8'],
    ['diode', 'Diode', 'M2 24h44M16 12v24l16-12ZM32 12v24'],
    ['led', 'LED', 'M2 28h44M14 17v22l16-11ZM30 17v22M27 15l8-9M29 6h6v6M35 19l8-9'],
    ['spst', 'Switch', 'M2 30h12M34 30h12M15 29 33 15' + c(14, 30, 2) + c(34, 30, 2)],
    ['transistor', 'Transistor (NPN)', c(26, 24, 17) + 'M4 24h16M20 13v22M20 19 33 9V3M20 29l13 10v6M27 38l6 1-2-6'],
  ]],
  ['Logic gates', [
    ['and', 'AND', 'M12 8h12a16 16 0 0 1 0 32H12ZM2 16h10M2 32h10M40 24h6'],
    ['or', 'OR', 'M10 8c8 0 24 2 31 16-7 14-23 16-31 16 7-10 7-22 0-32ZM2 16h12M2 32h12M41 24h5'],
    ['not', 'NOT', 'M11 9v30l25-15Z' + c(39, 24, 3) + 'M2 24h9M42 24h4'],
    ['nand', 'NAND', 'M10 8h12a16 16 0 0 1 0 32H10Z' + c(41, 24, 3) + 'M2 16h8M2 32h8M44 24h2'],
    ['nor', 'NOR', 'M8 8c8 0 22 2 28 16-6 14-20 16-28 16 7-10 7-22 0-32Z' + c(39, 24, 3) + 'M2 16h10M2 32h10M42 24h4'],
    ['xor', 'XOR', 'M13 8c8 0 21 2 28 16-7 14-20 16-28 16 7-10 7-22 0-32ZM7 8c7 10 7 22 0 32M2 16h9M2 32h9M41 24h5'],
  ]],
  ['Mechanical & process', [
    ['gear', 'Gear', 'M21 4h6l1 6 5 2 5-4 4 4-4 5 2 5 6 1v6l-6 1-2 5 4 5-4 4-5-4-5 2-1 6h-6l-1-6-5-2-5 4-4-4 4-5-2-5-6-1v-6l6-1 2-5-4-5 4-4 5 4 5-2Z' + c(24, 26, 6)],
    ['motor', 'Motor', c(24, 24, 17) + 'M15 32V16l9 11 9-11v16M2 24h5M41 24h5'],
    ['pump', 'Pump', c(24, 22, 15) + 'M18 9 39 22 18 35M13 33 8 43h32l-5-10'],
    ['valve', 'Valve', 'M6 17v22l18-11 18 11V17L24 28ZM24 28V10M16 10h16'],
    ['tank', 'Tank', 'M10 13c0-10 28-10 28 0v23c0 10-28 10-28 0ZM10 13c0 7 28 7 28 0M10 28h28'],
    ['spring', 'Spring', 'M24 3v6l12 4-24 6 24 6-24 6 24 6-12 4v4'],
    ['sensor', 'Sensor', c(24, 24, 5) + 'M14 14a14 14 0 0 0 0 20M34 14a14 14 0 0 1 0 20M8 8a22.500 22.500 0 0 0 0 32M40 8a22.500 22.500 0 0 1 0 32'],
  ]],
]

export const ICONS = Object.fromEntries(
  ICON_GROUPS.flatMap(([, list]) => list.map(([id, label, d]) => [id, { label, d }])),
)
