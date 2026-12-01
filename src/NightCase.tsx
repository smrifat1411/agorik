import { useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { partsOf, progress, rungState, wrongs as allWrongs, type Act, type Case, type Story, type TrackId, type Wrong } from './case'
import { Line, Mine, Theirs } from './CaseChat'
import { outcomeText, useDue } from './Cases'
import { nightDraft } from './draft'
import { SampleTag } from './Help'
import { useCopy, useOnline, useSpeech } from './hooks'
import Icon from './Icon'
import type { icons } from './icons'
import { acc, grs, grsForm, legalAid, policeHq, trackRungs, type Rung } from './ladder'
import { useLang } from './lang'
import { Sheet } from './Modal'
import { bribed, hear, moneyIn, reopened, sampleId, solved, tracksIn } from './night'
import { withDash } from './NumberLine'
import { phoneById, postOf } from './numbers'
import { changeCase, replayNight, stopAsking } from './store'
import { DayBar, Source, Track, type TrackStep } from './Track'
import { button, card, chip, filled, outlined, plain, small } from './ui'
import { dayCount, daysUsed, lastDay } from './workdays'

const monthCount = 14

export function useTrackLine() {
  const { t, format, say } = useLang()
  const words = t.case
  return (found: Case, id: TrackId) => {
    const now = progress(found, id)
    const rung = trackRungs(found, id)[now.rung]
    if (now.closed) return words.night.trackSolved
    if (!rung) return words.allUsed
    if (now.sent === undefined) return words.yourTurn
    if (!rung.days) return now.seen?.text === 'taken' ? words.night.takenLine : id === 'thana' ? words.haveFiled : words.told
    return format(words.night.dayLine, { name: now.rung === 1 ? 'GRS' : say(rung.name), used: daysUsed(now.sent, Date.now()), limit: rung.days })
  }
}

export type Status = { icon: keyof typeof icons; look: string; say: string; parts?: number[]; now?: number }

// What the case says about itself, in the list and on home.
export function useNightStatus() {
  const { t, format, day } = useLang()
  const line = useTrackLine()
  return (found: Case): Status[] => {
    const now = progress(found)
    const tracks = found.story?.asked === 'all' ? tracksIn(found) : []
    if (now.closed === 'solved') return [{ icon: 'check', look: 'text-ok', say: format(t.case.solvedOn, { date: day(now.closedAt!) }) }]
    if (now.closed) return [{ icon: 'close', look: 'text-ink-2', say: t.case.closed }]
    if (tracks.length === 0) return [{ icon: 'draft', look: 'font-semibold', say: format(t.case.canComplain, { outcome: outcomeText(t, found) }) }]
    return tracks.map((id) => {
      const track = progress(found, id)
      return {
        icon: id === 'thana' ? 'police' : 'medical',
        look: 'text-ink-2',
        say: `${t.case.night.short[id]} · ${line(found, id)}`,
        parts: partsOf(trackRungs(found, id), track),
        now: track.closed ? -1 : track.rung,
      }
    })
  }
}

// The citizen's turn comes first, then the office whose days are running.
export function firstTurn(found: Case, tracks: TrackId[]) {
  const states = tracks.map((id) => {
    const now = progress(found, id)
    const rung = now.closed ? undefined : trackRungs(found, id)[now.rung]
    const late = rung?.days && now.sent ? Date.now() > lastDay(now.sent, rung.days).at : false
    return { id, turn: rung && (now.sent === undefined || late), counting: rung?.days && now.sent }
  })
  return (states.find(({ turn }) => turn) ?? states.find(({ counting }) => counting))?.id
}

export default function NightCase({ found }: { found: Case }) {
  const { t, format, say, day, clock } = useLang()
  const online = useOnline()
  const [text, setText] = useState('')
  const [picking, setPicking] = useState(false)
  const [picked, setPicked] = useState<Wrong[]>([])
  const box = useRef<HTMLElement>(null)
  const live = useRef<HTMLDivElement>(null)

  const words = t.case
  const night = words.night
  const now = progress(found)
  const { story } = found
  const tracks = tracksIn(found)
  const speech = useSpeech(night.example, setText)
  const turn = firstTurn(found, tracks)

  useLayoutEffect(() => {
    if (box.current) box.current.scrollTop = live.current ? live.current.offsetTop - box.current.offsetTop - 12 : box.current.scrollHeight
  }, [story, now.closed])

  const tell = (change: Partial<Story>) => changeCase(found.id, (old) => ({ ...old, story: { wrongs: [], ...old.story, ...change } }))

  function add(what: Act['what'], said?: string) {
    changeCase(found.id, (old) => ({ ...old, acts: [...old.acts, { what, at: Date.now(), text: said }] }))
    if (what === 'solved' || what === 'closed') stopAsking(found)
  }

  function send(event: FormEvent) {
    event.preventDefault()
    const said = text.trim()
    if (!said) return
    setText('')
    if (story) return add('note', said)
    const heard = hear(said)
    tell({ told: said, wrongs: heard })
    setPicking(heard.length === 0)
    setPicked(heard)
  }

  const label = (wrong: Wrong) => {
    const money = wrong === 'tip' && moneyIn(story?.told)
    return money ? `${night.wrongs.tip}: ${money}` : night.wrongs[wrong]
  }
  const offices = (wrong: Wrong) =>
    [
      wrong === 'held' ? night.short.thana : night.short.hospital,
      wrong === 'held' && story?.who === 'staff' && night.short.hospital,
      (wrong === 'tip' || wrong === 'oxygen') && night.acc,
    ].filter(Boolean).join(', ')

  const heardList = (
    <ul className="flex flex-col gap-2 rounded-card bg-surface px-4 py-3 text-14">
      {(story?.wrongs ?? []).map((wrong) => (
        <li key={wrong} className="flex items-baseline justify-between gap-3">
          <strong className="min-w-0 font-semibold">{label(wrong)}</strong>
          <span className="shrink-0 text-ink-2">{offices(wrong)}</span>
        </li>
      ))}
    </ul>
  )

  const rows: { at: number; key: string; node: ReactNode }[] = found.log.map(({ what, at, phone }, index) => {
    const called = phone ? phoneById(phone) : undefined
    return {
      at,
      key: `log${index}`,
      node:
        what === 'call'
          ? <Line icon="call" who={words.agorik} when={clock(at)}>{format(t.waiting.logCall, { name: called ? say(postOf(called)) : '' })}</Line>
          : <Line icon="clock" who={words.you} when={clock(at)}>{(what === 'came' ? words.cameAnswer : words.notAnswer).ill}</Line>,
    }
  })
  rows.push({
    at: found.openedAt,
    key: 'opening',
    node: (
      <>
        <Line icon="clock" who={words.agorik} when={clock(found.openedAt)}>{words.openedNow}</Line>
        <Theirs>{words.stays}</Theirs>
        <p className="text-center text-12 text-ink-2">{words.sample}</p>
      </>
    ),
  })
  found.acts.forEach((act, index) => {
    if (act.track) return
    const node =
      act.what === 'note' ? <><Mine>{act.text}</Mine><Theirs>{words.noted}</Theirs></>
      : act.what === 'solved' ? <><Mine>{words.solved}</Mine><Theirs>{words.askRating}</Theirs></>
      : act.what === 'closed' ? <><Mine>{words.closeCase}</Mine><Theirs>{words.youClosed}</Theirs></>
      : act.what === 'reopened' ? <Mine>{words.reopen}</Mine>
      : act.what === 'rated' ? <><Mine>{act.text === 'skip' ? words.skip : words.ratings[act.text as keyof typeof words.ratings]}</Mine>{act.text !== 'skip' && <Theirs>{words.noted}</Theirs>}</>
      : null
    if (node) rows.push({ at: act.at, key: `act${index}`, node })
  })
  rows.sort((a, b) => a.at - b.at)

  const chips = (values: readonly string[], text: Record<string, string>, choose: (value: string) => void, skip: () => void) => (
    <div className="flex flex-wrap gap-2">
      {values.map((value) => <button key={value} type="button" onClick={() => choose(value)} className={chip}>{text[value]}</button>)}
      <button type="button" onClick={skip} className={`${chip} font-semibold`}>{words.skip}</button>
    </div>
  )

  const picker = (
    <section className={card}>
      <h2 className="font-heading text-18 font-bold">{night.pick}</h2>
      <div className="flex flex-wrap gap-2">
        {allWrongs.map((wrong) => (
          <button
            key={wrong}
            type="button"
            aria-pressed={picked.includes(wrong)}
            onClick={() => setPicked(picked.includes(wrong) ? picked.filter((one) => one !== wrong) : [...picked, wrong])}
            className={`min-h-11 cursor-pointer rounded-full border px-4 text-14 ${picked.includes(wrong) ? 'border-ink bg-ink text-white' : 'border-line bg-white'}`}
          >
            {night.wrongs[wrong]}
          </button>
        ))}
      </div>
      <button
        type="button"
        disabled={picked.length === 0}
        onClick={() => { tell({ wrongs: allWrongs.filter((wrong) => picked.includes(wrong)), ok: true }); setPicking(false) }}
        className={picked.length === 0 ? `${button} cursor-default bg-surface text-ink-2` : filled}
      >
        {night.ok}
      </button>
    </section>
  )

  const ask =
    now.closed ? null
    : !story ? (
      <>
        <Theirs>{night.tell}</Theirs>
        <p className="text-12 text-ink-2">{night.later}</p>
        {picker}
      </>
    )
    : picking || story.wrongs.length === 0 ? (
      <>
        {story.told && <Mine>{story.told}</Mine>}
        {story.told && story.wrongs.length === 0 && <Theirs>{night.notHeard}</Theirs>}
        {picker}
      </>
    )
    : !story.ok ? (
      <>
        {story.told && <Mine>{story.told}</Mine>}
        <section className={card}>
          <h2 className="flex items-center gap-2 font-heading text-18 font-bold"><span className="flex-1">{night.heard}</span><SampleTag /></h2>
          {heardList}
          <button type="button" onClick={() => tell({ ok: true })} className={filled}>{night.ok}</button>
          <button type="button" onClick={() => { setPicked(story.wrongs); setPicking(true) }} className={outlined}>{t.emergency.change}</button>
        </section>
      </>
    )
    : story.asked !== 'all' ? (
      <>
        {story.told && <Mine>{story.told}</Mine>}
        {heardList}
        {story.wrongs.includes('held') && !story.asked ? (
          <>
            <Theirs>{night.askWho}</Theirs>
            {chips(['staff', 'outside', 'unknown'], night.who, (value) => tell({ who: value as Story['who'], asked: 'who' }), () => tell({ asked: 'who' }))}
          </>
        ) : (
          <>
            {story.who && <Mine>{night.who[story.who]}</Mine>}
            <Theirs>{night.askPatient}</Theirs>
            {chips(['parent', 'spouse', 'child', 'other'], night.patient, (value) => tell({ patient: value as Story['patient'], asked: 'all' }), () => tell({ asked: 'all' }))}
          </>
        )}
      </>
    )
    : (
      <>
        {story.told && <Mine>{story.told}</Mine>}
        {heardList}
        {tracks.length > 1 && <Theirs>{night.two}</Theirs>}
        {tracks.includes('hospital') && (
          <div className="flex items-center gap-3 rounded-card bg-surface px-4 py-3 text-14">
            <span className="text-ink-2"><Icon name="board" /></span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              {format(night.count, { office: night.offices.hospital, n: monthCount })}
              <span className="text-12 text-ink-2">{words.unverified}</span>
            </span>
            <SampleTag />
          </div>
        )}
      </>
    )

  const ready = story?.ok && story.asked === 'all'
  return (
    <>
      <section aria-label={words.status} className="flex shrink-0 flex-col gap-1 border-b border-line px-4 pb-3">
        <p className="flex items-center gap-2 text-14 text-ink-2">
          <Icon name="office" size={20} />
          <span className="min-w-0 flex-1 truncate">{(ready ? tracks : (['thana', 'hospital'] as const)).map((id) => night.offices[id]).join(' · ')}</span>
          <SampleTag />
        </p>
        <strong className="font-heading text-18 font-bold">
          {now.closed === 'solved' ? words.solvedClosed : now.closed ? words.closed : format(words.open, { n: dayCount(found.openedAt, Date.now()) })}
        </strong>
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
        <div ref={live} className="flex flex-col gap-3">
          {ask}
          {ready && !now.closed && tracks.map((id) => <TrackCard key={id} found={found} id={id} primary={id === turn} />)}
          {now.closed && (
            <div className="flex flex-wrap gap-2">
              {now.closed === 'solved' && !now.rated && (
                <>
                  {(['ok', 'mid', 'no'] as const).map((value) => <button key={value} type="button" onClick={() => add('rated', value)} className={chip}>{words.ratings[value]}</button>)}
                  <button type="button" onClick={() => add('rated', 'skip')} className={chip}>{words.skip}</button>
                </>
              )}
              <button type="button" onClick={() => changeCase(found.id, (old) => reopened(old, Date.now()))} className={`${chip} font-semibold`}>{words.reopen}</button>
            </div>
          )}
          {found.id === sampleId && (
            <button type="button" onClick={replayNight} className="min-h-11 cursor-pointer self-center px-4 text-14 font-semibold underline underline-offset-3">{t.bank.replay}</button>
          )}
        </div>
      </main>

      <form onSubmit={send} className="relative flex shrink-0 items-center gap-2 border-t border-line px-3 py-2">
        <input
          name="message"
          autoComplete="off"
          enterKeyHint="send"
          aria-label={story ? words.hint : night.hint}
          placeholder={speech.listening ? t.home.listening : story ? words.hint : night.hint}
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
    </>
  )
}

function TrackCard({ found, id, primary }: { found: Case; id: TrackId; primary: boolean }) {
  const { t, format, say, digits, day, clock } = useLang()
  const dueOn = useDue()
  const online = useOnline()
  const line = useTrackLine()
  const [number, setNumber] = useState('')
  const [editing, setEditing] = useState(false)
  const [looked, setLooked] = useState(false)
  const { copy: copyText, last: copied } = useCopy()
  const [whole, setWhole] = useState(false)

  const words = t.case
  const night = words.night
  const now = progress(found, id)
  const rungs = trackRungs(found, id)
  const rung: Rung | undefined = rungs[now.rung]
  const main = primary ? filled : outlined
  const due = rung?.days && now.sent ? lastDay(now.sent, rung.days).at : undefined
  const used = rung?.days && now.sent ? daysUsed(now.sent, Date.now()) : 0
  const sentAt = found.acts.filter(({ what, track }) => what === 'sent' && track === id).map(({ at }) => at)
  const taken = id === 'thana' && now.rung === 0 && now.seen?.text === 'taken'

  const add = (what: Act['what'], text?: string) => changeCase(found.id, (old) => ({ ...old, acts: [...old.acts, { what, at: Date.now(), text, track: id }] }))

  const copy = (index: number) => copyText(nightDraft(found, id, index), index)
  const copyLabel = (key: number, idle = words.copy) => <span aria-live="polite">{copied?.key !== key ? idle : copied.ok ? words.copied : words.copyFailed}</span>

  // Solved at the last open office closes the case.
  function solve() {
    const now = solved(found, id, Date.now())
    changeCase(found.id, () => now)
    if (progress(now).closed) stopAsking(now)
  }

  function save(event: FormEvent) {
    event.preventDefault()
    if (!number.trim()) return
    add('number', number.trim())
    setNumber('')
    setEditing(false)
  }

  const limit = ({ days }: Rung, index: number) =>
    !days ? (id === 'hospital' && index === 0 ? night.atOnce : index === 0 ? night.written : words.inCharge)
    : days === 30 ? `${format(words.workdays, { n: days })}, ${format(words.ifProbed, { n: 40 })}`
    : days === 20 ? `${format(words.workdays, { n: days })} · ${words.grsPicks}`
    : format(words.workdays, { n: days })

  const draftOf = (index: number) => (
    <details>
      <summary className="flex min-h-11 w-fit cursor-pointer items-center font-semibold underline underline-offset-3">{words.draft}</summary>
      <textarea
        lang="bn"
        aria-label={`${words.draft}: ${say(rungs[index].name)}`}
        rows={8}
        value={nightDraft(found, id, index)}
        onChange={(event) => changeCase(found.id, (old) => ({ ...old, drafts: { ...old.drafts, [`${id}${index}`]: event.target.value } }))}
        className="field-sizing-content w-full resize-none rounded-field border border-field p-3 text-14"
      />
      <div className="mt-1 flex gap-2">
        <button type="button" onClick={() => copy(index)} className={`${chip} font-semibold`}>{copyLabel(index)}</button>
        {'share' in navigator && <button type="button" onClick={() => navigator.share({ text: nightDraft(found, id, index) }).catch(() => {})} className={chip}>{night.share}</button>}
      </div>
    </details>
  )

  const steps: TrackStep[] = [
    ...rungs.map((each, index): TrackStep => ({
      title: say(each.name),
      n: index + 1,
      state: rungState(now, index),
      who:
        index < now.rung ? `${words.you} · ${words.notSolved}`
        : rungState(now, index) === 'done' ? `${words.you} · ${words.solved}`
        : index > now.rung || now.closed ? limit(each, index)
        : now.sent === undefined ? `${words.yourTurn} · ${limit(each, index)}`
        : taken ? night.takenLine
        : `${words.you} · ${index === 0 && id === 'hospital' ? words.haveTold : words.haveFiled}`,
      when: sentAt[index] ? day(sentAt[index]) : undefined,
      body: (
        <>
          {index === now.rung && !now.closed && each.days && now.sent && <div className="py-2"><DayBar used={used} limit={each.days} filed={now.sent} last={dueOn(now.sent, each.days)} /></div>}
          {draftOf(index)}
        </>
      ),
    })),
    { title: words.solved, state: now.closed ? 'done' : 'ahead', who: now.closed ? words.you : undefined, when: now.closed ? day(now.closedAt!) : undefined },
  ]

  const grsLink = (label: string, url: string, onClick?: () => void) =>
    online
      ? <a href={url} target="_blank" rel="noreferrer" onClick={onClick} className={main}>{label}</a>
      : <button type="button" disabled className={`${button} cursor-default bg-surface text-ink-2`}>{label} · {words.needsInternet}</button>

  const extra = (
    <>
      {id === 'hospital' && now.rung === 1 && found.story?.patient === 'other' && <p className="text-12 text-ink-2">{night.patientNote}</p>}
      {id === 'hospital' && found.story && bribed(found.story) && <a href={`tel:${acc}`} className={plain}>{format(night.callAcc, { number: digits(acc) })}</a>}
      {id === 'thana' && <a href={`tel:${policeHq}`} className={plain}>{format(night.callHq, { number: digits(withDash(policeHq)) })}</a>}
    </>
  )

  const toFile = rung && now.sent === undefined && (
    <>
      <p className="font-semibold">{format(words.now, { name: say(rung.name) })}</p>
      <p className="text-14 text-ink-2">{limit(rung, now.rung)}</p>
      <div className="flex flex-col gap-2">
        {now.rung > 0 && grsLink(words.grs, now.rung === 1 ? grsForm : grs)}
        {now.rung === 0 && <button type="button" onClick={() => copy(0)} className={main}>{copyLabel(0)}</button>}
        <button type="button" onClick={() => add('sent')} className={primary ? outlined : plain}>{now.rung === 0 && id === 'hospital' ? words.haveTold : words.haveFiled}</button>
        {now.rung > 0 && <button type="button" onClick={() => copy(now.rung)} className={plain}>{copyLabel(now.rung)}</button>}
        {extra}
      </div>
    </>
  )

  const numberField = now.number && !editing ? (
    <div className="flex items-center gap-2 text-14">
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-12 text-ink-2">{id === 'thana' && now.rung === 0 ? night.thanaNumber : words.number}</span>
        <strong className="truncate font-heading text-18 font-bold">{digits(now.number)}</strong>
      </span>
      <button type="button" onClick={() => copyText(now.number ?? '', -1)} className={chip}>{copyLabel(-1, words.copyNumber)}</button>
      <button type="button" onClick={() => setEditing(true)} className={chip}>{t.emergency.change}</button>
    </div>
  ) : (
    <form onSubmit={save} className="flex flex-col gap-1">
      <label htmlFor={`number-${id}`} className="text-14 font-semibold">{id === 'thana' && now.rung === 0 ? night.thanaNumber : words.number}</label>
      <div className="flex gap-2">
        <input id={`number-${id}`} autoComplete="off" value={number} onChange={(event) => setNumber(event.target.value)} placeholder={words.numberHint} className="h-12 min-w-0 flex-1 rounded-field border border-field px-3 placeholder:text-ink-2" />
        <button className={`${small} px-4`}>{words.save}</button>
      </div>
    </form>
  )

  const onGrs = rung?.days && (
    <>
      <DayBar used={used} limit={rung.days} filed={now.sent!} />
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
      ) : grsLink(words.look, grsForm, () => setLooked(true))}
      <p className="text-12 text-ink-2">{words.lookNeeds}</p>
    </>
  )

  const [askText, yes, no, onYes] =
    taken ? [night.askAction, night.actionYes, words.notSolved, solve] as const
    : id === 'thana' && now.rung === 0 ? [night.askTaken, night.taken, night.notTaken, () => add('seen', 'taken')] as const
    : [now.rung === 0 ? words.askSolved : words.askReply, words.solved, due && Date.now() <= due ? words.repliedNotSolved : words.notSolved, solve] as const

  const waiting = rung && now.sent !== undefined && (
    <>
      <Source />
      {(rung.days || id === 'thana') && numberField}
      {onGrs}
      <p className="text-14 font-semibold">{askText}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onYes} className={chip}>{yes}</button>
        <button type="button" onClick={() => add('no')} className={chip}>{no}</button>
      </div>
      {due && Date.now() <= due && <p className="text-12 text-ink-2">{format(words.ifNoReply, { date: dueOn(now.sent, rung.days!) })}</p>}
    </>
  )

  return (
    <section aria-label={night.short[id]} className={card}>
      <div className="flex items-start gap-3">
        <span className="pt-0.5 text-ink-2"><Icon name={id === 'thana' ? 'police' : 'medical'} /></span>
        <span className="flex min-w-0 flex-1 flex-col">
          <h2 className="font-heading text-18 font-bold">{night.offices[id]}</h2>
          <span className="text-14 text-ink-2">{night.topic[id]}</span>
        </span>
        <span className="shrink-0 text-14 font-semibold">{now.closed ? <span className="text-ok">{night.trackSolved}</span> : rung ? format(t.track.step, { n: now.rung + 1, all: rungs.length }) : ''}</span>
      </div>
      {!now.closed && now.sent !== undefined && <p className="flex items-center gap-2 text-14 font-semibold"><Icon name="clock" size={16} />{id === 'hospital' && now.rung === 0 ? words.haveTold : line(found, id)}</p>}
      {!now.closed && toFile}
      {!now.closed && waiting}
      {!now.closed && !rung && (
        <>
          <p>{words.last}</p>
          <a href={`tel:${legalAid}`} className={main}>{format(words.callNumber, { number: digits(legalAid) })}</a>
        </>
      )}
      <button type="button" aria-haspopup="dialog" onClick={() => setWhole(true)} className="flex min-h-11 cursor-pointer items-center gap-1 self-start text-14 font-semibold underline underline-offset-3">
        {t.track.title}
      </button>
      {whole && (
        <Sheet title={`${night.offices[id]} · ${t.track.title}`} onClose={() => setWhole(false)}>
          <div className="flex flex-col gap-4 pt-1">
            <Source />
            <Track steps={steps} label={t.track.title} />
          </div>
        </Sheet>
      )}
    </section>
  )
}
