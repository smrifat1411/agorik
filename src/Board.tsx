import { useEffect, useId, useState, type FormEvent, type ReactNode } from 'react'
import { added, amountIn, answers, areas, bands, choices, fits, kinds, ledger, named, officeById, officeFits, offices, proofs, reportsOf, sortOf, type Filter, type Kind, type Office, type Paid, type Proof, type Report } from './reports'
import { SampleTag } from './Help'
import { useOnline } from './hooks'
import Icon from './Icon'
import type { icons } from './icons'
import { useLang } from './lang'
import { Sheet } from './Modal'
import { reports as store, useReports } from './store'
import { Source } from './Track'
import { chip, chosen, filled, outlined, plain } from './ui'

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
  const waiting = mine.some(({ state, kept }) => state === 'checking' && !kept)
  const left = offices.filter(({ id }) => !mine.some((report) => report.office === id && !report.kept))
  const reported = office ? !left.includes(office) : left.length === 0

  // Sample check on a timer, while the phone is online. No person and no server is asked.
  useEffect(() => {
    if (!online || !waiting) return
    const timer = setTimeout(() => store.set(store.get().map((report) => ({ ...report, state: 'up' }))), 6000)
    return () => clearTimeout(timer)
  }, [online, waiting])

  return (
    <div className="flex min-h-full flex-col gap-4">
      {office ? <OfficePage office={office} onHow={() => setOpen('how')} /> : <List onHow={() => setOpen('how')} />}
      <p className="mt-auto text-12 text-ink-2">{t.board.notAcc}</p>
      <div className="sticky -bottom-2 -mx-4 bg-white px-4 py-2">
        {reported
          ? <button type="button" onClick={() => store.set(office ? store.get().filter((report) => report.office !== office.id) : [])} className={outlined}>{t.board.again}</button>
          : <button type="button" onClick={() => setOpen('report')} className={filled}>{office ? t.board.same : t.board.report}</button>}
      </div>
      {open === 'report' && <ReportSheet office={office} onClose={() => setOpen(undefined)} />}
      {open === 'how' && <How onClose={() => setOpen(undefined)} />}
    </div>
  )
}

const orders = { recent: ['new', 'most'], byOffice: ['worst', 'best'] } as const
type View = { name: keyof typeof orders; query: string; filter: Filter; order: { recent: 'new' | 'most'; byOffice: 'worst' | 'best' } }

// Kept while the app is open, so coming back from an office finds the same list.
let last: View = { name: 'recent', query: '', filter: {}, order: { recent: 'new', byOffice: 'worst' } }

const groups = { recent: ['area', 'sort', 'kind', 'paid', 'band', 'days'], byOffice: ['area', 'sort'] } as const

// What one choice of a filter is called.
function useChoiceName() {
  const { t, say, format } = useLang()
  const words = t.board
  return (key: keyof Filter, filter: Filter) => {
    if (key === 'area') return say(areas[filter.area!])
    if (key === 'sort') return say(sortOf(offices.find((office) => sortOf(office)[1] === filter.sort)!))
    if (key === 'kind') return words.kinds[filter.kind!]
    if (key === 'paid') return words.paidThey[filter.paid!]
    if (key === 'days') return format(words.lastDays, { n: filter.days! })
    const at = bands.indexOf(filter.band!)
    const least = bands[at - 1]
    return at === 0 ? format(words.upTo, { most: bands[0] }) : at === bands.length - 1 ? format(words.over, { least }) : format(words.between, { least: least + 1, most: bands[at] })
  }
}

