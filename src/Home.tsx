import { useState, type FormEvent } from 'react'
import { routeOf } from './answers'
import { useOnline, useSpeech } from './hooks'
import Icon from './Icon'
import { useLang } from './lang'
import { firstTurn, useNightStatus } from './NightCase'
import { tracksIn } from './night'
import { search } from './services'
import { useNight, useWaits } from './store'
import { suggest } from './suggestions'
import WaitingLine from './WaitingLine'

const tiles = [
  ['medical', '#/services/health'],
  ['birthDeath', '#/services/identity'],
  ['education', '#/services/education'],
  ['utilities', '#/services/utilities'],
  ['allowances', '#/services/allowances'],
  ['violence', '#/emergency/violence'],
  ['bribe', '#/answer'],
  ['dengue', '#/answer'],
] as const

// Dengue, June to December, until the calendar and BMD warnings are in.
const urgent = 'dengue'

export default function Home({ onAsk }: { onAsk: (question: string) => void }) {
  const { t, format, say } = useLang()
  const online = useOnline()
  const open = Object.keys(useWaits())
  const night = useNight()
  const statuses = useNightStatus()(night)
  const tracks = night.story?.asked === 'all' ? tracksIn(night) : []
  const lead = Math.max(0, tracks.indexOf(firstTurn(night, tracks) ?? tracks[0]))
  const [text, setText] = useState('')
  const home = t.home
  const { listening, offlineNote, toggle, stop } = useSpeech(home.example, setText)
  const hits = suggest(text).map(({ id, to }) => ({ id: id as string, to: to as string, label: home.suggestions[id] }))
  const listed = text.trim().length < 2 ? [] : search(text).flatMap(({ rows }) => rows).slice(0, 3).map(({ id, to, name }) => ({ id, to: to ?? '#/answer', label: say(name) }))
  const found = home.chips.includes(text) ? [] : hits.length > 0 ? hits : listed

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!text.trim()) return
    onAsk(text.trim())
    location.hash = routeOf(text)
  }

  return (
    <div className="flex min-h-full flex-col">
      <section className="relative">
        <h1 className="font-heading text-28 font-bold">
          <label htmlFor="ask">{home.title}</label>
        </h1>
        <p className="mt-2 text-14 text-ink-2">{home.promise}</p>

        <div className="mt-4 flex gap-3">
          <form onSubmit={submit} className="relative min-w-0 flex-1">
            <div className="flex h-14 items-center gap-1 rounded-full border border-field bg-white pr-1.5 pl-4 focus-within:border-ink focus-within:ring-1 focus-within:ring-ink">
              <input
                id="ask"
                autoComplete="off"
                enterKeyHint="search"
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder={listening ? home.listening : format(home.placeholder, { example: home.example })}
                className="h-11 min-w-0 flex-1 outline-none placeholder:text-ink-2"
              />
              {text.trim() && (
                <button aria-label={home.search} className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-ink text-white">
                  <Icon name="send" size={20} />
                </button>
              )}
            </div>
            <div aria-live="polite">
              {found.length > 0 && (
                <ul aria-label={home.matches} className="absolute inset-x-0 top-15 z-10 rounded-card bg-white p-1 shadow-lg">
                  {found.map(({ id, to, label }) => (
                    <li key={id}>
                      <a href={to} onClick={() => onAsk(label)} className="flex min-h-11 items-center gap-3 rounded-field px-3">
                        <span className="text-ink-2"><Icon name="search" size={20} /></span>
                        {label}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </form>
          <button
            type="button"
            aria-label={!online ? home.micOffline : listening ? home.micStop : home.mic}
            aria-pressed={listening}
            onClick={toggle}
            className={`flex size-14 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors ${online ? 'bg-marigold text-ink' : 'bg-surface text-ink-2'} ${listening ? 'animate-listen motion-reduce:animate-none motion-reduce:ring-4 motion-reduce:ring-marigold-soft' : ''}`}
          >
            <Icon name={online ? 'mic' : 'micOff'} size={28} />
          </button>
        </div>

        <div role="status" className="absolute right-0 z-20 mt-2">
          {offlineNote && <p className="rounded-field bg-ink px-4 py-3 text-14 text-white shadow-lg">{home.micNote}</p>}
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {home.chips.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => {
                stop()
                setText(chip)
              }}
              className="min-h-11 cursor-pointer rounded-full border border-line bg-white px-4 text-14"
            >
              {chip}
            </button>
          ))}
        </div>
      </section>

      {open.length > 0 && (
        <div className="mt-4 flex flex-col gap-2">
          {open.map((situation) => <WaitingLine key={situation} situation={situation} />)}
        </div>
      )}

      {open.length === 0 && (
        <a href={`#/cases/${night.id}`} className="mt-4 flex min-h-12 items-center gap-3 rounded-card border border-line bg-white pr-2 pl-4 text-14">
          <span className="text-ink-2"><Icon name="clock" size={20} /></span>
          <span className="flex min-w-0 flex-1 flex-col py-2">
            <span className="sr-only">{t.tabs.cases}:</span>
            <strong className="font-semibold">{t.case.services.ill}</strong>
            <span className="text-ink-2">{statuses[statuses.length > 1 ? lead : 0].say}</span>
          </span>
          <span className="rounded-tag bg-sample-soft px-2 py-0.5 text-12 font-semibold text-sample">{t.sample}</span>
          <span className="text-ink-2"><Icon name="next" size={20} /></span>
        </a>
      )}

      <nav aria-label={home.mostNeeded} className="mt-auto flex flex-col gap-1 pt-4">
        <div className="grid grid-cols-4 gap-x-1 gap-y-4">
          {tiles.map(([name, to]) => (
            <a
              key={name}
              href={to}
              onClick={to === '#/answer' ? () => onAsk(home.tiles[name]) : undefined}
              className="flex min-h-18 flex-col items-center gap-2 rounded-field pt-2 text-center"
            >
              <span className="relative">
                <Icon name={name} size={28} />
                {name === urgent && <span className="absolute -top-0.5 -right-1.5 size-2.5 rounded-full bg-marigold ring-2 ring-white" />}
              </span>
              <span className="text-12">
                {home.tiles[name]}
                {name === urgent && <span className="sr-only">, {home.urgentNow}</span>}
              </span>
            </a>
          ))}
        </div>
        <a href="#/services" className="flex min-h-11 items-center self-center px-3 text-14 text-ink-2">
          {home.allServices}
          <Icon name="next" size={20} />
        </a>
      </nav>
    </div>
  )
}
