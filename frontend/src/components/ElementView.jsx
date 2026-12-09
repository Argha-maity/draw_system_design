import { ICONS } from '../lib/icons.js'
import { endpoints, isStroke, isLinear } from '../lib/geometry.js'

const paint = (c) => (c === 'ink' ? 'var(--ink)' : c)

function strokePath(points) {
  const [first, ...rest] = points
  if (!rest.length) return `M${first[0]} ${first[1]}l0.1 0`
  let d = `M${first[0]} ${first[1]}`
  for (let i = 0; i < rest.length - 1; i++) {
    const [x, y] = rest[i]
    d += `Q${x} ${y} ${(x + rest[i + 1][0]) / 2} ${(y + rest[i + 1][1]) / 2}`
  }
  const last = rest[rest.length - 1]
  return `${d}L${last[0]} ${last[1]}`
}

function Label({ text, x, y, size = 14, color, anchor = 'middle' }) {
  const lines = text.split('\n')
  return (
    <text x={x} y={y - ((lines.length - 1) * size * 1.25) / 2} fontSize={size} fill={color}
      textAnchor={anchor} dominantBaseline="central" style={{ whiteSpace: 'pre' }}>
      {lines.map((line, i) => <tspan key={i} x={x} dy={i ? size * 1.25 : 0}>{line || ' '}</tspan>)}
    </text>
  )
}

export default function ElementView({ el, byId }) {
  const stroke = paint(el.color)
  const common = {
    stroke, strokeWidth: el.size, fill: paint(el.fill), strokeLinecap: 'round', strokeLinejoin: 'round',
    strokeDasharray: el.dashed ? `${el.size * 3} ${el.size * 3}` : undefined,
  }
  // Text on a coloured fill stays dark so it reads in both themes.
  const labelColor = el.fill && el.fill !== 'none' && el.fill !== 'ink' ? '#0f172a' : stroke

  if (isStroke(el)) {
    return <path d={strokePath(el.points)} {...common} fill="none" opacity={el.type === 'highlight' ? 0.35 : 1} />
  }
  if (isLinear(el)) {
    const [x1, y1, x2, y2] = endpoints(el, byId)
    const a = Math.atan2(y2 - y1, x2 - x1)
    const len = 8 + el.size * 2
    const head = (t) => `${x2 - len * Math.cos(a + t)} ${y2 - len * Math.sin(a + t)}`
    return (
      <g>
        <line x1={x1} y1={y1} x2={x2} y2={y2} {...common} />
        {el.type === 'arrow' && <path d={`M${head(0.45)}L${x2} ${y2}L${head(-0.45)}`} {...common} fill="none" strokeDasharray={undefined} />}
        {el.text && <g><Label text={el.text} x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 12} size={13} color={stroke} /></g>}
      </g>
    )
  }

  const { x, y, w, h } = el
  const cx = x + w / 2, cy = y + h / 2
  const label = el.text && <Label text={el.text} x={cx} y={cy} color={labelColor} />

  switch (el.type) {
    case 'rect': return <g><rect x={x} y={y} width={w} height={h} rx={6} {...common} />{label}</g>
    case 'ellipse': return <g><ellipse cx={cx} cy={cy} rx={w / 2} ry={h / 2} {...common} />{label}</g>
    case 'diamond': return <g><path d={`M${cx} ${y}L${x + w} ${cy}L${cx} ${y + h}L${x} ${cy}Z`} {...common} />{label}</g>
    case 'note': return (
      <g>
        <rect x={x} y={y} width={w} height={h} rx={3} fill={el.fill === 'none' ? '#fde68a' : paint(el.fill)} />
        {el.text && <Label text={el.text} x={cx} y={cy} color={el.fill === 'ink' ? 'var(--board)' : '#0f172a'} />}
      </g>
    )
    case 'text': return (
      <g>{(el.text || '').split('\n').map((line, i) => (
        <text key={i} x={x} y={y + 18 + i * 24} fontSize={18} fill={stroke} style={{ whiteSpace: 'pre' }}>{line}</text>
      ))}</g>
    )
    case 'image': return <image href={el.src} x={x} y={y} width={w} height={h} />
    case 'icon': return (
      <g>
        <svg x={x} y={y} width={w} height={h} viewBox="0 0 48 48" preserveAspectRatio="none" overflow="visible">
          <path d={ICONS[el.icon].d} {...common} strokeDasharray={undefined} vectorEffect="non-scaling-stroke" />
        </svg>
        {el.text && <Label text={el.text} x={cx} y={y + h + 13} size={13} color={stroke} />}
      </g>
    )
    default: return null
  }
}
