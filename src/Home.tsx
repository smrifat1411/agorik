import { useState, type FormEvent } from 'react'
import { routeOf } from './answers'
import { progress } from './case'
import { SampleTag } from './Help'
import { useOnline, useSpeech } from './hooks'
import Icon from './Icon'
import { useLang } from './lang'
import { isOver, limit } from './passport'
import { officeById } from './reports'
import { search } from './services'
import { area, useArea, usePassport, usePlace, useWaits } from './store'
import { suggest } from './suggestions'
import WaitingLine from './WaitingLine'
import { daysUsed } from './workdays'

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
  const app = usePassport()
  const { rung, closed } = progress(app)
  // Shown only when the citizen asked to keep count. The samples stay in the list.
  const mine = app.own && !closed
  const over = isOver(app.from, Date.now())
  const at = rung >= 3 ? 3 : rung >= 1 || over ? 2 : 1
  const placed = usePlace()
  const unasked = useArea() === null && !placed
  const office = officeById('passport')!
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
    <div className="flex min-h-full flex-col justify-between gap-3">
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

        <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
          {home.chips.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => {
                stop()
                setText(chip)
              }}
              className="min-h-11 shrink-0 cursor-pointer rounded-full border border-line bg-white px-4 text-14"
            >
              {chip}
            </button>
          ))}
        </div>
      </section>

      {open.length > 0 && (
        <div className="flex flex-col gap-2">
          {open.map((situation) => <WaitingLine key={situation} situation={situation} />)}
        </div>
      )}

      {mine && (
        <a href="#/cases/passport" className="flex flex-col rounded-card border border-line bg-white px-2 py-3">
          <span className="flex items-center gap-3 pl-2">
            <span className="text-ink-2"><Icon name="clock" size={20} /></span>
            <span className="sr-only">{t.tabs.cases}:</span>
            <strong className="flex-1 font-semibold">{home.passport}</strong>
            <span className="text-ink-2"><Icon name="next" size={20} /></span>
          </span>
          <Steps now={at} steps={home.mine.map((name) => [format(name, { day: daysUsed(app.from, Date.now()), limit })])} />
          <span className="mt-2 text-center text-14 text-ink-2">{home.mineNote}</span>
        </a>
      )}

      {/* What Agorik does, until there is something of the citizen's own to show. */}
      {!mine && open.length === 0 && (
        <section className="flex flex-col rounded-card bg-surface px-2 py-3">
          <h2 className="text-center text-14 font-semibold">{home.withYou}</h2>
          <Steps now={0} steps={home.steps} />
          <p className="mt-2 hidden text-center text-12 text-ink-2 [@media(min-height:800px)]:block">{home.noAccount}</p>
        </section>
      )}

      <a href="#/board/passport" className="hidden items-center gap-3 rounded-card border border-line bg-white py-3 pr-2 pl-4 [@media(min-height:800px)]:flex">
        <span className="text-ink-2"><Icon name="board" size={20} /></span>
        <span className="flex min-w-0 flex-1 flex-col">
          <strong className="text-14 font-semibold">{format(home.asked, { n: office.rows[0].n })}</strong>
          <span className="text-12 text-ink-2">{say(office.name)} · {home.told}</span>
        </span>
        <SampleTag />
        <span className="text-ink-2"><Icon name="next" size={20} /></span>
      </a>

      {unasked && (
        <div className="flex min-h-11 items-center rounded-field border border-line pl-3 text-14">
          <span className="text-ink-2"><Icon name="place" size={20} /></span>
          <span className="min-w-0 flex-1 truncate pl-2">{home.nearby}</span>
          <a href="#/place/home" className="flex min-h-11 items-center px-2 font-semibold underline underline-offset-3">{home.givePlace}</a>
          <button type="button" aria-label={home.notNow} onClick={() => area.set('later')} className="flex size-11 shrink-0 cursor-pointer items-center justify-center text-ink-2"><Icon name="close" size={20} /></button>
        </div>
      )}

      <nav aria-label={home.mostNeeded} className="flex flex-col">
        <div className="grid grid-cols-4 gap-x-1 gap-y-2">
          {tiles.map(([name, to]) => (
            <a
              key={name}
              href={to}
              onClick={to === '#/answer' ? () => onAsk(home.tiles[name]) : undefined}
              className="flex min-h-16 flex-col items-center gap-1 rounded-field pt-1 text-center"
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

// Four steps in one row; the current one is marked.
function Steps({ now, steps }: { now: number; steps: string[][] }) {
  return (
    <ol className="mt-2 flex">
      {steps.map(([name, what], index) => (
        <li key={name} aria-current={index === now ? 'step' : undefined} className="flex flex-1 flex-col items-center text-center text-12">
          <span aria-hidden="true" className="flex h-5 w-full items-center">
            <span className={`h-0.5 flex-1 ${index === 0 ? '' : index <= now ? 'bg-ink' : 'bg-line'}`} />
            <span className={`size-3 rounded-full ${index < now ? 'bg-ink' : index === now ? 'bg-marigold ring-4 ring-marigold-soft' : 'bg-faint'}`} />
            <span className={`h-0.5 flex-1 ${index === steps.length - 1 ? '' : index < now ? 'bg-ink' : 'bg-line'}`} />
          </span>
          <span className={index === now || what ? 'font-bold' : 'text-ink-2'}>{name}</span>
          {what && <span className="text-ink-2">{what}</span>}
        </li>
      ))}
    </ol>
  )
}
