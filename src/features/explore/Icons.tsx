import type { CSSProperties } from 'react'

export type IconName =
  | 'compass'
  | 'pin'
  | 'food'
  | 'coffee'
  | 'route'
  | 'book'
  | 'heart'
  | 'globe'
  | 'chevron'
  | 'arrow'
  | 'search'
  | 'bell'
  | 'sun'
  | 'star'
  | 'translate'
  | 'help'
  | 'close'
  | 'back'
  | 'check'
  | 'clock'
  | 'train'
  | 'car'
  | 'walk'
  | 'plus'
  | 'minus'
  | 'edit'
  | 'trash'
  | 'camera'
  | 'mail'
  | 'lock'
  | 'user'
  | 'eye'
  | 'eye-off'
  | 'swap'
  | 'shuffle'
  | 'copy'
  | 'volume'
  | 'menu'
  | 'external'
  | 'flag'
  | 'leaf'
  | 'filter'
  | 'grid'
  | 'map'
  | 'logout'

const paths: Record<IconName, React.ReactNode> = {
  compass: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m16 8-2.5 5.5L8 16l2.5-5.5L16 8Z" />
    </>
  ),
  pin: (
    <>
      <path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  food: (
    <>
      <path d="M4 3v5a3 3 0 0 0 6 0V3M7 3v18M20 21V3c-4 1-5 7-5 10h5" />
    </>
  ),
  coffee: (
    <>
      <path d="M4 8h13v7a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8ZM17 9h2a3 3 0 0 1 0 6h-2M7 2v2m5-2v2M2 22h18" />
    </>
  ),
  route: (
    <>
      <circle cx="6" cy="5" r="2" />
      <circle cx="18" cy="19" r="2" />
      <path d="M8 5h7a4 4 0 0 1 0 8H9a3 3 0 0 0 0 6h7" />
    </>
  ),
  book: (
    <>
      <path d="M4 4a2 2 0 0 1 2-2h14v20H6a2 2 0 0 1-2-2V4Zm0 14h16M9 6h6m-6 4h6" />
    </>
  ),
  heart: (
    <path d="m20.7 5.8 0 0a5.5 5.5 0 0 0-7.8 0L12 6.9l-.9-1.1a5.5 5.5 0 0 0-7.8 7.8L12 22l8.7-8.4a5.5 5.5 0 0 0 0-7.8Z" />
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <ellipse cx="12" cy="12" rx="4" ry="9" />
      <path d="M3 12h18M5 7h14M5 17h14" />
    </>
  ),
  chevron: <path d="m9 5 7 7-7 7" />,
  arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="7" />
      <path d="m16 16 5 5" />
    </>
  ),
  bell: (
    <>
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 1v2m0 18v2M1 12h2m18 0h2M4.2 4.2l1.4 1.4m12.8 12.8 1.4 1.4m0-15.6-1.4 1.4M5.6 18.4l-1.4 1.4" />
    </>
  ),
  star: <path d="m12 2 3.1 6.3L22 9.4l-5 4.8 1.2 6.8-6.2-3.2L5.8 21 7 14.2l-5-4.8 6.9-1.1L12 2Z" />,
  translate: (
    <>
      <path d="M3 5h12M9 2v3m4 0c-1 6-4 9-9 12m1-9c1 3 4 6 7 8m1 6 5-13 5 13m-8-4h6" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9a2.5 2.5 0 1 1 4.4 1.6c-.9.7-1.9 1-1.9 2.9M12 17h.01" />
    </>
  ),
  close: <path d="m6 6 12 12M6 18 18 6" />,
  back: <path d="M20 12H4m6-6-6 6 6 6" />,
  check: <path d="m5 12 4 4L19 6" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  car: (
    <>
      <path d="m4 11 2.1-5.1A2 2 0 0 1 8 4.7h8a2 2 0 0 1 1.9 1.2L20 11m-16 0h16a1 1 0 0 1 1 1v5H3v-5a1 1 0 0 1 1-1Zm1 6v2m14-2v2M6 14h2m8 0h2" />
    </>
  ),
  train: (
    <>
      <rect x="5" y="2" width="14" height="17" rx="4" />
      <path d="M5 10h14M12 2v8M8 22l2-3m6 3-2-3M8 15h1m6 0h1" />
    </>
  ),
  walk: (
    <>
      <circle cx="14" cy="4" r="2" />
      <path d="m7 21 4-8m5 8-2-7-3-3 2-4m-6 5 2-4 4-1 3 5h4" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  edit: (
    <>
      <path d="m16 3 5 5M3 21l5-1L21 7a2 2 0 0 0-4-4L4 16l-1 5Z" />
    </>
  ),
  trash: (
    <>
      <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" />
    </>
  ),
  camera: (
    <>
      <path d="m4 6 3 0 2-3h6l2 3h3a2 2 0 0 1 2 2v11H2V8a2 2 0 0 1 2-2Z" />
      <circle cx="12" cy="12" r="4" />
    </>
  ),
  mail: (
    <>
      <rect x="2" y="4" width="20" height="16" rx="3" />
      <path d="m3 6 9 7 9-7" />
    </>
  ),
  lock: (
    <>
      <rect x="4" y="10" width="16" height="12" rx="3" />
      <path d="M8 10V6a4 4 0 0 1 8 0v4m-4 5v3" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="7" r="4" />
      <path d="M4 22v-3a8 8 0 0 1 16 0v3" />
    </>
  ),
  eye: (
    <>
      <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  'eye-off': (
    <>
      <path d="m3 3 18 18M10 5h2c6 0 10 7 10 7a19 19 0 0 1-3 3M6 6a20 20 0 0 0-4 6s4 7 10 7a12 12 0 0 0 5-1M10 10a3 3 0 0 0 4 4" />
    </>
  ),
  shuffle: (
    <path d="M3 6h2c4.5 0 8.5 12 13 12h3m-3-3 3 3-3 3M3 18h2c2 0 3.7-2.4 5.4-5m3.2-4.5C15 6.9 16.5 6 18 6h3m-3-3 3 3-3 3" />
  ),
  swap: (
    <>
      <path d="M4 7h16m-4-4 4 4-4 4M20 17H4m4-4-4 4 4 4" />
    </>
  ),
  copy: (
    <>
      <rect x="8" y="8" width="13" height="13" rx="2" />
      <path d="M16 8V3H3v13h5" />
    </>
  ),
  volume: (
    <>
      <path d="m11 3-6 5H2v8h3l6 5V3Zm4 5a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14" />
    </>
  ),
  menu: <path d="M3 6h18M3 12h18M3 18h18" />,
  external: (
    <>
      <path d="M14 3h7v7m0-7L10 14M10 3H3v18h18v-7" />
    </>
  ),
  flag: (
    <>
      <path d="M4 22V3c5-4 10 4 16 0v11c-6 4-11-4-16 0" />
    </>
  ),
  leaf: (
    <>
      <path d="M20 3C10 2 3 7 3 14a7 7 0 0 0 7 7c7 0 11-8 10-18ZM3 21 15 9" />
    </>
  ),
  filter: (
    <>
      <path d="M4 7h16M4 17h16" />
      <circle cx="9" cy="7" r="2" fill="currentColor" />
      <circle cx="15" cy="17" r="2" fill="currentColor" />
    </>
  ),
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </>
  ),
  map: (
    <>
      <path d="m2 6 7-3 6 3 7-3v15l-7 3-6-3-7 3V6Zm7-3v15m6-12v15" />
    </>
  ),
  logout: (
    <>
      <path d="M10 3H3v18h7m5-14 5 5-5 5M8 12h12" />
    </>
  ),
}

export function Icon({
  name,
  size = 20,
  className = '',
  style,
}: {
  name: IconName
  size?: number
  className?: string
  style?: CSSProperties
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      style={style}
    >
      {paths[name]}
    </svg>
  )
}

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className={`logo ${light ? 'logo-light' : ''}`}>
      <span className="logo-symbol">
        <svg width="28" height="30" viewBox="0 0 28 30" fill="none" aria-hidden="true">
          <path d="M5 5.5 23 2l-6.5 24-5.2-9.1L5 5.5Z" fill="currentColor" />
          <path d="m5 5.5 6.3 11.4L23 2 5 5.5Z" fill="white" fillOpacity=".26" />
          <path
            d="M11.3 16.9 3 21l4-9"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      TripLog<span className="logo-dot">.</span>
    </span>
  )
}