function List({ onHow }: { onHow: () => void }) {
  const { t, format, say } = useLang()
  const mine = useReports()
  const words = t.board
  const [view, setView] = useState(last)
  const [open, setOpen] = useState(false)
  const nameOf = useChoiceName()
  const { name, query, filter, order } = view
  const change = (next: Partial<View>) => setView((last = { ...view, ...next }))
  const today = new Date().toLocaleDateString('en-CA')
  const keeps = (report: Report, by = filter) => fits(report, by, today) && named(officeById(report.office)!, query)

  const reports = ledger(mine)
  const counted = (by: Filter) => name === 'recent' ? reports.filter((report) => keeps(report, by)).length : offices.filter((office) => officeFits(office, by) && named(office, query)).length
  const on = groups[name].filter((key) => filter[key] !== undefined)
  const without = (key: keyof Filter) => change({ filter: { ...filter, [key]: undefined } })

  const shown = reports.filter((report) => keeps(report))
  if (order.recent === 'most') shown.sort((a, b) => (b.amount ?? 0) - (a.amount ?? 0))
  const rate = ({ rate }: Office) => rate ? (order.byOffice === 'worst' ? -rate.n : rate.n) : 101
  const found = offices.filter((office) => officeFits(office, filter) && named(office, query)).sort((a, b) => rate(a) - rate(b))
  const none = name === 'recent' ? shown.length === 0 : found.length === 0

  return (
    <>
      <div role="group" aria-label={t.tabs.board} className="flex rounded-field bg-surface p-1">
        {(['recent', 'byOffice'] as const).map((one) => (
          <button
            key={one}
            type="button"
            aria-pressed={name === one}
            onClick={() => change({ name: one })}
            className={`min-h-11 flex-1 cursor-pointer rounded-tag px-4 text-14 font-semibold ${name === one ? 'bg-white text-ink' : 'text-ink-2'}`}
          >
            {words[one]}
          </button>
        ))}
      </div>
      <div className="flex flex-col gap-1">
        <div className="flex gap-2">
          <div className="flex h-12 min-w-0 flex-1 items-center gap-2 rounded-full bg-surface pr-1 pl-4 focus-within:ring-1 focus-within:ring-ink">
            <span className="text-ink-2"><Icon name="search" size={20} /></span>
            <input
              name="office"
              aria-label={words.find}
              placeholder={words.findHint}
              autoComplete="off"
              enterKeyHint="search"
              value={query}
              onChange={(event) => change({ query: event.target.value })}
              className="h-11 min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink-2"
            />
            {query && (
              <button type="button" aria-label={t.list.clear} onClick={() => change({ query: '' })} className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-2">
                <Icon name="close" size={20} />
              </button>
            )}
          </div>
          <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className={`flex h-12 shrink-0 cursor-pointer items-center gap-2 rounded-full border px-4 text-14 font-semibold ${on.length > 0 ? 'border-ink' : 'border-line'}`}>
            <Icon name="tune" size={20} />
            {words.filters}
            {on.length > 0 && <span className="rounded-full bg-ink px-2 text-12 text-white">{format('{n}', { n: on.length })}</span>}
          </button>
        </div>
        {on.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-2">
            {on.map((key) => (
              <button key={key} type="button" aria-label={format(words.remove, { name: nameOf(key, filter) })} onClick={() => without(key)} className="flex min-h-11 cursor-pointer items-center">
                <span className="flex items-center gap-1 rounded-full bg-track py-1 pr-2 pl-3 text-12 font-semibold">{nameOf(key, filter)}<Icon name="close" size={16} /></span>
              </button>
            ))}
            {on.length > 1 && <button type="button" onClick={() => change({ filter: {} })} className="min-h-11 cursor-pointer px-1 text-12 font-semibold underline underline-offset-3">{words.clearAll}</button>}
          </div>
        )}
      </div>

      <p role="status" className={none ? 'text-ink-2' : 'sr-only'}>{none ? words.nothing : format(name === 'recent' ? words.count : words.countOffices, { n: counted(filter) })}</p>
      {none && <button type="button" onClick={() => change({ filter: {}, query: '' })} className={outlined}>{words.clearAll}</button>}
      {name === 'recent' && <div className={none ? 'hidden' : ''}><Ledger reports={shown} keeps={keeps} onHow={onHow} /></div>}
      {name === 'byOffice' && <ul className="flex flex-col gap-3">
        {found.map((office) => (
          <li key={office.id}>
            <a href={`#/board/${office.id}`} className="flex flex-col gap-2 rounded-card border border-line p-4 active:bg-surface">
              <span className="flex items-center gap-2">
                <strong className="min-w-0 flex-1 truncate font-heading text-18 font-bold">{say(office.name)}</strong>
                <SampleTag />
              </span>
              <span className="flex items-center justify-between gap-2 text-12 text-ink-2">
                <span className="truncate py-0.5 leading-normal">{say(office.kind)} · {say(areas[office.area])}</span>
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
              ) : <span className="text-14 text-ink-2">{words.few}</span>}
            </a>
          </li>
        ))}
      </ul>}

      {open && (
        <Sheet title={words.filters} onClose={() => setOpen(false)}>
          <div className="flex flex-col gap-4">
            {groups[name].map((key) => {
              const all = choices(key, filter, counted)
              return all.length > 0 && (
                <Choices key={key} label={words[key]}>
                  {all.map(({ value, n }) => (
                    <button key={value} type="button" aria-pressed={filter[key] === value} onClick={() => change({ filter: { ...filter, [key]: filter[key] === value ? undefined : value } })} className={filter[key] === value ? chosen : chip}>
                      {nameOf(key, { [key]: value })} <span className={`font-semibold ${filter[key] === value ? '' : 'text-ink-2'}`}>{format('{n}', { n })}</span>
                    </button>
                  ))}
                </Choices>
              )
            })}
            <Choices label={words.order}>
              {orders[name].map((one) => (
                <button key={one} type="button" aria-pressed={order[name] === one} onClick={() => change({ order: { ...order, [name]: one } })} className={order[name] === one ? chosen : chip}>{words.orders[one]}</button>
              ))}
            </Choices>
            <div className="sticky -bottom-4 -mx-4 -mb-4 flex gap-2 bg-white px-4 pt-2 pb-4">
              {on.length > 0 && <button type="button" onClick={() => change({ filter: {} })} className={`${plain} w-auto! shrink-0`}>{words.clearAll}</button>}
              <button type="button" onClick={() => setOpen(false)} className={filled}>{format(name === 'recent' ? words.show : words.showOffices, { n: counted(filter) })}</button>
            </div>
          </div>
        </Sheet>
      )}
    </>
  )
}

