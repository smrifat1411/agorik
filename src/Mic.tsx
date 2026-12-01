import { useOnline } from './hooks'
import Icon from './Icon'
import { useLang } from './lang'

// While it listens the mic becomes moving bars, and a second press stops it.
export default function Mic({ listening, onPress, large }: { listening: boolean; onPress: () => void; large?: boolean }) {
  const { home } = useLang().t
  const online = useOnline()

  return (
    <button
      type="button"
      aria-label={!online ? home.micOffline : listening ? home.micStop : home.mic}
      aria-pressed={listening}
      onClick={onPress}
      className={`flex shrink-0 cursor-pointer items-center justify-center rounded-full transition-transform active:scale-95 ${large ? 'size-14' : 'size-12'} ${online ? 'bg-marigold text-ink' : 'bg-surface text-ink-2'} ${listening ? 'animate-listen motion-reduce:animate-none motion-reduce:ring-4 motion-reduce:ring-marigold-soft' : ''}`}
    >
      {listening ? (
        <span aria-hidden="true" className="flex h-6 items-center gap-0.5">
          {[0, 150, 300, 450, 600].map((delay) => (
            <span key={delay} className="h-full w-1 animate-bar rounded-full bg-ink motion-reduce:animate-none" style={{ animationDelay: `${delay}ms` }} />
          ))}
        </span>
      ) : (
        <Icon name={online ? 'mic' : 'micOff'} size={large ? 28 : 24} />
      )}
    </button>
  )
}
