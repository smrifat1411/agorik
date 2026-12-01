import { useEffect, useId, useState, type FormEvent, type ReactNode } from 'react'
import { added, amountIn, kinds, ledger, officeById, offices, proofs, reportsOf, type Kind, type Office, type Proof, type Report } from './reports'
import { SampleTag } from './Help'
import { useOnline } from './hooks'
import Icon from './Icon'
import type { icons } from './icons'
import { useLang } from './lang'
import { Sheet } from './Modal'
import { reports as store, useReports } from './store'
import { Source } from './Track'
import { chip, filled, outlined } from './ui'

// One colour for each kind of wrong, the same in the list and in the office's figures.
const look: Record<Kind, [icon: keyof typeof icons, tile: string]> = {
  money: ['pay', 'bg-danger-soft text-danger'],
  papers: ['draft', 'bg-track text-ink'],
  late: ['clock', 'bg-marigold-soft text-ink'],
  known: ['addPerson', 'bg-track text-ink'],
  reject: ['close', 'bg-danger-soft text-danger'],
  flate: ['clock', 'bg-marigold-soft text-ink'],
  never: ['warn', 'bg-danger-soft text-danger'],
}

const rowLook: Record<string, [number: string, bar: string]> = {
  money: ['text-danger', 'bg-danger'],
  reject: ['text-danger', 'bg-danger'],
  never: ['text-danger', 'bg-danger'],
  noreply: ['text-danger', 'bg-danger'],
  late: ['', 'bg-marigold'],
  flate: ['', 'bg-marigold'],
  ontime: ['text-ok', 'bg-ok'],
  came: ['text-ok', 'bg-ok'],
  satisfied: ['text-ok', 'bg-ok'],
}

const proofLook: Record<Proof, [tag: string, dot: string]> = {
  record: ['bg-ok text-white', 'bg-ok'],
  application: ['bg-ok-soft text-ok', 'bg-ok/50'],
  seen: ['bg-track text-ink-2', 'bg-faint'],
}
const strongest = [...proofs].reverse()

const heading = 'font-heading text-18 font-bold'
const link = 'min-h-11 cursor-pointer self-start text-14 font-semibold underline underline-offset-3'

// The browser's own popover: a tap opens it, a tap outside or Esc closes it.
function Tip({ title, text, label, className, children }: { title?: string; text: string; label?: string; className?: string; children: ReactNode }) {
  const id = useId()
  return (
    <>
      <button type="button" popoverTarget={id} aria-label={label} className={`flex min-h-11 shrink-0 cursor-pointer items-center ${className ?? ''}`}>{children}</button>
      <span
        id={id}
        popover="auto"
        className="m-auto max-w-64 rounded-field bg-ink px-3 py-2 text-12 font-normal text-white [position-area:bottom] [position-try-fallbacks:flip-block] supports-[position-area:bottom]:inset-auto supports-[position-area:bottom]:mx-4 supports-[position-area:bottom]:my-0"
      >
        {title && <strong className="block pb-1 font-semibold">{title}</strong>}
        {text}
      </span>
    </>
  )
}

function Info({ of, text }: { of: string; text: string }) {
  const { t } = useLang()
  return <Tip text={text} label={`${of}: ${t.board.about}`} className="-my-3 -ml-2 w-11 justify-center text-ink-2"><Icon name="info" size={16} /></Tip>
}

function Trend({ n }: { n: number }) {
  const { t, format } = useLang()
  return <span className="flex shrink-0 items-center gap-1 rounded-tag bg-ok-soft px-2 py-0.5 text-12 font-semibold text-ok"><Icon name="down" size={16} />{format(t.board.before, { n })}</span>
}

function Share({ n }: { n: number }) {
  return (
    <span aria-hidden="true" className="flex h-1.5 gap-0.5 overflow-hidden rounded-full">
      <span className="bg-danger" style={{ width: `${n}%` }} />
      <span className="flex-1 bg-ok" />
    </span>
  )
}

