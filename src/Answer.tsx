import { useLayoutEffect, useRef, useState } from 'react'
import { chipFor, routeOf, services, understand, type Action } from './answers'
import Applied from './Applied'
import { Mine, Theirs } from './CaseChat'
import { checkDraft, checksOf, papers } from './check'
import Composer from './Composer'
import { SampleTag } from './Help'
import { useCopy, useOnline } from './hooks'
import Icon from './Icon'
import { useLang } from './lang'
import type { Text } from './numbers'
import { answerOf, listed, rowNamed, rows } from './services'
import { Track } from './Track'
import { card, chip, filled, outlined } from './ui'

// said: what its card checks against the rule. A chip after a card starts with nothing said.
type Choice = { label: string; id: string; said?: string }

const looks = {
  off: ['bg-danger-soft text-danger', 'bg-surface'],
  some: ['bg-surface', 'bg-marigold-soft'],
  ok: ['bg-surface', 'bg-ok-soft text-ok'],
  plain: ['bg-surface', 'bg-surface'],
}

// A named service of an office, for the trouble cards that fit any work.
const officeWork = (question: string) => rows.find(({ id, answer }) => answer?.next.includes('otherExtra') && listed(question).includes(id))

export default function Answer({ question, onAsk }: { question: string; onAsk: (question: string) => void }) {
  const { t, say } = useLang()
  const online = useOnline()
  // The answer does not change under the reader when the connection does.
  const [cameOnline] = useState(online)
  const [picked, setPicked] = useState<Choice[]>([])
  const box = useRef<HTMLElement>(null)
  const last = useRef<HTMLDivElement>(null)
  const words = t.answer
  const named = rowNamed(question)
  const { ids: known, trouble } = understand(question)
  const ids: string[] = named ? [named.id] : known.length > 0 ? known : !trouble ? listed(question) : officeWork(question) ? [`other${trouble}`] : []

  useLayoutEffect(() => {
    if (picked.length > 0 && box.current && last.current) box.current.scrollTop = last.current.offsetTop - box.current.offsetTop - 12
  }, [picked.length])

  function ask(said: string) {
    const to = routeOf(said)
    onAsk(said)
    if (to !== '#/answer') location.hash = to
  }

  const choices: Choice[] =
    ids.length > 0 ? [...ids.map((id) => ({ id, label: say(answerOf(id).title) })), { id: 'unknown', label: words.none }].map((choice) => ({ ...choice, said: question }))
    : trouble ? (['passport', 'land', 'other'] as const).map((name) => ({ id: `${name}${trouble}`, label: say(services[name]), said: question }))
    : []
  // Offline the list on the phone asks when it finds more than one; a single one can be refused.
  const sure: string | undefined = choices.length === 0 ? 'unknown' : ids.length === 1 || (ids.length > 0 && cameOnline) ? ids[0] : undefined
  const shown = [...(sure ? [sure] : []), ...picked.map(({ id }) => id)]
  const at = shown[shown.length - 1]
  const checked = at !== undefined && checksOf(at, picked.length > 0 ? picked[picked.length - 1].said ?? '' : question).length > 0
  // Papers are asked about, but not which one.
  const unnamed = at === 'passportCheck' && !checked
  const chips = at && at !== 'applied' ? answerOf(at).next.filter((to) => unnamed ? to === 'passportExtra' : !checked || typeof to !== 'string' || !to.endsWith('Check')) : []
  const pick = (choice: Choice) => setPicked([...picked, choice])

  return (
    <>
      <main ref={box} aria-live="polite" className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 pt-4 pb-4">
        {!question && (
          <>
            <Theirs>{words.empty}</Theirs>
            <div className="flex flex-wrap gap-2">
              {[t.home.example, ...t.home.chips].map((example) => <button key={example} type="button" onClick={() => ask(example)} className={chip}>{example}</button>)}
            </div>
          </>
        )}
        {question && (
          <>
            <Mine>{question}</Mine>
            {!sure && <Theirs>{ids.length > 0 || !trouble ? words.service : words.which[trouble]}</Theirs>}
            {!sure && picked.length === 0 && (
              <div className="flex flex-wrap gap-2">
                {choices.map((choice) => <button key={choice.id} type="button" onClick={() => pick(choice)} className={chip}>{choice.label}</button>)}
              </div>
            )}
            {sure && <Card id={sure} question={question} />}
            {picked.map(({ id, label, said = '' }, index) => (
              <div key={index} ref={index === picked.length - 1 ? last : undefined} className="flex flex-col gap-3">
                <Mine>{label}</Mine>
                {id === 'applied' ? <Applied /> : <Card id={id} question={said} />}
              </div>
            ))}
            {unnamed && <Theirs>{words.whichPaper}</Theirs>}
            <div className="flex flex-wrap gap-2 empty:hidden">
              {unnamed && papers.slice(0, 5).map(({ name }) => <button key={name[1]} type="button" onClick={() => pick({ id: 'passportCheck', label: say(name), said: `${name[0]} চাইছে` })} className={chip}>{say(name)}</button>)}
              {chips.map((to) => typeof to !== 'string'
                ? <a key={to.to} href={to.to} className={`flex items-center font-semibold ${chip}`}>{say(to.label)}</a>
                : !shown.includes(to) && <button key={to} type="button" onClick={() => pick({ id: to, label: say(chipFor[to]) })} className={chip}>{say(chipFor[to])}</button>)}
              {sure && sure !== 'unknown' && !named && !cameOnline && picked.length === 0 && <button type="button" onClick={() => pick({ id: 'unknown', label: words.none })} className={chip}>{words.none}</button>}
            </div>
            {shown.length > 0 && <p className="text-12 text-ink-2">{words.note}</p>}
          </>
        )}
      </main>

      <Composer hint={words.hint} example={t.home.example} onSend={ask} />
    </>
  )
}

