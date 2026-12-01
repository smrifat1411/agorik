import { useEffect, useState } from 'react'
import Icon from './Icon'
import { useLang } from './lang'
import { places } from './numbers'
import { area } from './store'

export default function Place({ first }: { first?: boolean }) {
  const { t, say } = useLang()
  const [locating, setLocating] = useState(false)

  function choose(id: string) {
    area.set(id)
    if (!first) location.hash = '#/emergency'
  }

  // Sample location for the mockup.
  useEffect(() => {
    if (!locating) return
    const timer = setTimeout(() => choose(places[0].id), 1400)
    return () => clearTimeout(timer)
  })

  return (
    <div className={`flex flex-col gap-4 ${first ? 'min-h-full justify-center' : ''}`}>
      {first && (
        <div>
          <h1 className="font-heading text-28 font-bold">{t.place.heading}</h1>
          <p className="mt-2 text-ink-2">{t.place.why}</p>
        </div>
      )}
      <button
        type="button"
        disabled={locating}
        onClick={() => setLocating(true)}
        className="flex min-h-12 cursor-pointer items-center justify-center gap-3 rounded-field bg-ink px-4 font-semibold text-white disabled:cursor-default disabled:bg-surface disabled:text-ink"
      >
        <Icon name="locate" />
        <span role="status">{locating ? t.place.locating : t.place.locate}</span>
        <span className="rounded-tag bg-sample-soft px-2 py-0.5 text-12 font-semibold text-sample">{t.sample}</span>
      </button>
      <div>
        <p className="text-14 text-ink-2">{t.place.only}</p>
        <ul>
          {places.map(({ id, name }) => (
            <li key={id} className="border-b border-line">
              <button type="button" onClick={() => choose(id)} className="flex min-h-14 w-full cursor-pointer items-center gap-3 text-left">
                <span className="text-ink-2"><Icon name="place" size={20} /></span>
                <span className="flex-1">{say(name)}</span>
                <span className="text-ink-2"><Icon name="next" size={20} /></span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {first && (
        <button type="button" onClick={() => choose('later')} className="min-h-12 cursor-pointer rounded-field font-semibold">
          {t.place.later}
        </button>
      )}
    </div>
  )
}