export default function Board({ office }: { office?: Office }) {
  const { t } = useLang()
  const online = useOnline()
  const mine = useReports()
  const [open, setOpen] = useState<'report' | 'how'>()
  const waiting = mine.some(({ state }) => state === 'checking')
  const left = offices.filter(({ id }) => !mine.some((report) => report.office === id))
  const reported = office ? !left.includes(office) : left.length === 0

  // Sample check on a timer, while the phone is online. No person and no server is asked.
  useEffect(() => {
    if (!online || !waiting) return
    const timer = setTimeout(() => store.set(store.get().map((report) => ({ ...report, state: 'up' }))), 6000)
    return () => clearTimeout(timer)
  }, [online, waiting, mine])

  return (
    <div className="flex min-h-full flex-col gap-4">
      {office ? <OfficePage office={office} onHow={() => setOpen('how')} /> : <List onHow={() => setOpen('how')} />}
      <p className="mt-auto text-12 text-ink-2">{t.board.notAcc}</p>
      <div className="sticky -bottom-2 -mx-4 bg-white px-4 py-2">
        {reported
          ? <button type="button" onClick={() => store.set(office ? mine.filter((report) => report.office !== office.id) : [])} className={outlined}>{t.board.again}</button>
          : <button type="button" onClick={() => setOpen('report')} className={filled}>{office ? t.board.same : t.board.report}</button>}
      </div>
      {open === 'report' && <ReportSheet office={office} onClose={() => setOpen(undefined)} />}
      {open === 'how' && <How onClose={() => setOpen(undefined)} />}
    </div>
  )
}

function List({ onHow }: { onHow: () => void }) {
  const { t, format, say } = useLang()
  const mine = useReports()
  const [view, setView] = useState<'recent' | 'byOffice'>('recent')
  return (
    <>
      <div role="group" aria-label={t.tabs.board} className="flex rounded-field bg-surface p-1">
        {(['recent', 'byOffice'] as const).map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={view === name}
            onClick={() => setView(name)}
            className={`min-h-11 flex-1 cursor-pointer rounded-tag px-4 text-14 font-semibold ${view === name ? 'bg-white text-ink' : 'text-ink-2'}`}
          >
            {t.board[name]}
          </button>
        ))}
      </div>
      {view === 'recent' && <Ledger reports={ledger(mine)} onHow={onHow} />}
      {view === 'byOffice' && <ul className="flex flex-col gap-3">
        {offices.map((office) => (
          <li key={office.id}>
            <a href={`#/board/${office.id}`} className="flex flex-col gap-2 rounded-card border border-line p-4 active:bg-surface">
              <span className="flex items-center gap-2">
                <strong className="min-w-0 flex-1 truncate font-heading text-18 font-bold">{say(office.name)}</strong>
                <SampleTag />
              </span>
              <span className="flex items-center justify-between gap-2 text-12 text-ink-2">
                <span className="truncate py-0.5 leading-normal">{say(office.kind)}</span>
                {office.join === 'live' && <Source joined />}
              </span>
              {office.rate ? (
                <>
                  <Share n={office.rate.n} />
                  <span className="flex items-center justify-between gap-2 text-14">
                    <span><strong className="font-semibold text-danger">{format('{n}', { n: office.rate.n })}</strong> {say(office.rate.text)}</span>
                    {office.rate.before && <Trend n={office.rate.before} />}
                  </span>
                </>
              ) : <span className="text-14 text-ink-2">{t.board.few}</span>}
            </a>
          </li>
        ))}
      </ul>}
    </>
  )
}

