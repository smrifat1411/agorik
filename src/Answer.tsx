import { useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { askedFor, chipFor, landFee, routeOf, services, understand, type Action } from './answers'
import { Mine, Theirs } from './CaseChat'
import { SampleTag } from './Help'
import { useCopy, useOnline, useSpeech } from './hooks'
import Icon from './Icon'
import { useLang } from './lang'
import { answerOf, listed, rowNamed } from './services'
import { Track } from './Track'
import { card, chip, filled, outlined } from './ui'

type Choice = { label: string; id: string }

export default function Answer({ question, onAsk }: { question: string; onAsk: (question: string) => void }) {
  const { t, say } = useLang()
  const online = useOnline()
  // The answer does not change under the reader when the connection does.
  const [cameOnline] = useState(online)
  const [picked, setPicked] = useState<Choice[]>([])
  const [text, setText] = useState('')
  const box = useRef<HTMLElement>(null)
  const last = useRef<HTMLDivElement>(null)
  const words = t.answer
  const speech = useSpeech(t.home.example, setText)
  const named = rowNamed(question)
  const { ids: known, trouble } = understand(question)
  const ids: string[] = named ? [named.id] : known.length > 0 || trouble ? known : listed(question)

  useLayoutEffect(() => {
    if (picked.length > 0 && box.current && last.current) box.current.scrollTop = last.current.offsetTop - box.current.offsetTop - 12
  }, [picked.length])

  function ask(said: string) {
    const to = routeOf(said)
    onAsk(said)
    if (to !== '#/answer') location.hash = to
  }

  function send(event: FormEvent) {
    event.preventDefault()
    if (!text.trim()) return
    ask(text.trim())
    setText('')
  }

  const choices: Choice[] =
    ids.length > 0 ? [...ids.map((id) => ({ id, label: say(answerOf(id).title) })), { id: 'unknown', label: words.none }]
    : trouble ? (['passport', 'land', 'other'] as const).map((name) => ({ id: `${name}${trouble}`, label: say(services[name]) }))
    : []
  // Offline the list on the phone asks when it finds more than one; a single one can be refused.
  const sure: string | undefined = choices.length === 0 ? 'unknown' : ids.length === 1 || (ids.length > 0 && cameOnline) ? ids[0] : undefined
  const shown = [...(sure ? [sure] : []), ...picked.map(({ id }) => id)]
  const chips = shown.length > 0 ? answerOf(shown[shown.length - 1]).next : []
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
            {picked.map(({ id, label }, index) => (
              <div key={index} ref={index === picked.length - 1 ? last : undefined} className="flex flex-col gap-3">
                <Mine>{label}</Mine>
                <Card id={id} question={question} />
              </div>
            ))}
            <div className="flex flex-wrap gap-2 empty:hidden">
              {chips.map((to) => typeof to !== 'string'
                ? <a key={to.to} href={to.to} className={`flex items-center font-semibold ${chip}`}>{say(to.label)}</a>
                : !shown.includes(to) && <button key={to} type="button" onClick={() => pick({ id: to, label: say(chipFor[to]) })} className={chip}>{say(chipFor[to])}</button>)}
              {sure && sure !== 'unknown' && !named && !cameOnline && picked.length === 0 && <button type="button" onClick={() => pick({ id: 'unknown', label: words.none })} className={chip}>{words.none}</button>}
            </div>
            {shown.length > 0 && <p className="text-12 text-ink-2">{words.note}</p>}
          </>
        )}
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
  const { title, plain, facts, quote, steps, draft, actions, source } = answerOf(id)
  const words = t.answer
  const asked = id === 'landExtra' ? askedFor(question) : undefined
  // Offline, the first button that works is the filled one.
  const main = online ? 0 : actions.findIndex((action) => !isOnline(action))

  return (
    <section className={card}>
      <h2 className="flex items-center gap-2 font-heading text-18 font-bold">{say(title)}<SampleTag /></h2>
      {plain && <p className="-mt-2 text-14 text-ink-2">{say(plain)}</p>}
      {asked && (
        <dl className="grid grid-cols-2 gap-2">
          {([[words.asked, asked, 'bg-danger-soft text-danger'], [words.official, landFee, 'bg-surface']] as const).map(([name, n, look]) => (
            <div key={name} className={`flex flex-col gap-0.5 rounded-field p-3 ${look}`}>
              <dt className="text-12 font-semibold text-ink-2">{name}</dt>
              <dd className="font-heading text-18 font-bold">{format(t.board.taka, { n })}</dd>
            </div>
          ))}
        </dl>
      )}
      {facts.length > 0 && (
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
      {steps && (
        <details className="rounded-field bg-surface px-3 text-14" open={id === 'unknown'}>
          <summary className="flex min-h-12 cursor-pointer items-center justify-between font-semibold">{id === 'unknown' ? words.places : words.steps}<span className="rotate-90 text-ink-2"><Icon name="next" size={20} /></span></summary>
          <Track label={words.steps} steps={steps.map(({ name, note }, index) => ({ title: say(name), who: say(note), n: index + 1, state: index === 0 && id !== 'unknown' ? 'now' : 'ahead' }))} />
        </details>
      )}
      {draft && (
        <details className="rounded-field bg-surface px-3 text-14">
          <summary className="flex min-h-12 cursor-pointer items-center justify-between font-semibold">{id === 'gd' ? words.gdDraft : words.draft}<span className="rotate-90 text-ink-2"><Icon name="next" size={20} /></span></summary>
          <p lang="bn" className="whitespace-pre-wrap">{draft}</p>
          <p className="pt-2 text-12 text-ink-2">{words.fill}</p>
          <button type="button" onClick={() => copy(draft)} className="min-h-11 cursor-pointer font-semibold underline underline-offset-3"><span aria-live="polite">{!copied ? t.case.copy : copied.ok ? t.case.copied : t.case.copyFailed}</span></button>
        </details>
      )}
      {source && <a href={source[1]} target="_blank" rel="noreferrer" className="self-start py-1 text-12 text-ink-2">{say(source[0])} · {day(source[2])}</a>}
    </section>
  )
}
