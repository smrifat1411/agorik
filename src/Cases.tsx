import type { ReactNode } from 'react'
import { isOver, news, reference, useBank } from './bank'
import { outcome, partsOf, progress, type Case } from './case'
import { SampleTag } from './Help'
import Icon from './Icon'
import { ladder, officeOf, passportRungs } from './ladder'
import { useLang, type Words } from './lang'
import { tracksIn } from './night'
import { useNightStatus, type Status } from './NightCase'
import { isOver as isPast, limit } from './passport'
import { useCases, useNight, usePassport } from './store'
import { Bar, Source } from './Track'
import { daysUsed, lastDay } from './workdays'

export const outcomeText = ({ case: text }: Words, found: Case) => (found.situation === 'ill' ? text.outcomesIll : found.service === 'health' ? text.outcomesHealth : text.outcomes)[outcome(found)]

export function useDue() {
  const { t, format, day } = useLang()
  return (from: number, days: number) => {
    const { at, about } = lastDay(from, days)
    return about ? format(t.case.about, { date: day(at) }) : day(at)
  }
}

export default function Cases() {
  const { t, format, clock, day, digits } = useLang()
  const dueOn = useDue()
  const bank = useBank()
  const cases = [...useCases(), useNight()].map((found) => ({ found, now: progress(found) }))
  const open = cases.filter(({ now }) => !now.closed).sort((a, b) => b.found.openedAt - a.found.openedAt)
  const closed = cases.filter(({ now }) => now.closed).sort((a, b) => b.now.closedAt! - a.now.closedAt!)

  const last = bank.came[bank.came.length - 1]
  const asks = last.what === 'done' && !bank.got
  const bankRow = (
    <Row
      key="bank"
      to="bank"
      title={t.bank.title}
      office={`${t.bank.name} · ${digits(reference)}`}
      source={<Source joined lastNews={clock(last.at)} />}
      parts={[1, ...news.map((_, index) => (index < bank.came.length ? 1 : 0)), isOver(bank) ? 1 : 0]}
      now={asks ? news.length + 1 : -1}
      status={
        isOver(bank) ? { icon: 'check', look: 'text-ok', say: t.bank.gotShort }
        : asks ? { icon: 'clock', look: 'font-semibold', say: t.bank.askShort }
        : bank.got === 'no' ? { icon: 'draft', look: 'font-semibold', say: t.case.nextStep }
        : { icon: 'clock', look: 'text-ink-2', say: `${t.bank.bank}: ${t.bank.news[last.what]}` }
      }
    />
  )

  const app = usePassport()
  const got = progress(app)
  const rung = passportRungs[got.rung]
  const counting = got.rung === 0 && !got.closed
  const over = isPast(app.from, Date.now())
  const asksPassport = counting && over
  const passportRow = (
    <Row
      key="passport"
      to="passport"
      title={t.home.passport}
      office={t.case.passportOffice}
      source={<Source />}
      parts={counting && !over ? [daysUsed(app.from, Date.now()) / limit] : partsOf(passportRungs, got)}
      now={got.closed ? -1 : got.rung}
      day={counting && !over ? format(t.home.day, { day: daysUsed(app.from, Date.now()), limit }) : undefined}
      status={
        got.closed ? { icon: 'check', look: 'text-ok', say: format(t.passport.gotOn, { date: day(got.closedAt!) }) }
        : asksPassport ? { icon: 'clock', look: 'font-semibold', say: `${t.passport.over} · ${t.passport.askGot}` }
        : !rung ? { icon: 'clock', look: 'font-semibold', say: t.case.allUsed }
        : counting && app.told.length > 0 ? { icon: 'board', look: 'text-ink-2', say: t.case.reported }
        : counting ? { icon: 'clock', look: 'text-ink-2', say: format(t.passport.lastDay, { date: dueOn(app.from, limit) }) }
        : got.sent && rung.days && Date.now() <= lastDay(got.sent, rung.days).at ? { icon: 'clock', look: 'text-ink-2', say: format(t.case.replyDue, { date: dueOn(got.sent, rung.days) }) }
        : { icon: 'draft', look: 'font-semibold', say: got.sent ? t.case.replyLate : t.case.nextStep }
      }
    />
  )

  return (
    <ul className="flex flex-col gap-3 pb-2">
      {asks && bankRow}
      {asksPassport && passportRow}
      {open.map(({ found }) => (found.situation === 'ill' ? <NightRow key={found.id} found={found} /> : <CaseRow key={found.id} found={found} />))}
      {!asks && !isOver(bank) && bankRow}
      {!asksPassport && !got.closed && passportRow}
      {isOver(bank) && bankRow}
      {got.closed && passportRow}
      {closed.map(({ found }) => (found.situation === 'ill' ? <NightRow key={found.id} found={found} /> : <CaseRow key={found.id} found={found} />))}
    </ul>
  )
}

