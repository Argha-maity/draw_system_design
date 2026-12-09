export const MOD = /Mac|iPhone|iPad/.test(navigator.platform) ? 'Cmd' : 'Ctrl'

const BACKGROUNDS = {
  light: ['#ffffff', '#f8f9fa', '#f5faff', '#fffce8', '#fdf8f6'],
  dark: ['#121212', '#161718', '#13171c', '#181605', '#000000'],
}

export function Item({ label, keys, onClick, accent, disabled }) {
  return (
    <button className={`item ${accent ? 'font-semibold text-indigo-600 dark:text-indigo-400' : ''}`} onClick={onClick} disabled={disabled}>
      <span>{label}</span>
      {keys && <span className="text-xs text-slate-500">{keys}</span>}
    </button>
  )
}

const Divider = () => <hr className="my-1.5 border-slate-200 dark:border-slate-800" />

export default function Menu({ actions, name, setName, user, theme, grid, setGrid, snap, setSnap, empty }) {
  return (
    <div data-testid="menu" className="panel absolute top-16 left-3 z-30 max-h-[calc(100%-5rem)] w-72 overflow-y-auto p-2">
      <input className="field mb-1.5" aria-label="Board name" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
      <Item label="Open" keys={`${MOD}+O`} onClick={actions.open} />
      <Item label="Save to file (JSON)" onClick={actions.saveFile} />
      <Item label="Export PNG image" keys={`${MOD}+Shift+E`} onClick={actions.png} />
      <Item label="Export SVG image" onClick={actions.svg} />
      <Item label="Print / PDF" onClick={actions.print} />
      <Item label="Insert image" onClick={actions.image} />
      <Item label="Command palette" keys={`${MOD}+/`} onClick={actions.commands} accent />
      <Item label="Find on canvas" keys={`${MOD}+F`} onClick={actions.find} />
      <Item label="Help" keys="?" onClick={actions.help} />
      <Item label="Reset the canvas" onClick={actions.reset} disabled={empty} />
      <Divider />
      <Item label="My boards" onClick={actions.boards} />
      <Item label={user.guest ? 'Sign in' : 'Sign out'} onClick={actions.account} accent />
      <Divider />
      <details>
        <summary className="item list-none">Preferences</summary>
        <label className="item"><span>Show grid</span><input type="checkbox" checked={grid} onChange={(e) => setGrid(e.target.checked)} /></label>
        <label className="item"><span>Snap to grid</span><input type="checkbox" checked={snap} onChange={(e) => setSnap(e.target.checked)} /></label>
      </details>
      <div className="flex items-center justify-between px-3 py-1.5 text-sm">
        <span>Theme</span>
        <div className="flex rounded-xl border border-slate-200 p-0.5 dark:border-slate-800">
          {['light', 'dark', 'system'].map((mode) => (
            <button key={mode} aria-pressed={theme.mode === mode} onClick={() => theme.setMode(mode)}
              className={`cursor-pointer rounded-lg px-2 py-1 text-xs capitalize ${theme.mode === mode ? 'bg-indigo-600 text-white dark:bg-indigo-400 dark:text-slate-950' : ''}`}>
              {mode}
            </button>
          ))}
        </div>
      </div>
      <p className="px-3 pt-2 pb-1.5 text-sm">Canvas background</p>
      <div className="flex items-center gap-2 px-3 pb-1">
        {BACKGROUNDS[theme.dark ? 'dark' : 'light'].map((color) => (
          <button key={color} aria-label={`Background ${color}`} onClick={() => theme.setBackground(color)} style={{ background: color }}
            className={`h-7 w-7 cursor-pointer rounded-lg border ${theme.background === color ? 'border-indigo-400 ring-1 ring-indigo-400' : 'border-slate-300 dark:border-slate-700'}`} />
        ))}
        <input type="color" aria-label="Custom background" value={theme.background} onChange={(e) => theme.setBackground(e.target.value)}
          className="h-7 w-8 cursor-pointer border-l border-slate-200 bg-transparent pl-1 dark:border-slate-800" />
      </div>
    </div>
  )
}