function OfficePage({ office, onHow }: { office: Office; onHow: () => void }) {
  const { t, format, say } = useLang()
  const mine = useReports()
  const [all, setAll] = useState(false)
  const words = t.board
  const most = Math.max(...office.rows.map(({ n }) => n))

  return (
    <>
      <div className="flex flex-col items-start gap-1 text-14 text-ink-2">
        <p className="flex items-center gap-2">{say(office.kind)}<SampleTag /></p>
        <div className="flex items-center">
          {office.join === 'live' ? <Source joined /> : <p>{words.join[office.join]}</p>}
          <Info of={words.join[office.join]} text={words.joinText[office.join]} />
        </div>
      </div>

      <section className="flex flex-col gap-2 rounded-card bg-surface p-4">
        {office.rate ? (
          <>
            <p className="flex items-center gap-2">
              <strong className="font-heading text-28 font-bold text-danger">{format('{n}', { n: office.rate.n })}</strong>
              <span className="text-14 font-semibold">{say(office.rate.text)}</span>
            </p>
            <Share n={office.rate.n} />
            <p className="flex items-center justify-between gap-2 text-12 text-ink-2">
              {office.sub && say(office.sub)}
              {office.rate.before && (
                <Tip text={format(words.trend, { before: office.rate.before, now: office.rate.n })} className="-my-3"><Trend n={office.rate.before} /></Tip>
              )}
            </p>
            {office.good && <p className="flex items-center gap-2 text-14 text-ok"><Icon name="check" size={16} />{say(office.good)}</p>}
          </>
        ) : (
          <>
            <p className="font-semibold">{words.few}</p>
            <p className="text-12 text-ink-2">{words.fewWhy}</p>
          </>
        )}
      </section>

      {office.rows.length > 0 && (
        <ul className="flex flex-col gap-4">
          {(all ? office.rows : office.rows.slice(0, 3)).map(({ id, n, unit, label, note, how }) => (
            <li key={id} className="flex flex-col gap-1">
              <span className="flex items-center text-14">
                {say(label)}
                {how && <Info of={say(label)} text={say(how)} />}
                <strong className={`ml-auto shrink-0 font-semibold ${rowLook[id]?.[0] ?? ''}`}>{format('{n}', { n: n + added(office.id, id, mine) })}{say(unit)}</strong>
              </span>
              <span aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-track">
                <span className={`block h-full rounded-full ${rowLook[id]?.[1] ?? 'bg-faint'}`} style={{ width: `${Math.max(4, (n / most) * 100)}%` }} />
              </span>
              {note && <span className="text-12 text-ink-2">{say(note)}</span>}
            </li>
          ))}
        </ul>
      )}
      {office.rows.length > 3 && <button type="button" onClick={() => setAll(!all)} className={link}>{all ? words.less : words.allRows}</button>}

      <Ledger reports={reportsOf(office.id, mine)} office={office} onHow={onHow} />

      {office.stories.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className={`flex items-center gap-2 ${heading}`}>{words.stories}<SampleTag /></h2>
          {office.stories.map((story) => (
            <article key={story.text[1]} className="flex flex-col gap-2 rounded-card border border-line p-4">
              <p className="flex items-center justify-between gap-2 text-12 text-ink-2">
                <span className="truncate py-0.5 leading-normal">{words.one} · {say(story.when)}</span>
                <ProofTag proof={story.proof} />
              </p>
              <p className="text-14">{say(story.text)}</p>
              <div className="flex flex-col gap-1 rounded-field bg-surface p-3 text-14">
                {story.reply ? (
                  <>
                    <strong className="text-12 font-semibold text-ink-2">{format(words.reply, { n: story.hours ?? 0 })}</strong>
                    <p>{say(story.reply)}</p>
                  </>
                ) : <p className="text-12 font-semibold text-ink-2">{words.noReply}</p>}
              </div>
            </article>
          ))}
          <p className="text-12 text-ink-2">{words.made}</p>
        </section>
      )}
    </>
  )
}

function ProofTag({ proof }: { proof: Proof }) {
  const { t } = useLang()
  return (
    <Tip title={t.board.proofs[proof]} text={t.board.proofText[proof]} className="-my-3">
      <span className={`flex items-center gap-1 rounded-tag px-2 py-0.5 text-12 font-semibold ${proofLook[proof][0]}`}>
        {proof === 'record' && <Icon name="verified" size={16} />}
        {t.board.short[proof]}
      </span>
    </Tip>
  )
}