type RowProps = { to: string; title: string; office: string; source: ReactNode; parts?: number[]; now: number; day?: string; status: Status | Status[] }

function Row({ to, title, office, source, parts, now, day, status }: RowProps) {
  const { t, format } = useLang()
  return (
    <li>
      <a href={`#/cases/${to}`} className="flex items-center gap-3 rounded-card border border-line py-4 pr-2 pl-4 active:bg-surface">
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex items-center gap-2">
            <strong className="min-w-0 flex-1 truncate font-heading text-18 font-bold">{title}</strong>
            <SampleTag />
          </span>
          <span className="truncate text-14 text-ink-2">{office}</span>
          {parts && (
            <span className="flex items-center gap-3 py-1 text-14">
              {day && <span className="shrink-0 font-semibold">{day}</span>}
              <Bar parts={parts} now={now} label={day ?? format(t.track.step, { n: now < 0 ? Math.max(1, parts.filter((part) => part === 1).length) : now + 1, all: parts.length })} />
            </span>
          )}
          {[status].flat().map(({ icon, look, say, parts, now = -1 }) => (
            <span key={say} className="flex flex-col gap-1">
              <span className={`flex items-center gap-2 text-14 ${look}`}><Icon name={icon} size={16} />{say}</span>
              {parts && <Bar parts={parts} now={now} />}
            </span>
          ))}
          {source}
        </span>
        <span className="text-ink-2"><Icon name="next" size={20} /></span>
      </a>
    </li>
  )
}

function CaseRow({ found }: { found: Case }) {
  const { t, format, say, day } = useLang()
  const dueOn = useDue()
  const text = t.case
  const now = progress(found)
  const { rungs } = ladder(found)
  const rung = rungs[now.rung]
  const late = now.sent && rung?.days ? Date.now() > lastDay(now.sent, rung.days).at : false

  const status: Status =
    now.closed === 'solved' ? { icon: 'check', look: 'text-ok', say: format(text.solvedOn, { date: day(now.closedAt!) }) }
    : now.closed ? { icon: 'close', look: 'text-ink-2', say: text.closed }
    : !rung ? { icon: 'clock', look: 'font-semibold', say: text.allUsed }
    : late ? { icon: 'draft', look: 'font-semibold', say: text.replyLate }
    : now.seen ? { icon: 'clock', look: 'text-ink-2', say: text.statuses[now.seen.text as keyof typeof text.statuses] }
    : now.sent && rung.days ? { icon: 'clock', look: 'text-ink-2', say: format(text.replyDue, { date: dueOn(now.sent, rung.days) }) }
    : now.sent ? { icon: 'clock', look: 'font-semibold', say: text.told }
    : now.rung > 0 ? { icon: 'draft', look: 'font-semibold', say: text.nextStep }
    : { icon: 'draft', look: 'font-semibold', say: format(text.canComplain, { outcome: outcomeText(t, found) }) }

  return (
    <Row
      to={String(found.id)}
      title={text.services[found.service]}
      office={say(officeOf(found))}
      source={<Source />}
      parts={partsOf(rungs, now)}
      now={now.closed ? -1 : now.rung}
      status={status}
    />
  )
}

function NightRow({ found }: { found: Case }) {
  const { t } = useLang()
  const status = useNightStatus()
  const { night } = t.case
  const tracks = found.story?.asked === 'all' ? tracksIn(found) : []

  return (
    <Row
      to={String(found.id)}
      title={t.case.services.ill}
      office={(tracks.length > 0 ? tracks : (['thana', 'hospital'] as const)).map((id) => night.offices[id]).join(' · ')}
      source={<Source />}
      now={-1}
      status={status(found)}
    />
  )
}