const isOnline = ({ to }: Action) => to.startsWith('http')

const iconOf = ({ to }: Action) =>
  to.startsWith('tel:') ? 'call' : to.startsWith('sms:') ? 'sms' : to.startsWith('http') ? 'link' : to.startsWith('#/cases') ? 'cases' : to.startsWith('#/board') ? 'board' : 'place'

function Card({ id, question }: { id: string; question: string }) {
  const { t, format, say, day } = useLang()
  const online = useOnline()
  const { copy, last: copied } = useCopy()
  const words = t.answer
  const work = id.startsWith('other') ? officeWork(question) : undefined
  const checks = checksOf(id, question, work?.answer)
  // Everything they were told is in the rule: nothing to complain about.
  const fine = checks.length > 0 && checks.every(({ verdict }) => verdict === 'ok')
  const ruleOf = id.replace(/Extra$|Late$/, 'Check')
  const { plain, facts, quote, steps, draft, actions: all, source } = answerOf(fine ? ruleOf : id)
  const { title } = answerOf(checks.length > 0 ? ruleOf : id)
  const actions = fine ? all.filter(({ to }) => !to.startsWith('#/board')) : all
  // Nothing to complain about before the paper is named.
  const quiet = fine || (id === 'passportCheck' && checks.length === 0)
  const complaint = quiet ? undefined : checks.length > 0 ? checkDraft(id.startsWith('passport') ? 'ই-পাসপোর্টের' : id.startsWith('land') ? 'জমির নামজারির' : `${work!.name[0]}-এর`, checks) : draft
  // Offline, the first button that works is the filled one.
  const main = online ? 0 : actions.findIndex((action) => !isOnline(action))

  return (
    <section className={card}>
      <h2 className="flex items-center gap-2 font-heading text-18 font-bold">{say(title)}<SampleTag /></h2>
      {plain && <p className="-mt-2 text-14 text-ink-2">{say(plain)}</p>}
      {checks.map(({ said, rule, note, verdict, source: [name, url, checked] }, row) => (
        <div key={said[1]} className="flex flex-col gap-1">
          <dl className="grid grid-cols-2 gap-2">
            {[[words.told, said], [words.rule, rule]].map(([label, value], index) => (
              <div key={index} className={`flex flex-col gap-0.5 rounded-field p-3 ${looks[verdict][index]}`}>
                <dt className="text-12 font-semibold text-ink-2">{label}</dt>
                <dd className="font-heading text-18 font-bold">{say(value as Text)}</dd>
              </div>
            ))}
          </dl>
          {note && <p className="text-14">{say(note)}</p>}
          {url !== checks[row + 1]?.source[1] && <a href={url} target="_blank" rel="noreferrer" className="self-start py-1 text-12 text-ink-2">{say(name)} · {day(checked)}</a>}
        </div>
      ))}
      {facts.length > 0 && checks.length === 0 && (
        <dl className="flex flex-col gap-2 text-14">
          {facts.map(([kind, value, note]) => (
            <div key={kind} className="flex gap-3">
              <dt className="w-14 shrink-0 text-ink-2">{words.facts[kind]}</dt>
              <dd className="flex min-w-0 flex-1 flex-col font-semibold">{say(value)}{note && <span className="text-12 font-normal text-ink-2">{say(note)}</span>}</dd>
            </div>
          ))}
        </dl>
      )}
      {quote && <p className="flex gap-3 rounded-field bg-surface p-3 text-14"><span className="pt-0.5"><Icon name="info" size={20} /></span>{say(quote)}</p>}
      <div className="flex flex-col gap-2">
        {actions.map((action, index) => isOnline(action) && !online
          ? <button key={action.to} type="button" disabled aria-label={format(words.needNet, { name: say(action.label) })} className={`${outlined} cursor-not-allowed gap-2 bg-surface! text-ink-2`}><Icon name="towerOff" size={20} />{say(action.label)}</button>
          : (
            <a key={action.to} href={action.to} {...(isOnline(action) && { target: '_blank', rel: 'noreferrer' })} className={`${index === main ? filled : outlined} gap-2`}>
              <Icon name={iconOf(action)} size={20} />
              {say(action.label)}
            </a>
          ))}
      </div>
      {steps && !quiet && (
        <details className="rounded-field bg-surface px-3 text-14" open={id === 'unknown'}>
          <summary className="flex min-h-12 cursor-pointer items-center justify-between font-semibold">{id === 'unknown' ? words.places : words.steps}<span className="rotate-90 text-ink-2"><Icon name="next" size={20} /></span></summary>
          <Track label={words.steps} steps={steps.map(({ name, note }, index) => ({ title: say(name), who: say(note), n: index + 1, state: index === 0 && id !== 'unknown' ? 'now' : 'ahead' }))} />
        </details>
      )}
      {complaint && (
        <details className="rounded-field bg-surface px-3 text-14">
          <summary className="flex min-h-12 cursor-pointer items-center justify-between font-semibold">{id === 'gd' ? words.gdDraft : words.draft}<span className="rotate-90 text-ink-2"><Icon name="next" size={20} /></span></summary>
          <p lang="bn" className="whitespace-pre-wrap">{complaint}</p>
          <p className="pt-2 text-12 text-ink-2">{words.fill}</p>
          <button type="button" onClick={() => copy(complaint)} className="min-h-11 cursor-pointer font-semibold underline underline-offset-3"><span aria-live="polite">{!copied ? t.case.copy : copied.ok ? t.case.copied : t.case.copyFailed}</span></button>
        </details>
      )}
      {source && !checks.some((check) => check.source[1] === source[1]) && <a href={source[1]} target="_blank" rel="noreferrer" className="self-start py-1 text-12 text-ink-2">{say(source[0])} · {day(source[2])}</a>}
    </section>
  )
}