function Choices({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-2">
      <span className="text-14 font-semibold">{label}</span>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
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
function Ledger({ reports, office, keeps = () => true, onHow }: { reports: Report[]; office?: Office; keeps?: (report: Report) => boolean; onHow: () => void }) {
  const { t, format, say, day } = useLang()
  const online = useOnline()
  const mine = useReports()
  const [all, setAll] = useState(false)
  const [only, setOnly] = useState<Proof>()
  const words = t.board
  const first = office ? 3 : 5
  const shown = reports.filter(({ proof }) => !only || proof === only)
  const held = mine.filter((report) => report.state === 'checking' && (!office || report.office === office.id) && keeps({ ...report, proof: 'seen' }))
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
            {strongest.filter((proof) => count(proof) > 0).map((proof) => <span key={proof} className={proofLook[proof][1]} style={{ flexGrow: count(proof) }} />)}
          </span>
          <div role="group" aria-label={words.filter} className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
            {[undefined, ...strongest].filter((proof) => !proof || proof === only || count(proof) > 0).map((proof) => (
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
        {held.map((report, index) => (
          <ReportRow key={`held${index}`} report={report} own meta={meta(report)} href={href(report)}>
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
  const title = report.paid === 'yes' ? t.board.paidRow : report.paid === 'no' ? t.board.refusedRow : t.board.kinds[report.kind]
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

// Never a must. At the end only a yes or a no is left.
export function AskPaid({ value, atEnd, onChange }: { value?: Paid; atEnd?: boolean; onChange: (paid?: Paid) => void }) {
  const { t } = useLang()
  return (
    <Choices label={t.board.paid}>
      {answers.filter((one) => !atEnd || one !== 'later').map((one) => (
        <button key={one} type="button" aria-pressed={value === one} onClick={() => onChange(value === one ? undefined : one)} className={value === one ? chosen : chip}>{t.board.paidMine[one]}</button>
      ))}
    </Choices>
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
  const [paid, setPaid] = useState<Paid>()
  const field = 'h-12 w-full rounded-field border border-field bg-white px-3 font-normal'
  const mine = useReports()

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!office || !kind) return
    store.set([{ office: office.id, kind, on, amount: kind === 'money' ? amountIn(amount) : undefined, paid: kind === 'money' ? paid : undefined, state: 'checking' }, ...store.get()])
    onClose()
  }

  return (
    <Sheet title={from ? words.same : words.report} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        {from ? <p className="text-14 text-ink-2">{say(from.name)} · {say(from.service)}</p> : (
          <div role="group" aria-label={words.which} className="flex flex-col gap-2">
            <span className="text-14 font-semibold">{words.which}</span>
            <div className="flex flex-wrap gap-2">
              {offices.filter(({ id }) => !mine.some((report) => report.office === id && !report.kept)).map((found) => (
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
        {kind === 'money' && <AskPaid value={paid} onChange={setPaid} />}
        <p className="text-12 text-ink-2">{office?.join === 'live' ? words.noteLive : words.note}</p>
        <button type="submit" disabled={!office || !kind} className={office && kind ? filled : `${filled} cursor-not-allowed opacity-40`}>{words.submit}</button>
      </form>
    </Sheet>
  )
}
