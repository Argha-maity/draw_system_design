// Single-colour line icons for the app's own controls. They follow the text colour.
const PATHS = {
  menu: 'M4 6h16M4 12h16M4 18h16',
  lock: 'M6 11h12a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1ZM8 11V8a4 4 0 0 1 8 0v3M12 15v1',
  unlock: 'M6 11h12a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1ZM8 11V8a4 4 0 0 1 7.5-2M12 15v1',
  pan: 'M8 13V6a1.5 1.5 0 0 1 3 0v5V4.500a1.500 1.500 0 0 1 3 0V11V6a1.500 1.500 0 0 1 3 0v6V9a1.500 1.500 0 0 1 3 0v5c0 4-3 7-6.500 7-3 0-4.500-1.500-6-4L3 13.500a1.500 1.500 0 0 1 2.500-1.500L8 15',
  select: 'M6 3l13 9-6 1-3 6Z',
  rect: 'M6 5h12a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z',
  diamond: 'M12 3l9 9-9 9-9-9Z',
  ellipse: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0Z',
  arrow: 'M4 12h16M14 6l6 6-6 6',
  line: 'M4 12h16',
  pen: 'M4 20l1-4L16 5a2.100 2.100 0 0 1 3 3L8 19ZM14 7l3 3',
  text: 'M4 20L11 4h2l7 16M7 14h10',
  note: 'M5 4h14v11l-5 5H5ZM14 20v-5h5M8 9h8M8 12h5',
  eraser: 'M9 20L3.500 14.500a1.500 1.500 0 0 1 0-2L12.500 3.500a1.500 1.500 0 0 1 2 0l6 6a1.500 1.500 0 0 1 0 2L12 20ZM8 8l8 8M9 20h11',
  highlight: 'M9 11l-3 3v4h4l3-3M9 11l8-8 5 5-9 7ZM4 22h12',
  image: 'M4 5h16v14H4ZM4 16l5-5 5 5 3-3 3 3M15 9h.01',
  more: 'M12 5h.01M12 12h.01M12 19h.01',
}

export default function UiIcon({ name, className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={name === 'more' ? 3 : 1.6}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  )
}
