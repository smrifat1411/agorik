import { useState, type FormEvent } from 'react'
import { progress } from './case'
import { useLang } from './lang'
import { limit, started } from './passport'
import { passport as store, usePassport } from './store'
import { card, filled } from './ui'
import { daysUsed } from './workdays'

// Starts counting from the answer: the day, and the number if it is at hand.
export default function Applied() {
  const { t, format } = useLang()
  const found = usePassport()
  const today = new Date().toLocaleDateString('en-CA')
  const [on, setOn] = useState(today)
  const [id, setId] = useState('')
  const text = t.passport
  const field = 'h-12 w-full rounded-field border border-field bg-white px-3 text-16 font-normal'

  function begin(event: FormEvent) {
    event.preventDefault()
    const now = Date.now()
    store.set(started(on === today ? now : new Date(`${on}T12:00`).getTime(), now, id.trim() || undefined))
    location.hash = '#/cases/passport'
  }

  if (found.own && !progress(found).closed) {
    return (
      <section className={card}>
        <h2 className="font-heading text-18 font-bold">{text.running}</h2>
        <p className="text-14 text-ink-2">{format(t.track.day, { used: daysUsed(found.from, Date.now()), limit })}</p>
        <a href="#/cases/passport" className={filled}>{text.open}</a>
      </section>
    )
  }
  return (
    <form onSubmit={begin} className={card}>
      <label className="flex flex-col gap-1 text-14 font-semibold">{text.when}
        <input type="date" name="on" required max={today} value={on} onChange={(event) => setOn(event.target.value)} className={field} />
      </label>
      <label className="flex flex-col gap-1 text-14 font-semibold">{text.idAsk}
        <input name="application" inputMode="numeric" autoComplete="off" value={id} onChange={(event) => setId(event.target.value)} placeholder={text.idHint} className={`${field} placeholder:text-ink-2`} />
      </label>
      <button className={filled}>{text.start}</button>
      <p className="text-12 text-ink-2">{text.onPhone}</p>
    </form>
  )
}
