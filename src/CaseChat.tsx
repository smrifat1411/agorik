import { useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { partsOf, progress, rungState, start, step, type Act, type Case } from './case'
import { useDue } from './Cases'
import { draft } from './draft'
import { SampleTag } from './Help'
import { useCopy, useOnline, useSpeech } from './hooks'
import Icon from './Icon'
import type { icons } from './icons'
import { grs, grsForm, ladder, legalAid, officeOf, type Rung } from './ladder'
import { useLang } from './lang'
import { Sheet } from './Modal'
import { phoneById, postOf } from './numbers'
import { changeCase, stopAsking } from './store'
import { Bar, DayBar, Source, Track, type TrackStep } from './Track'
import { button, card, chip, filled, outlined, plain, small } from './ui'
import { dayCount, daysUsed, lastDay } from './workdays'

export const Mine = ({ children }: { children: ReactNode }) => (
  <p className="max-w-[84%] self-end rounded-card rounded-br-tag bg-ink px-4 py-3 whitespace-pre-wrap text-white">{children}</p>
)
export const Theirs = ({ children }: { children: ReactNode }) => <p className="max-w-[84%] self-start rounded-card rounded-bl-tag bg-surface px-4 py-3">{children}</p>

export function Line({ icon, who, when, children }: { icon: keyof typeof icons; who: string; when: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3 rounded-card bg-surface px-4 py-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white text-ink-2"><Icon name={icon} size={20} /></span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-baseline justify-between gap-2 text-12 text-ink-2">{who}<span>{when}</span></span>
        <strong className="font-semibold">{children}</strong>
      </span>
    </div>
  )
}

export default function CaseChat({ found }: { found: Case }) {
  const { t, format, say, digits, day, clock } = useLang()
  const dueOn = useDue()
  const online = useOnline()
  const [text, setText] = useState('')
  const [number, setNumber] = useState('')
  const [editing, setEditing] = useState(false)
  const [looked, setLooked] = useState(false)
  const [whole, setWhole] = useState(false)
  const { copy, last: copied } = useCopy()
  const box = useRef<HTMLElement>(null)
  const live = useRef<HTMLElement>(null)

  const words = t.case
  const now = progress(found)
  const { rungs, source, url } = ladder(found)
  const rung: Rung | undefined = rungs[now.rung]
  const office = say(officeOf(found))
  const speech = useSpeech(words.example, setText)
  const due = rung?.days && now.sent ? lastDay(now.sent, rung.days).at : undefined

  useLayoutEffect(() => {
    if (box.current) box.current.scrollTop = live.current ? live.current.offsetTop - box.current.offsetTop - 12 : box.current.scrollHeight
  }, [found.acts.length, found.log.length])

  function add(what: Act['what'], said?: string) {
    changeCase(found.id, (old) => ({ ...old, acts: [...old.acts, { what, at: Date.now(), text: said }] }))
    if (what === 'solved' || what === 'closed') stopAsking(found)
  }

  function send(event: FormEvent) {
    event.preventDefault()
    if (!text.trim()) return
    add('note', text.trim())
    setText('')
  }

  function saveNumber(event: FormEvent) {
    event.preventDefault()
    if (!number.trim()) return
    add('number', number.trim())
    setNumber('')
    setEditing(false)
  }


  const limit = ({ days }: Rung) =>
    !days ? (found.service === 'fire' ? `${words.inCharge} · ${words.noTime}` : words.inCharge)
    : days === 30 ? `${format(words.workdays, { n: days })}, ${format(words.ifProbed, { n: 40 })}`
    : days === 20 ? `${format(words.workdays, { n: days })} · ${words.grsPicks}`
    : format(words.workdays, { n: days })

  const copyLabel = (key: number, idle = words.copy) => <span aria-live="polite">{copied?.key !== key ? idle : copied.ok ? words.copied : words.copyFailed}</span>

  const opening = (
    <>
      <Line icon="clock" who={words.agorik} when={clock(found.openedAt)}>{words.openedNow}</Line>
      <div className="flex items-center gap-3 rounded-card bg-surface px-4 py-3 text-14">
        <span className="text-ink-2"><Icon name="board" /></span>
        <span className="flex flex-col gap-0.5">{format(words.onBoard, { office })}<span className="text-12 text-ink-2">{words.unverified}</span></span>
      </div>
      <Theirs>{words.stays}</Theirs>
      <p className="text-center text-12 text-ink-2">{words.sample}</p>
    </>
  )

  const sentAt = found.acts.filter(({ what }) => what === 'sent').map(({ at }) => at)
  const draftOf = (each: Rung, index: number) => (
    <details>
      <summary className="flex min-h-11 w-fit cursor-pointer items-center font-semibold underline underline-offset-3">{words.draft}</summary>
      <textarea
        lang="bn"
        name={`draft${index}`}
        aria-label={`${words.draft}: ${say(each.name)}`}
        rows={8}
        value={draft(found, index)}
        onChange={(event) => changeCase(found.id, (old) => ({ ...old, drafts: { ...old.drafts, [index]: event.target.value } }))}
        className="field-sizing-content w-full resize-none rounded-field border border-field p-3 text-14"
      />
      <button type="button" onClick={() => copy(draft(found, index), index)} className={`${chip} mt-1 font-semibold`}>{copyLabel(index)}</button>
    </details>
  )
  const used = now.sent && rung?.days ? daysUsed(now.sent, Date.now()) : 0
  const steps: TrackStep[] = [
    { title: words.openedNow, state: 'done', who: words.agorik, when: day(found.openedAt) },
    ...rungs.map((each, index): TrackStep => ({
      title: say(each.name),
      n: index + 1,
      state: rungState(now, index),
      who:
        index < now.rung ? `${words.you} · ${words.notSolved}`
        : rungState(now, index) === 'done' ? `${words.you} · ${words.solved}`
        : index > now.rung || now.closed ? limit(each)
        : now.sent === undefined ? `${words.yourTurn} · ${limit(each)}`
        : now.seen ? `${words.you} · ${words.statuses[now.seen.text as keyof typeof words.statuses]}`
        : `${words.you} · ${index === 0 ? words.haveTold : words.haveFiled}`,
      when: index <= now.rung && sentAt[index] ? day(sentAt[index]) : undefined,
      body: (
        <>
          {index === now.rung && now.sent && each.days && !now.closed && <div className="py-2"><DayBar used={used} limit={each.days} filed={now.sent} last={dueOn(now.sent, each.days)} /></div>}
          {draftOf(each, index)}
        </>
      ),
    })),
    { title: words.solved, state: now.closed === 'solved' ? 'done' : 'ahead', who: now.closed === 'solved' ? words.you : undefined, when: now.closed === 'solved' ? day(now.closedAt!) : undefined },
  ]
  const parts = partsOf(rungs, now)

  const rows: { at: number; key: string; node: ReactNode }[] = found.log.map(({ what, at, phone }, index) => {
    const called = phone ? phoneById(phone) : undefined
    return {
      at,
      key: `log${index}`,
      node:
        what === 'call'
          ? <Line icon="call" who={words.agorik} when={clock(at)}>{format(t.waiting.logCall, { name: called ? say(postOf(called)) : '' })}</Line>
          : <Line icon="clock" who={words.you} when={clock(at)}>{(what === 'came' ? words.cameAnswer : words.notAnswer)[found.service]}</Line>,
    }
  })
  rows.push({ at: found.openedAt, key: 'opening', node: opening })

  let then = start
  found.acts.forEach((act, index) => {
    const before = then
    then = step(then, act)
    const at = before.rung
    const { days } = rungs[at] ?? {}
    const node = {
      sent: () => (
        <>
          <Mine>{format(at === 0 ? words.toldTo : words.filedWith, { name: say(rungs[at].name) })}</Mine>
          {days && <Theirs>{format(words.counting, { date: dueOn(act.at, days) })}</Theirs>}
        </>
      ),
      number: () => <Mine>{format(words.numberIs, { number: digits(act.text ?? '') })}</Mine>,
      seen: () => <Mine>{format(words.saw, { status: words.statuses[act.text as keyof typeof words.statuses] })}</Mine>,
      no: () => (
        <>
          <Mine>{before.sent && days && act.at <= lastDay(before.sent, days).at ? words.repliedNotSolved : words.notSolved}</Mine>
          {then.rung === rungs.length && (
            <>
              <Theirs>{words.last}</Theirs>
              <a href={`tel:${legalAid}`} className={filled}>{format(words.callNumber, { number: digits(legalAid) })}</a>
            </>
          )}
        </>
      ),
      solved: () => (
        <>
          <Mine>{words.solved}</Mine>
          <Theirs>{words.askRating}</Theirs>
        </>
      ),
      rated: () => (
        <>
          <Mine>{act.text === 'skip' ? words.skip : words.ratings[act.text as keyof typeof words.ratings]}</Mine>
          {act.text !== 'skip' && <Theirs>{words.noted}</Theirs>}
        </>
      ),
      note: () => (
        <>
          <Mine>{act.text}</Mine>
          <Theirs>{words.noted}</Theirs>
        </>
      ),
      closed: () => (
        <>
          <Mine>{words.closeCase}</Mine>
          <Theirs>{words.youClosed}</Theirs>
        </>
      ),
      reopened: () => <Mine>{words.reopen}</Mine>,
    }[act.what]()
    rows.push({ at: act.at, key: `act${index}`, node })
  })
  rows.sort((a, b) => a.at - b.at)

  const by333 = <a href="tel:333" className={online ? plain : filled}>{format(words.by333, { number: digits('333') })}</a>
  const tell = rung && (
    <section className={card}>
      <h2 className="font-heading text-18 font-bold">{format(words.now, { name: say(rung.name) })}</h2>
      <p className="text-14 text-ink-2">{limit(rung)}</p>
      <div className="flex flex-col gap-2">
        {now.rung > 0 && (online ? (
          <a href={now.rung === 1 ? grsForm : grs} target="_blank" rel="noreferrer" className={filled}>{words.grs}</a>
        ) : (
          <>
            <button type="button" disabled className={`${button} cursor-default bg-surface text-ink-2`}>{words.grs} · {words.needsInternet}</button>
            {now.rung === 1 && by333}
          </>
        ))}
        <button type="button" onClick={() => add('sent')} className={now.rung === 0 ? filled : outlined}>{now.rung === 0 ? words.haveTold : words.haveFiled}</button>
        {now.rung === 1 && online && by333}
        <button type="button" onClick={() => copy(draft(found, now.rung), now.rung)} className={plain}>{copyLabel(now.rung)}</button>
      </div>
    </section>
  )

  const status = rung && rung.days && now.sent && (
    <section ref={live} className={card}>
      <Source />
      {now.number && !editing ? (
        <div className="flex items-center gap-2 text-14">
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-12 text-ink-2">{words.number}</span>
            <strong className="truncate font-heading text-18 font-bold">{digits(now.number)}</strong>
          </span>
          <button type="button" onClick={() => copy(now.number ?? '', -1)} className={chip}>{copyLabel(-1, words.copyNumber)}</button>
          <button type="button" onClick={() => setEditing(true)} className={chip}>{t.emergency.change}</button>
        </div>
      ) : (
        <form onSubmit={saveNumber} className="flex flex-col gap-1">
          <label htmlFor="tracking" className="text-14 font-semibold">{words.number}</label>
          <div className="flex gap-2">
            <input id="tracking" name="tracking" autoComplete="off" value={number} onChange={(event) => setNumber(event.target.value)} placeholder={words.numberHint} className="h-12 min-w-0 flex-1 rounded-field border border-field px-3 placeholder:text-ink-2" />
            <button className={`${small} px-4`}>{words.save}</button>
          </div>
        </form>
      )}
      <DayBar used={used} limit={rung.days} filed={now.sent} />
      {now.seen && (
        <p className="flex items-baseline justify-between gap-2 text-14">
          <strong className="font-semibold">{words.statuses[now.seen.text as keyof typeof words.statuses]}</strong>
          <span className="text-12 text-ink-2">{format(words.seenAt, { time: clock(now.seen.at) })}</span>
        </p>
      )}
      {looked ? (
        <div className="flex flex-col gap-2" aria-live="polite">
          <p className="text-14 font-semibold">{words.askSeen}</p>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(words.statuses) as (keyof typeof words.statuses)[]).map((name) => (
              <button key={name} type="button" onClick={() => { add('seen', name); setLooked(false) }} className={chip}>{words.statuses[name]}</button>
            ))}
          </div>
        </div>
      ) : online ? (
        <a href={grsForm} target="_blank" rel="noreferrer" onClick={() => setLooked(true)} className={filled}>{words.look}</a>
      ) : (
        <button type="button" disabled className={`${button} cursor-default bg-surface text-ink-2`}>{words.look} · {words.needsInternet}</button>
      )}
      <p className="text-12 text-ink-2">{words.lookNeeds}</p>
    </section>
  )

  const answers = (
    <>
      {status}
      <Theirs>{now.rung === 0 ? words.askSolved : words.askReply}</Theirs>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => add('solved')} className={chip}>{words.solved}</button>
        <button type="button" onClick={() => add('no')} className={chip}>{due && Date.now() <= due ? words.repliedNotSolved : words.notSolved}</button>
      </div>
      {due && Date.now() <= due && <p className="text-12 text-ink-2">{format(words.ifNoReply, { date: dueOn(now.sent!, rung!.days!) })}</p>}
    </>
  )

  const pending =
    now.closed ? (
      <div className="flex flex-wrap gap-2">
        {now.closed === 'solved' && !now.rated && (
          <>
            {(['ok', 'mid', 'no'] as const).map((value) => <button key={value} type="button" onClick={() => add('rated', value)} className={chip}>{words.ratings[value]}</button>)}
            <button type="button" onClick={() => add('rated', 'skip')} className={chip}>{words.skip}</button>
          </>
        )}
        <button type="button" onClick={() => add('reopened')} className={`${chip} font-semibold`}>{words.reopen}</button>
      </div>
    )
    : !rung ? null
    : now.sent === undefined ? tell
    : answers

  const state =
    now.closed === 'solved' ? words.solvedClosed
    : now.closed ? words.closed
    : format(words.open, { n: dayCount(found.openedAt, Date.now()) })
  const next =
    now.closed ? ''
    : !rung ? words.allUsed
    : due && Date.now() > due ? words.replyLate
    : now.sent && rung.days ? format(words.replyDue, { date: dueOn(now.sent, rung.days) })
    : now.sent ? words.told
    : say(rung.name)
  return (
    <>
      <section aria-label={words.status} className="flex shrink-0 flex-col gap-1 border-b border-line px-4 pb-3">
        <p className="flex items-center gap-2 text-14 text-ink-2">
          <Icon name="office" size={20} />
          <span className="min-w-0 flex-1 truncate">{office}</span>
          <SampleTag />
        </p>
        <strong className="font-heading text-18 font-bold">{state}</strong>
        <button type="button" aria-haspopup="dialog" onClick={() => setWhole(true)} className="flex min-h-11 w-full cursor-pointer flex-col justify-center gap-1.5 text-left text-14">
          <span className="flex w-full items-center gap-1">
            <span className="min-w-0 flex-1 truncate">
              {rung && <strong className="font-semibold">{format(t.track.step, { n: now.rung + 1, all: rungs.length })}</strong>}
              <span className="text-ink-2">{rung && next ? ' · ' : ''}{next}</span>
            </span>
            <span className="sr-only">{t.track.title}</span>
            <span className="text-ink-2"><Icon name="next" size={20} /></span>
          </span>
          <Bar parts={parts} now={now.closed ? -1 : now.rung} label={format(t.track.step, { n: Math.min(now.rung + 1, rungs.length), all: rungs.length })} />
        </button>
        {!now.closed && (
          <div className="mt-1 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => add('solved')} className={small}>{words.solved}</button>
            <button type="button" onClick={() => add('closed')} className={small}>{words.closeCase}</button>
          </div>
        )}
      </section>

      <main ref={box} className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 pt-3 pb-4">
        <div role="log" className="flex flex-col gap-3">
          {rows.map(({ at, key, node }, index) => (
            <div key={key} className="flex flex-col gap-3">
              {(index === 0 || day(at) !== day(rows[index - 1].at)) && <p className="self-center rounded-tag bg-surface px-3 py-0.5 text-12 text-ink-2">{day(at)}</p>}
              {node}
            </div>
          ))}
        </div>
        {pending}
      </main>

      <form onSubmit={send} className="relative flex shrink-0 items-center gap-2 border-t border-line px-3 py-2">
        <input
          name="message"
          autoComplete="off"
          enterKeyHint="send"
          aria-label={words.hint}
          placeholder={speech.listening ? t.home.listening : words.hint}
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="h-12 min-w-0 flex-1 rounded-full bg-surface px-4 outline-none placeholder:text-ink-2 focus:ring-1 focus:ring-ink"
        />
        {text.trim() ? (
          <button aria-label={words.send} className="flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-full bg-ink text-white"><Icon name="send" /></button>
        ) : (
          <button
            type="button"
            aria-label={!online ? t.home.micOffline : speech.listening ? t.home.micStop : t.home.mic}
            aria-pressed={speech.listening}
            onClick={speech.toggle}
            className={`flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-full ${online ? 'bg-marigold' : 'bg-surface text-ink-2'} ${speech.listening ? 'animate-listen motion-reduce:animate-none motion-reduce:ring-4 motion-reduce:ring-marigold-soft' : ''}`}
          >
            <Icon name={online ? 'mic' : 'micOff'} />
          </button>
        )}
        <div role="status" className="absolute right-3 bottom-17 z-10">
          {speech.offlineNote && <p className="rounded-field bg-ink px-4 py-3 text-14 text-white shadow-lg">{t.home.micNote}</p>}
        </div>
      </form>

      {whole && (
        <Sheet title={t.track.title} onClose={() => setWhole(false)}>
          <div className="flex flex-col gap-4 pt-1">
            <Source />
            <Track steps={steps} label={t.track.title} />
            <a href={url} target="_blank" rel="noreferrer" className="self-start py-1 text-12 text-ink-2">{say(source)}</a>
          </div>
        </Sheet>
      )}
    </>
  )
}
