import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { partsOf, progress, rungState, start, step, type Act } from './case'
import { Line, Mine, Theirs } from './CaseChat'
import { useDue } from './Cases'
import Composer from './Composer'
import { passportDraft } from './draft'
import { Filed, NumberField, useLimit } from './Filed'
import { SampleTag } from './Help'
import { useCopy, useOnline } from './hooks'
import Icon from './Icon'
import { acc, grs, grsForm, legalAid, passportRungs as rungs, type Rung } from './ladder'
import { useLang } from './lang'
import { Sheet } from './Modal'
import { amountSaid, freshPassport, hear, isOver, limit, moved, opens, told as kinds, type Told, settled, unsettled } from './passport'
import { amountIn, officeById, type Kind, type Paid } from './reports'
import { AskPaid } from './Board'
import { passport as store, usePassport } from './store'
import { Bar, DayBar, Source, Track, type TrackStep } from './Track'
import { button, card, chip, chosen, filled, outlined, plain, small } from './ui'
import { daysUsed, lastDay } from './workdays'

const statusPage = 'https://www.epassport.gov.bd/authorization/application-status'
const feePage = 'https://dip.gov.bd/pages/static-pages/6922e033933eb65569e25f86'
const centre = '16445'

export default function PassportCase() {
  const { t, format, say, digits, day, clock } = useLang()
  const dueOn = useDue()
  const limitOf = useLimit()
  const online = useOnline()
  const found = usePassport()
  const [telling, setTelling] = useState<{ kinds: Kind[]; amount: string; paid?: Paid; said?: string }>()
  const [whole, setWhole] = useState(false)
  const { copy, last: copied } = useCopy()
  const box = useRef<HTMLElement>(null)
  const log = useRef<HTMLDivElement>(null)
  const live = useRef<HTMLDivElement>(null)

  const words = t.case
  const text = t.passport
  const now = progress(found)
  const rung: Rung | undefined = rungs[now.rung]
  const office = say(officeById('passport')!.name)
  const over = isOver(found.from, Date.now())
  const used = daysUsed(found.from, Date.now())
  const money = found.told.some(({ kind }) => kind === 'money')
  const due = rung?.days && now.sent ? lastDay(now.sent, rung.days).at : undefined
  const late = now.rung === 0 ? over : due !== undefined && Date.now() > due

  useLayoutEffect(() => {
    // The newest thing said comes first in sight, the open question with it.
    const last = telling ? live.current : log.current?.lastElementChild
    if (box.current && last instanceof HTMLElement) box.current.scrollTop = last.offsetTop - box.current.offsetTop - 12
  }, [found.acts.length, found.told.length, telling === undefined, found.asked])

  const change = (next: Partial<typeof found>) => store.set({ ...store.get(), ...next })
  const add = (what: Act['what'], said?: string) => change({ acts: [...store.get().acts, { what, at: Date.now(), text: said }] })
  const tell = (more: Omit<Told, 'at'>[]) => change({ told: [...store.get().told, ...more.map((one) => ({ ...one, at: Date.now() }))] })

  function send(said: string) {
    const heard = now.closed ? [] : hear(said)
    if (heard.length === 0) return add('note', said)
    setTelling({ kinds: heard, amount: String(amountSaid(said) ?? ''), said })
  }

  function confirm() {
    if (!telling) return
    tell(telling.kinds.map((kind, index) => ({ kind, amount: kind === 'money' ? amountIn(telling.amount) : undefined, paid: kind === 'money' ? telling.paid : undefined, said: index === 0 ? telling.said : undefined })))
    setTelling(undefined)
  }

  function notGot() {
    if (!found.told.some(({ kind }) => kind === 'late')) tell([{ kind: 'late' }])
    add('no')
  }

  const call = (number: string, label: string, look: string) => <a href={`tel:${number}`} className={`${look} gap-2`}><Icon name="call" size={20} />{label}</a>
  const copyLabel = (key: number, idle: string) => <span aria-live="polite">{copied?.key !== key ? idle : copied.ok ? words.copied : words.copyFailed}</span>
  const taka = (n: number) => format(t.board.taka, { n })
  const label = ({ kind, amount, paid }: Told) => [amount ? `${t.board.kinds[kind]}: ${taka(amount)}` : t.board.kinds[kind], paid && t.board.paidMine[paid]].filter(Boolean).join(' · ')

  const draftOf = (index: number) => (
    <details key={index}>
      <summary className="flex min-h-11 w-fit cursor-pointer items-center font-semibold underline underline-offset-3">{index === 1 ? text.say : words.draft}</summary>
      <textarea
        lang="bn"
        name={`draft${index}`}
        aria-label={`${index === 1 ? text.say : words.draft}: ${say(rungs[index].name)}`}
        rows={6}
        value={passportDraft(found, index)}
        onChange={(event) => change({ drafts: { ...found.drafts, [index]: event.target.value } })}
        className="field-sizing-content w-full resize-none rounded-field border border-field p-3 text-14"
      />
      <button type="button" onClick={() => copy(passportDraft(found, index), index)} className={`${chip} mt-1 font-semibold`}>{copyLabel(index, words.copy)}</button>
    </details>
  )

  const board = (kind: Kind) => (
    <div className="flex items-center gap-3 rounded-card bg-surface py-1 pr-1 pl-4 text-14">
      <span className="text-ink-2"><Icon name="board" /></span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 py-2">
        {found.id ? `${text.up}: ${t.board.kinds[kind]}` : format(words.onBoard, { office: t.board.kinds[kind] })}
        <span className={`text-12 ${found.id ? 'text-ok' : 'text-ink-2'}`}>{found.id ? t.board.proofs.application : text.needId}</span>
      </span>
      <a href="#/board/passport" className="flex min-h-11 items-center px-3 font-semibold underline underline-offset-3">{text.see}</a>
    </div>
  )

  const answer = {
    money: (
      <section className={card}>
        <h2 className="font-heading text-18 font-bold">{text.ruleTitle}</h2>
        <p className="text-14">{text.rule}</p>
        {call(acc, text.callAcc, now.closed ? outlined : filled)}
        {call(centre, text.callCentre, outlined)}
        {now.rung === 0 && !over && <p className="text-12 text-ink-2">{format(text.grsOpens, { date: day(opens(found.from)) })}</p>}
        <a href={feePage} target="_blank" rel="noreferrer" className="self-start py-1 text-12 text-ink-2">{text.source} · {day('2026-11-27')}</a>
      </section>
    ),
    papers: <><Theirs>{text.papers}</Theirs>{call(centre, text.callCentre, outlined)}</>,
    known: call(centre, text.callCentre, outlined),
  }

  const rows: { at: number; key: string; node: ReactNode }[] = [
    {
      at: found.openedAt,
      key: 'opening',
      node: (
        <>
          <Line icon="cases" who={words.agorik} when={clock(found.openedAt)}>{text.kept}</Line>
          <p className="text-center text-12 text-ink-2">{text.sample}</p>
        </>
      ),
    },
  ]
  let then = start
  found.acts.forEach((act, index) => {
    const before = then
    then = step(then, act)
    const { days } = rungs[before.rung] ?? {}
    const node = {
      // The first one is the application itself.
      sent: () => index > 0 && (
        <>
          <Mine>{format(words.filedWith, { name: say(rungs[before.rung].name) })}</Mine>
          {days && <Theirs>{format(words.counting, { date: dueOn(act.at, days) })}</Theirs>}
        </>
      ),
      number: () => <Mine>{format(words.numberIs, { number: digits(act.text ?? '') })}</Mine>,
      seen: () => <Mine>{format(words.saw, { status: words.statuses[act.text as keyof typeof words.statuses] })}</Mine>,
      no: () => (
        <>
          <Mine>{before.rung === 0 ? text.no : before.rung === 1 ? text.notDone : before.sent && days && act.at <= lastDay(before.sent, days).at ? words.repliedNotSolved : words.notSolved}</Mine>
          {then.rung === rungs.length && <><Theirs>{words.last}</Theirs>{call(legalAid, format(words.callNumber, { number: digits(legalAid) }), filled)}</>}
        </>
      ),
      solved: () => <Mine>{text.yes}</Mine>,
      rated: () => act.text !== 'skip' && <><Theirs>{words.askRating}</Theirs><Mine>{words.ratings[act.text as keyof typeof words.ratings]}</Mine></>,
      note: () => <><Mine>{act.text}</Mine><Theirs>{words.noted}</Theirs></>,
      closed: () => null,
      reopened: () => <Mine>{words.reopen}</Mine>,
    }[act.what]()
    if (node) rows.push({ at: act.at, key: `act${index}`, node })
  })
  found.told.forEach((one, index) => {
    const { kind, at, said } = one
    rows.push({
      at,
      key: `told${index}`,
      node: (
        <>
          {kind !== 'late' && <Mine>{said ?? label(one)}</Mine>}
          {!(now.closedAt && at > now.closedAt) && answer[kind as keyof typeof answer]}
          {board(kind)}
        </>
      ),
    })
  })
  rows.sort((a, b) => a.at - b.at)

  const toggle = (kind: Kind) => telling && setTelling({ ...telling, kinds: telling.kinds.includes(kind) ? telling.kinds.filter((one) => one !== kind) : [...telling.kinds, kind] })
  const picker = telling && (
    <>
      {telling.said && <Mine>{telling.said}</Mine>}
      <section className={card}>
        <h2 className="flex items-center gap-2 font-heading text-18 font-bold">{telling.said ? words.night.heard : t.board.what}{telling.said && <SampleTag />}</h2>
        <div className="flex flex-wrap gap-2">
          {kinds.map((kind) => <button key={kind} type="button" aria-pressed={telling.kinds.includes(kind)} onClick={() => toggle(kind)} className={telling.kinds.includes(kind) ? chosen : chip}>{t.board.kinds[kind]}</button>)}
        </div>
        {telling.kinds.includes('money') && (
          <label className="flex flex-col gap-1 text-14 font-semibold">{t.board.amount}
            <input name="amount" inputMode="numeric" autoComplete="off" value={digits(telling.amount)} onChange={(event) => setTelling({ ...telling, amount: event.target.value })} placeholder="৳" className="h-12 rounded-field border border-field px-3 text-16 font-normal" />
          </label>
        )}
        {telling.kinds.includes('money') && <AskPaid value={telling.paid} onChange={(paid) => setTelling({ ...telling, paid })} />}
        <button type="button" disabled={telling.kinds.length === 0} onClick={confirm} className={telling.kinds.length > 0 ? filled : `${button} cursor-default bg-surface text-ink-2`}>{words.night.ok}</button>
        <button type="button" onClick={() => setTelling(undefined)} className={outlined}>{words.skip}</button>
      </section>
    </>
  )

  const counting = (
    <section className={card}>
      <Source />
      <NumberField id="application" label={text.id} hint={text.idHint} value={found.id} onSave={(id) => change({ id })} />
      <DayBar used={used} limit={limit} filed={found.from} />
      <p className="text-12 text-ink-2">{format(text.remind, { first: day(lastDay(found.from, limit - 3).at), last: day(opens(found.from)) })}</p>
      {online
        ? <a href={statusPage} target="_blank" rel="noreferrer" className={`${money ? outlined : filled} gap-2`}><Icon name="link" size={20} />{text.look}</a>
        : <button type="button" disabled className={`${button} cursor-default gap-2 bg-surface text-ink-2`}><Icon name="towerOff" size={20} />{text.look}</button>}
      {!online && call(centre, text.callCentre, filled)}
    </section>
  )

  const askGot = (
    <section className={card}>
      <h2 className="font-heading text-18 font-bold">{text.askGot}</h2>
      <p className="text-14 text-ink-2">{format(text.lastWas, { date: dueOn(found.from, limit) })}</p>
      <button type="button" onClick={() => add('solved')} className={filled}>{text.yes}</button>
      <button type="button" onClick={notGot} className={outlined}>{text.no}</button>
    </section>
  )

  const toCall = rung && (
    <section className={card}>
      <h2 className="font-heading text-18 font-bold">{format(words.now, { name: say(rung.name) })}</h2>
      {call(centre, text.callCentre, filled)}
      <button type="button" onClick={() => add('no')} className={outlined}>{text.notDone}</button>
      {draftOf(1)}
    </section>
  )

  const by333 = <a href="tel:333" className={online ? plain : filled}>{format(words.by333, { number: digits('333') })}</a>
  const toFile = rung?.days && (
    <section className={card}>
      <h2 className="font-heading text-18 font-bold">{format(words.now, { name: say(rung.name) })}</h2>
      <p className="text-14 text-ink-2">{limitOf(rung.days)}</p>
      <div className="flex flex-col gap-2">
        {online
          ? <a href={now.rung === 2 ? grsForm : grs} target="_blank" rel="noreferrer" className={filled}>{words.grs}</a>
          : <button type="button" disabled className={`${button} cursor-default bg-surface text-ink-2`}>{words.grs} · {words.needsInternet}</button>}
        {!online && now.rung === 2 && by333}
        <button type="button" onClick={() => add('sent')} className={outlined}>{words.haveFiled}</button>
        {online && now.rung === 2 && by333}
      </div>
      {draftOf(now.rung)}
    </section>
  )

  const waiting = rung?.days && now.sent && due !== undefined && (
    <>
      <Filed rung={{ ...rung, days: rung.days }} sent={now.sent} now={now} add={add} />
      <Theirs>{text.askGot}</Theirs>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => add('solved')} className={chip}>{text.yes}</button>
        <button type="button" onClick={() => add('no')} className={chip}>{late ? words.notSolved : words.repliedNotSolved}</button>
      </div>
      {!late && <p className="text-12 text-ink-2">{format(words.ifNoReply, { date: dueOn(now.sent, rung.days) })}</p>}
    </>
  )

  const pending =
    now.closed ? <Closing key={found.acts.length} />
    : picker ? picker
    : !rung ? null
    : now.rung === 0 ? (over ? askGot : counting)
    : now.rung === 1 ? toCall
    : now.sent === undefined ? toFile
    : waiting

  const sentAt = found.acts.filter(({ what }) => what === 'sent').map(({ at }) => at)
  const steps: TrackStep[] = [
    { title: text.applied, state: 'done', who: found.id ? `${words.you} · ${digits(found.id)}` : words.you, when: day(found.from) },
    ...rungs.map((each, index): TrackStep => ({
      title: say(each.name),
      n: index + 1,
      state: rungState(now, index),
      who:
        index === 0 ? (index < now.rung ? `${words.you} · ${text.no}` : format(words.workdays, { n: limit }))
        : index < now.rung ? `${words.you} · ${words.notSolved}`
        : index === 1 ? text.anyDay
        : index > now.rung || now.closed || now.sent === undefined ? limitOf(each.days!)
        : `${words.you} · ${words.haveFiled}`,
      // The call to 16445 is not a filing, so it has no entry of its own.
      when: index > 1 && index <= now.rung && sentAt[index - 1] ? day(sentAt[index - 1]) : undefined,
      body: (
        <>
          {index === now.rung && now.sent && each.days && !now.closed && <div className="py-2"><DayBar used={daysUsed(now.sent, Date.now())} limit={each.days} filed={now.sent} last={index > 0 ? dueOn(now.sent, each.days) : undefined} /></div>}
          {index === 2 && now.rung < 2 && !over && <span className="text-12 text-ink-2">{format(text.grsOpens, { date: day(opens(found.from)) })}</span>}
          {index > 0 && draftOf(index)}
        </>
      ),
    })),
    { title: text.received, state: now.closed ? 'done' : 'ahead', who: now.closed ? words.you : undefined, when: now.closed ? day(now.closedAt!) : undefined },
  ]

  const state =
    now.closed ? format(text.gotOn, { date: day(now.closedAt!) })
    : now.rung === 0 && !over ? (used > 0 ? format(t.track.day, { used, limit }) : format(text.within, { n: limit }))
    : now.rung === 0 ? text.over
    : text.notYet
  const next =
    now.closed ? words.solvedClosed
    : !rung ? words.allUsed
    : now.rung === 0 ? format(over ? text.lastWas : text.lastDay, { date: dueOn(found.from, limit) })
    : late ? words.replyLate
    : now.sent && rung.days ? format(words.replyDue, { date: dueOn(now.sent, rung.days) })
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
            <span className="min-w-0 flex-1 truncate text-ink-2">{next}</span>
            <span className="sr-only">{t.track.title}</span>
            <span className="text-ink-2"><Icon name="next" size={20} /></span>
          </span>
          <Bar parts={partsOf(rungs, now)} now={now.closed ? -1 : now.rung} label={format(t.track.step, { n: Math.min(now.rung + 1, rungs.length), all: rungs.length })} />
        </button>
        {!now.closed && (
          <div className="mt-1 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => add('solved')} className={small}>{text.got}</button>
            <button type="button" onClick={() => setTelling({ kinds: [], amount: '' })} className={small}>{t.board.report}</button>
          </div>
        )}
      </section>

      <main ref={box} className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 pt-3 pb-4">
        <div ref={log} role="log" className="flex flex-col gap-3">
          {rows.map(({ at, key, node }, index) => (
            <div key={key} className="flex flex-col gap-3">
              {(index === 0 || day(at) !== day(rows[index - 1].at)) && <p className="self-center rounded-tag bg-surface px-3 py-0.5 text-12 text-ink-2">{day(at)}</p>}
              {node}
            </div>
          ))}
        </div>
        <div ref={live} className="flex flex-col gap-3">
          {pending}
          {!found.own && !now.closed && now.rung === 0 && !over && !telling && <button type="button" onClick={() => store.set(moved(store.get(), Date.now()))} className={again}>{text.skipAhead}</button>}
          {/* The citizen's own application is not thrown away while it runs. */}
          {!telling && (!found.own || now.closed) && <button type="button" onClick={() => store.set(freshPassport(Date.now(), true))} className={again}>{t.bank.replay}</button>}
        </div>
      </main>

      <Composer hint={text.hint} example={text.example} onSend={send} />

      {whole && (
        <Sheet title={t.track.title} onClose={() => setWhole(false)}>
          <div className="flex flex-col gap-4 pt-1">
            <Source />
            <Track steps={steps} label={t.track.title} />
          </div>
        </Sheet>
      )}
    </>
  )
}

