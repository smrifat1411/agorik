import { useState, type FormEvent, type Ref } from 'react'
import type { Act, Progress } from './case'
import { useCopy, useOnline } from './hooks'
import { grsForm, type Rung } from './ladder'
import { useLang } from './lang'
import { DayBar, Source } from './Track'
import { button, card, chip, filled, small } from './ui'
import { daysUsed } from './workdays'

// The legal time of a step, in words.
export function useLimit() {
  const { t, format } = useLang()
  const words = t.case
  return (days: number) =>
    days === 30 ? `${format(words.workdays, { n: days })}, ${format(words.ifProbed, { n: 40 })}`
    : days === 20 ? `${format(words.workdays, { n: days })} · ${words.grsPicks}`
    : format(words.workdays, { n: days })
}

type NumberProps = { id: string; label: string; hint: string; value?: string; onSave: (value: string) => void }

export function NumberField({ id, label, hint, value, onSave }: NumberProps) {
  const { t, digits } = useLang()
  const [text, setText] = useState('')
  const [editing, setEditing] = useState(false)
  const { copy, last: copied } = useCopy()

  function save(event: FormEvent) {
    event.preventDefault()
    if (!text.trim()) return
    onSave(text.trim())
    setText('')
    setEditing(false)
  }

  if (value && !editing) {
    return (
      <div className="flex items-center gap-2 text-14">
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-12 text-ink-2">{label}</span>
          <strong className="truncate font-heading text-18 font-bold">{digits(value)}</strong>
        </span>
        <button type="button" onClick={() => copy(value)} className={chip}><span aria-live="polite">{!copied ? t.case.copyNumber : copied.ok ? t.case.copied : t.case.copyFailed}</span></button>
        <button type="button" onClick={() => setEditing(true)} className={chip}>{t.emergency.change}</button>
      </div>
    )
  }
  return (
    <form onSubmit={save} className="flex flex-col gap-1">
      <label htmlFor={id} className="text-14 font-semibold">{label}</label>
      <div className="flex gap-2">
        <input id={id} name={id} autoComplete="off" value={text} onChange={(event) => setText(event.target.value)} placeholder={hint} className="h-12 min-w-0 flex-1 rounded-field border border-field px-3 placeholder:text-ink-2" />
        <button className={`${small} px-4`}>{t.case.save}</button>
      </div>
    </form>
  )
}

type FiledProps = { rung: Rung & { days: number }; sent: number; now: Progress; add: (what: Act['what'], text?: string) => void; ref?: Ref<HTMLElement> }

// A complaint already filed on GRS: its number, its days and what the citizen saw there.
export function Filed({ rung, sent, now, add, ref }: FiledProps) {
  const { t, format, clock } = useLang()
  const online = useOnline()
  const [looked, setLooked] = useState(false)
  const words = t.case

  return (
    <section ref={ref} className={card}>
      <Source />
      <NumberField id="tracking" label={words.number} hint={words.numberHint} value={now.number} onSave={(number) => add('number', number)} />
      <DayBar used={daysUsed(sent, Date.now())} limit={rung.days} filed={sent} />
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
}