// Without an office it holds every office's reports, and each row opens that office's page.
function Ledger({ reports, office, onHow }: { reports: Report[]; office?: Office; onHow: () => void }) {
  const { t, format, say, day } = useLang()
  const online = useOnline()
  const mine = useReports()
  const [all, setAll] = useState(false)
  const [only, setOnly] = useState<Proof>()
  const words = t.board
  const first = office ? 3 : 5
  const shown = reports.filter(({ proof }) => !only || proof === only)
  const held = mine.filter((report) => report.state === 'checking' && (!office || report.office === office.id))
  const count = (proof?: Proof) => (proof ? reports.filter((report) => report.proof === proof) : reports).length
  const meta = (report: { office: string; on: string }) => (office ? day(report.on) : `${day(report.on)} · ${say(officeById(report.office)!.name)}`)
  const href = (report: { office: string }) => (office ? undefined : `#/board/${report.office}`)

  return (
    <section className="flex flex-col">
      <div className="flex items-center gap-2">
        {office ? <h2 className={heading}>{words.here}</h2> : <h2 className="text-14 text-ink-2">{format(words.count, { n: count() })}</h2>}
        <SampleTag />
        <button type="button" aria-label={words.how} onClick={onHow} className="-my-2 -mr-3 ml-auto flex size-11 cursor-pointer items-center justify-center text-ink-2"><Icon name="info" size={20} /></button>
      </div>
      {!office && (
        <>
          <span aria-hidden="true" className="mt-2 flex h-1.5 gap-0.5 overflow-hidden rounded-full">
            {strongest.map((proof) => <span key={proof} className={proofLook[proof][1]} style={{ flexGrow: count(proof) }} />)}
          </span>
          <div role="group" aria-label={words.filter} className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
            {[undefined, ...strongest].map((proof) => (
              <button key={proof ?? 'all'} type="button" aria-pressed={only === proof} onClick={() => setOnly(proof)} className="flex min-h-11 shrink-0 cursor-pointer items-center">
                <span className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-12 ${only === proof ? 'border-ink bg-ink text-white' : 'border-line'}`}>
                  {proof && <span className={`size-2 rounded-full ${proofLook[proof][1]}`} />}
                  {proof ? words.short[proof] : words.all}
                  <span className="font-semibold">{format('{n}', { n: count(proof) })}</span>
                </span>
              </button>
            ))}
          </div>
        </>
      )}
      <ul aria-live="polite" className="flex flex-col divide-y divide-line">
        {held.map((report) => (
          <ReportRow key={report.office} report={report} own meta={meta(report)} href={href(report)}>
            <Tip text={words.checkingText} className="-my-3">
              <span className="flex items-center gap-1 rounded-tag bg-marigold-soft px-2 py-0.5 text-12 font-semibold"><Icon name="clock" size={16} />{online ? words.checking : words.waitsNet}</span>
            </Tip>
          </ReportRow>
        ))}
        {(all ? shown : shown.slice(0, first)).map((report, index) => (
          <ReportRow key={index} report={report} own={report.own} meta={meta(report)} href={href(report)}><ProofTag proof={report.proof} /></ReportRow>
        ))}
      </ul>
      {shown.length > first && <button type="button" onClick={() => setAll(!all)} className={link}>{all ? words.less : words.allReports}</button>}
    </section>
  )
}

type RowProps = { report: Omit<Report, 'proof'>; own?: boolean; meta: string; href?: string; children: ReactNode }

function ReportRow({ report, own, meta, href, children }: RowProps) {
  const { t, format } = useLang()
  const [icon, tile] = look[report.kind]
  const title = t.board.kinds[report.kind]
  return (
    <li className="relative flex items-center gap-3 py-3">
      <span className={`flex size-9 shrink-0 items-center justify-center rounded-field ${tile}`}><Icon name={icon} size={20} /></span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-center gap-2">
          <strong className="truncate text-14 font-semibold">{href ? <a href={href} className="after:absolute after:inset-0">{title}</a> : title}</strong>
          {own && <span className="shrink-0 rounded-tag bg-marigold px-2 text-12 font-semibold">{t.board.mine}</span>}
          {report.amount && <strong className="ml-auto shrink-0 text-14 font-semibold">{format(t.board.taka, { n: report.amount })}</strong>}
        </span>
        <span className="flex items-center justify-between gap-2 text-12 text-ink-2">
          <span className="truncate py-0.5 leading-normal">{meta}</span>
          <span className="relative shrink-0">{children}</span>
        </span>
      </span>
    </li>
  )
}

function How({ onClose }: { onClose: () => void }) {
  const { t, format } = useLang()
  return (
    <Sheet title={t.board.how} onClose={onClose}>
      <ol className="flex flex-col gap-4">
        {t.board.steps.map(({ title, text }, index) => (
          <li key={title} className="flex gap-3">
            <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-full bg-ink text-14 font-bold text-white">{format('{n}', { n: index + 1 })}</span>
            <span className="flex flex-col text-14"><strong className="font-semibold">{title}</strong><span className="text-ink-2">{text}</span></span>
          </li>
        ))}
      </ol>
      <p className="pt-4 text-12 text-ink-2">{t.board.howNote}</p>
    </Sheet>
  )
}

function ReportSheet({ office: from, onClose }: { office?: Office; onClose: () => void }) {
  const { t, say } = useLang()
  const words = t.board
  const [office, setOffice] = useState(from)
  const [kind, setKind] = useState<Kind>()
  const today = new Date().toLocaleDateString('en-CA')
  const [on, setOn] = useState(today)
  const [amount, setAmount] = useState('')
  const field = 'h-12 w-full rounded-field border border-field bg-white px-3 font-normal'
  const mine = useReports()

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!office || !kind) return
    store.set([{ office: office.id, kind, on, amount: kind === 'money' ? amountIn(amount) : undefined, state: 'checking' }, ...mine])
    onClose()
  }

  return (
    <Sheet title={from ? words.same : words.report} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        {from ? <p className="text-14 text-ink-2">{say(from.name)} · {say(from.service)}</p> : (
          <div role="group" aria-label={words.which} className="flex flex-col gap-2">
            <span className="text-14 font-semibold">{words.which}</span>
            <div className="flex flex-wrap gap-2">
              {offices.filter(({ id }) => !mine.some((report) => report.office === id)).map((found) => (
                <button key={found.id} type="button" aria-pressed={office === found} onClick={() => { setOffice(found); setKind(undefined) }} className={office === found ? chosen : chip}>{say(found.name)}</button>
              ))}
            </div>
          </div>
        )}
        {office && (
          <div role="group" aria-label={words.what} className="flex flex-col gap-2">
            <span className="text-14 font-semibold">{words.what}</span>
            <div className="flex flex-wrap gap-2">
              {kinds.filter((found) => office.kinds.includes(found)).map((found) => (
                <button key={found} type="button" aria-pressed={kind === found} onClick={() => setKind(found)} className={kind === found ? chosen : chip}>{words.kinds[found]}</button>
              ))}
            </div>
          </div>
        )}
        <div className="flex gap-3">
          <label className="flex min-w-0 flex-1 flex-col gap-2 text-14 font-semibold">{words.when}
            <input type="date" name="on" required max={today} value={on} onChange={(event) => setOn(event.target.value)} className={`${field} text-16`} />
          </label>
          {kind === 'money' && (
            <label className="flex min-w-0 flex-1 flex-col gap-2 text-14 font-semibold">{words.amount}
              <input name="amount" inputMode="numeric" autoComplete="off" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="৳" className={`${field} text-16`} />
            </label>
          )}
        </div>
        <p className="text-12 text-ink-2">{office?.join === 'live' ? words.noteLive : words.note}</p>
        <button type="submit" disabled={!office || !kind} className={office && kind ? filled : `${filled} cursor-not-allowed opacity-40`}>{words.submit}</button>
      </form>
    </Sheet>
  )
}

const chosen = 'min-h-11 cursor-pointer rounded-full border border-ink bg-ink px-4 text-14 text-white'