const again = 'min-h-11 cursor-pointer self-center px-4 text-14 font-semibold underline underline-offset-3'

// The two closing questions: satisfied, and whether anything went wrong.
function Closing() {
  const { t } = useLang()
  const found = usePassport()
  const before = [...new Set(found.told.map(({ kind }) => kind))]
  const [picked, setPicked] = useState<Kind[]>(before)
  const [paid, setPaid] = useState<Paid>()
  const now = progress(found)
  const words = t.case
  const open = !before.includes('money') || found.told.some(unsettled)
  const all: Kind[] = [...kinds, 'late']

  const act = (what: Act['what'], text?: string) => store.set({ ...store.get(), acts: [...store.get().acts, { what, at: Date.now(), text }], asked: what === 'reopened' ? undefined : store.get().asked })
  const done = () => store.set({ ...store.get(), asked: true, told: [...settled(store.get().told, paid), ...picked.filter((kind) => !before.includes(kind)).map((kind) => ({ kind, at: Date.now(), paid: kind === 'money' ? paid : undefined }))] })

  return (
    <>
      {!now.rated ? (
        <>
          <Theirs>{words.askRating}</Theirs>
          <div className="flex flex-wrap gap-2">
            {(['ok', 'mid', 'no'] as const).map((value) => <button key={value} type="button" onClick={() => act('rated', value)} className={chip}>{words.ratings[value]}</button>)}
            <button type="button" onClick={() => act('rated', 'skip')} className={chip}>{words.skip}</button>
          </div>
        </>
      ) : !found.asked ? (
        <section className={card}>
          <h2 className="font-heading text-18 font-bold">{t.passport.problem}</h2>
          <div className="flex flex-wrap gap-2">
            {all.map((kind) => (
              <button
                key={kind}
                type="button"
                aria-pressed={picked.includes(kind)}
                disabled={before.includes(kind)}
                onClick={() => setPicked(picked.includes(kind) ? picked.filter((one) => one !== kind) : [...picked, kind])}
                className={picked.includes(kind) ? chosen : chip}
              >
                {t.board.kinds[kind]}
              </button>
            ))}
          </div>
          {picked.includes('money') && open && <AskPaid atEnd value={paid} onChange={setPaid} />}
          <button type="button" onClick={done} className={filled}>{picked.length > 0 ? words.night.ok : t.passport.none}</button>
        </section>
      ) : (
        <>
          <Theirs>{t.passport.thanks}</Theirs>
          <a href="#/board/passport" className={filled}>{t.passport.officePage}</a>
        </>
      )}
      <button type="button" onClick={() => act('reopened')} className={`${chip} self-start font-semibold`}>{words.reopen}</button>
    </>
  )
}
