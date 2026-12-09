const COLORS = ['ink', '#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7']
const FILLS = ['none', '#fde68a', '#fecaca', '#bbf7d0', '#bfdbfe', '#e9d5ff']
const NAMES = { ink: 'default', none: 'none', '#ef4444': 'red', '#f59e0b': 'amber', '#22c55e': 'green', '#3b82f6': 'blue', '#a855f7': 'purple', '#fde68a': 'yellow', '#fecaca': 'pink', '#bbf7d0': 'mint', '#bfdbfe': 'sky', '#e9d5ff': 'lilac' }

function Swatches({ label, values, value, onPick }) {
  return (
    <div className="flex items-center gap-1">
      <span className="w-9 text-xs text-slate-500">{label}</span>
      {values.map((c) => (
        <button key={c} aria-label={`${label} ${NAMES[c]}`} title={NAMES[c]} onClick={() => onPick(c)}
          className={`h-5 w-5 cursor-pointer rounded-full border border-slate-400 ${value === c ? 'ring-2 ring-indigo-500 ring-offset-1' : ''}`}
          style={{ background: c === 'ink' ? 'var(--ink)' : c === 'none' ? 'linear-gradient(135deg, transparent 45%, #ef4444 45% 55%, transparent 55%)' : c }} />
      ))}
    </div>
  )
}

export default function StylePanel({ style, restyle, tool, eraserMode, setEraserMode, hasSelection, onDuplicate, onDelete, onFront, onBack }) {
  if (tool === 'pan' || (tool === 'select' && !hasSelection)) return null
  if (tool === 'eraser') {
    return (
      <div className="panel absolute top-16 left-3 z-10 flex gap-1 p-1.5">
        <button className={`btn ${eraserMode === 'object' ? 'btn-on' : ''}`} onClick={() => setEraserMode('object')}>Whole object</button>
        <button className={`btn ${eraserMode === 'partial' ? 'btn-on' : ''}`} onClick={() => setEraserMode('partial')}>Part of stroke</button>
      </div>
    )
  }
  return (
    <div className="panel absolute top-16 left-3 z-10 space-y-2 p-3">
      <Swatches label="Line" values={COLORS} value={style.color} onPick={(color) => restyle({ color })} />
      <Swatches label="Fill" values={FILLS} value={style.fill} onPick={(fill) => restyle({ fill })} />
      <div className="flex items-center gap-1">
        <span className="w-9 text-xs text-slate-500">Size</span>
        {[2, 4, 7].map((size, i) => (
          <button key={size} className={`btn ${style.size === size ? 'btn-on' : ''}`} onClick={() => restyle({ size })}>{['S', 'M', 'L'][i]}</button>
        ))}
        <button className={`btn ${style.dashed ? 'btn-on' : ''}`} onClick={() => restyle({ dashed: !style.dashed })}>Dashed</button>
      </div>
      {hasSelection && (
        <div className="grid grid-cols-2 gap-1 border-t border-slate-200 pt-2 dark:border-slate-700">
          <button className="btn" onClick={onDuplicate}>Duplicate</button>
          <button className="btn text-red-500" onClick={onDelete}>Delete</button>
          <button className="btn" onClick={onFront}>To front</button>
          <button className="btn" onClick={onBack}>To back</button>
        </div>
      )}
    </div>
  )
}
