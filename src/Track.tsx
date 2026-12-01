import type { ReactNode } from 'react'
import { useOnline } from './hooks'
import Icon from './Icon'
import { useLang } from './lang'

export type TrackStep = { title: string; n?: number; state: 'done' | 'now' | 'ahead'; who?: string; when?: string; body?: ReactNode }

const dots = {
  done: 'bg-ok text-white',
  now: 'bg-ink text-white ring-4 ring-marigold-soft',
  ahead: 'border border-line text-ink-2',
}

export function Track({ steps, label }: { steps: TrackStep[]; label: string }) {
  const { t, format } = useLang()
  return (
    <ol aria-label={label} className="flex flex-col">
      {steps.map(({ title, n, state, who, when, body }, index) => (
        <li key={index} aria-current={state === 'now' ? 'step' : undefined} className="flex gap-4">
          <span aria-hidden="true" className="flex w-7 shrink-0 flex-col items-center">
            <span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-14 font-bold ${dots[state]}`}>
              {state === 'done' || !n ? <Icon name="check" size={16} /> : format('{n}', { n })}
            </span>
            {index < steps.length - 1 && <span className={`w-0.5 flex-1 ${state === 'done' ? 'bg-ok' : 'bg-line'}`} />}
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5 pb-4 text-14">
            <span className="flex items-baseline gap-2">
              <span className={`flex-1 pt-0.5 ${state === 'ahead' ? 'text-ink-2' : 'font-semibold'}`}>{title}</span>
              {state === 'done' && <span className="sr-only">{t.track.done}</span>}
              {when && <span className="shrink-0 text-12 text-ink-2">{when}</span>}
            </span>
            {who && <span className="text-12 text-ink-2">{who}</span>}
            {body}
          </div>
        </li>
      ))}
    </ol>
  )
}

// One part for each step: 1 is done, 0 is ahead, between them the share of the days used.
// Without a label the words beside it already say it.
export function Bar({ parts, now, label }: { parts: number[]; now: number; label?: string }) {
  return (
    <span role={label ? 'img' : undefined} aria-label={label} aria-hidden={!label} className="flex w-full gap-1">
      {parts.map((part, index) => (
        <span key={index} className="h-1.5 flex-1 overflow-hidden rounded-full bg-track">
          <span
            className={`block h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none ${index === now && part < 1 ? 'bg-ink' : 'bg-ok'}`}
            style={{ width: `${index === now && part < 1 ? Math.max(part, 0.08) * 100 : part * 100}%` }}
          />
        </span>
      ))}
    </span>
  )
}

export function DayBar({ used, limit, filed, last }: { used: number; limit: number; filed: number; last?: string }) {
  const { t, format } = useLang()
  const left = limit - used
  const today = new Date(filed).toDateString() === new Date().toDateString()
  return (
    <div className="flex flex-col gap-2 text-14">
      <p className="flex items-baseline justify-between gap-2">
        <strong className="font-semibold">{today ? t.track.today : format(t.track.day, { used, limit })}</strong>
        <span className={left < 0 ? 'font-semibold' : 'text-ink-2'}>{left < 0 ? t.track.over : format(t.track.left, { left })}</span>
      </p>
      <span aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-track">
        <span className={`block h-full rounded-full ${left < 0 ? 'bg-marigold' : 'bg-ink'}`} style={{ width: `${Math.min(100, Math.max(3, (used / limit) * 100))}%` }} />
      </span>
      {last && <p className="text-12 text-ink-2">{format(t.case.replyBy, { date: last })}</p>}
    </div>
  )
}

export function Source({ joined, lastNews }: { joined?: boolean; lastNews?: string }) {
  const { t, format } = useLang()
  const online = useOnline()
  if (!joined) {
    return <span className="w-fit rounded-tag bg-surface px-2 py-0.5 text-12 font-semibold text-ink-2">{t.track.own}</span>
  }
  if (!online) {
    return <span className="w-fit rounded-tag bg-surface px-2 py-0.5 text-12 font-semibold text-ink-2">{lastNews ? format(t.track.offline, { time: lastNews }) : t.track.joined}</span>
  }
  return (
    <span className="flex w-fit items-center gap-1.5 rounded-tag bg-ok-soft px-2 py-0.5 text-12 font-semibold text-ok">
      <span aria-hidden="true" className="size-2 animate-live rounded-full bg-ok motion-reduce:animate-none" />
      {t.track.live}
    </span>
  )
}
