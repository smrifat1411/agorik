import { icons } from './icons'

export default function Icon({ name, size = 24 }: { name: keyof typeof icons; size?: 16 | 20 | 24 | 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true" className="shrink-0">
      <path d={icons[name]} />
    </svg>
  )
}
