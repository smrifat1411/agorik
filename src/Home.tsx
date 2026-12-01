import { useState, type FormEvent } from 'react'
import { routeOf } from './answers'
import { progress } from './case'
import { SampleTag } from './Help'
import { useSpeech } from './hooks'
import Icon from './Icon'
import { useLang } from './lang'
import Mic from './Mic'
import { isOver, limit } from './passport'
import { officeById } from './reports'
import { search } from './services'
import { usePassport, useWaits } from './store'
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
  const open = Object.keys(useWaits())
  const app = usePassport()
  const { rung, closed } = progress(app)
  // Shown only when the citizen asked to keep count. The samples stay in the list.
  const mine = app.own && !closed
  const over = isOver(app.from, Date.now())
  const used = daysUsed(app.from, Date.now())
  const at = rung >= 3 ? 3 : rung >= 1 || over ? 2 : 1
  const busy = mine || open.length > 0
  const office = officeById('passport')!
  const stories = ['passport', 'bank'].map((id) => officeById(id)!)
  const rowOf = (id: string) => office.rows.find((row) => row.id === id)!.n
  const [text, setText] = useState('')
  const home = t.home
  const { listening, offlineNote, heard, toggle } = useSpeech(home.example, setText)
  const asked = heard !== '' && text === heard
  const hits = suggest(text).map(({ id, to }) => ({ id: id as string, to: to as string, label: home.suggestions[id] }))
  const listed = text.trim().length < 2 ? [] : search(text).flatMap(({ rows }) => rows).slice(0, 3).map(({ id, to, name }) => ({ id, to: to ?? '#/answer', label: say(name) }))
  const found = listening || asked || home.chips.includes(text) ? [] : hits.length > 0 ? hits : listed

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
        <p className={`mt-2 text-14 text-ink-2 ${mine ? '[@media(min-height:800px)]:hidden' : ''}`}>{home.promise}</p>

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
              {text.trim() && !listening && (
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
          <Mic large listening={listening} onPress={toggle} />
        </div>

        <div role="status" className="absolute right-0 z-20 mt-2">
          {offlineNote && <p className="rounded-field bg-ink px-4 py-3 text-14 text-white shadow-lg">{home.micNote}</p>}
        </div>

        {listening || asked ? (
          <p role="status" className="mt-3 flex min-h-11 items-center text-14 text-ink-2">{listening ? home.listenHint : home.heardHint}</p>
        ) : (
          <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
            {home.chips.map((chip) => (
              <button key={chip} type="button" onClick={() => setText(chip)} className="min-h-11 shrink-0 cursor-pointer rounded-full border border-line bg-white px-4 text-14">
                {chip}
              </button>
            ))}
          </div>
        )}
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
          <Steps now={at} steps={home.mine.map((name) => [name.includes('{day}') && used === 0 ? home.first : format(name, { day: used, limit })])} />
          <span className="mt-2 text-center text-14 text-ink-2">{home.mineNote}</span>
        </a>
      )}

      <nav aria-label={home.mostNeeded} className="flex flex-col">
        <div className="flex min-h-11 items-center justify-between">
          <h2 className="text-14 font-semibold">{home.mostNeeded}</h2>
          <a href="#/services" className="flex min-h-11 items-center text-14 text-ink-2">
            {t.services}
            <Icon name="next" size={20} />
          </a>
        </div>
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
      </nav>

      {/* Good first. A running case or emergency comes before it on a short screen. */}
      <section className={busy ? 'hidden [@media(min-height:800px)]:block' : ''}>
        <h2 className="flex min-h-11 items-center text-14 font-semibold">{home.offices}</h2>
        <div className="rounded-card border border-line">
          <a href="#/board/passport" className="flex items-center gap-3 py-3 pr-2 pl-4">
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="flex items-center justify-between gap-2 text-12 text-ink-2">
                {say(office.name)} · {format(home.base, { n: rowOf('ontime') + rowOf('late') })}
                <SampleTag />
              </span>
              <strong className="mt-1 text-14 font-semibold">{say(office.good!)}</strong>
              <span aria-hidden="true" className="mt-2 flex h-1.5 gap-0.5">
                <span className="rounded-full bg-ok" style={{ width: `${100 - office.rate!.n}%` }} />
                <span className="flex-1 rounded-full bg-track" />
              </span>
              <span className="mt-2 text-12 text-ink-2">{format(home.trouble, { late: rowOf('late'), asked: rowOf('money') })}</span>
            </span>
            <span className="text-ink-2"><Icon name="next" size={20} /></span>
          </a>
          {!busy && (
            <>
              {/* Both ended well: the complaint worked. The second one needs a taller screen. */}
              {stories.map(({ id, name, stories: [{ text, when }] }, index) => (
                <a key={id} href={`#/board/${id}`} className={`mx-4 hidden flex-col border-t border-line py-3 ${index === 0 ? '[@media(min-height:800px)]:flex' : '[@media(min-height:880px)]:flex'}`}>
                  <span className="text-14">“{say(text)}”</span>
                  <span className="mt-1 text-12 text-ink-2">{say(name)} · {say(when)}</span>
                </a>
              ))}
            </>
          )}
        </div>
      </section>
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
