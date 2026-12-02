import { useEffect, useState } from 'react'
import { SampleTag } from './Help'
import Icon from './Icon'
import { useLang } from './lang'
import { placeById, sampleId, type District, type Place as Area, type Text } from './numbers'
import { setArea, usePlaces } from './store'

type Row = { key: string; name: string; sub?: string; strong?: boolean; href?: string; pick?: () => void }

const look = 'flex min-h-14 w-full cursor-pointer items-center gap-3 py-1 text-left'
const heading = 'text-14 font-semibold text-ink-2'

export default function Place({ back, base, district }: { back: string; base: string; district?: District }) {
  const { t, say, format, lang } = useLang()
  const text = t.place
  const [query, setQuery] = useState('')
  const [gps, setGps] = useState<'idle' | 'locating' | 'found'>('idle')
  const districts = usePlaces()
  const sample = placeById(sampleId)

  function choose(place: Area, located?: boolean) {
    setArea(place, located)
    location.hash = back
  }

  // Sample location for the mockup; the phone's own location comes with the build phase.
  useEffect(() => {
    if (gps !== 'locating') return
    const timer = setTimeout(() => setGps('found'), 1400)
    return () => clearTimeout(timer)
  }, [gps])

  const order = new Intl.Collator(lang)
  const sorted = <T extends { name: Text }>(list: T[]) => [...list].sort((a, b) => order.compare(say(a.name), say(b.name)))
  const key = query.trim().toLowerCase()
  const hit = ({ name: [bn, en] }: { name: Text }) => bn.includes(key) || en.toLowerCase().includes(key)
  const opens = (found: District): Row => ({ key: found.id, name: say(found.name), href: `${base}/${found.id}` })
  const pick = (place: Area, sub?: string): Row => ({ key: place.id, name: say(place.name), sub, pick: () => choose(place) })

  let lists: [string, Row[]][]
  if (key) {
    const matched = [
      ...districts.filter(hit).map((found) => ({ ...opens(found), sub: text.districts })),
      ...districts.flatMap((found) => [...found.towns, ...found.city].filter(hit).map((place) => pick(place, format(text.district, { name: say(found.name) })))),
    ]
    lists = [[text.results, matched]]
  } else if (district) {
    const whole = { ...pick(district.whole, text.wholeSub), name: text.whole, strong: true }
    lists = [[text.upazilas, [whole, ...sorted(district.towns).map((place) => pick(place))]], [text.city, sorted(district.city).map((place) => pick(place))]]
  } else {
    lists = [[text.districts, sorted(districts).map(opens)]]
  }

  const row = ({ key, name, sub, strong, href, pick }: Row) => {
    const inner = (
      <>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className={strong ? 'font-semibold' : undefined}>{name}</span>
          {sub && <span className="text-12 text-ink-2">{sub}</span>}
        </span>
        {href && <span className="text-ink-2"><Icon name="next" size={20} /></span>}
      </>
    )
    return <li key={key} className="border-b border-line">{href ? <a href={href} className={look}>{inner}</a> : <button type="button" onClick={pick} className={look}>{inner}</button>}</li>
  }

  return (
    <div className="flex flex-col gap-4">
      {!district && !key && gps === 'idle' && (
        <button type="button" onClick={() => setGps('locating')} className="flex min-h-12 cursor-pointer items-center justify-center gap-3 rounded-field bg-ink px-4 font-semibold text-white">
          <Icon name="locate" />
          {text.locate}
          <SampleTag />
        </button>
      )}
      {!district && !key && gps === 'locating' && (
        <div role="status" className="flex min-h-12 items-center gap-3 rounded-field bg-surface pr-1 pl-4">
          <span className="flex-1 font-semibold">{text.locating}</span>
          <button type="button" onClick={() => setGps('idle')} className="min-h-11 cursor-pointer px-3 text-14 font-semibold">{t.stop}</button>
        </div>
      )}
      {!district && !key && gps === 'found' && sample && (
        <section aria-labelledby="place-found" className="flex flex-col gap-3 rounded-card bg-surface p-4">
          <div>
            <p id="place-found" className="flex items-center gap-2 text-14 text-ink-2">{text.here}<SampleTag /></p>
            <p className="font-heading text-22 font-bold">{say(sample.name)}</p>
          </div>
          <button type="button" onClick={() => choose(sample, true)} className="min-h-12 cursor-pointer rounded-field bg-ink font-semibold text-white">{text.yes}</button>
          <button type="button" onClick={() => setGps('idle')} className="min-h-11 cursor-pointer text-14 font-semibold">{text.no}</button>
        </section>
      )}

      <div className="flex h-12 items-center gap-2 rounded-full border border-field pr-1 pl-4 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-ink">
        <span className="text-ink-2"><Icon name="search" size={20} /></span>
        <input
          id="place-search"
          name="place-search"
          type="search"
          autoComplete="off"
          aria-label={text.search}
          placeholder={text.search}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="h-11 min-w-0 flex-1 outline-none placeholder:text-ink-2 [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button type="button" aria-label={text.clear} onClick={() => setQuery('')} className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full"><Icon name="close" size={20} /></button>
        )}
      </div>

      {districts.length === 0 ? (
        <p role="status" className="text-14 text-ink-2">{text.loading}</p>
      ) : lists.every(([, rows]) => rows.length === 0) ? (
        <div role="status" className="flex flex-col items-start gap-1">
          <p className="font-semibold">{text.none}</p>
          <p className="text-14 text-ink-2">{text.noneHow}</p>
          <button type="button" onClick={() => setQuery('')} className="mt-2 min-h-11 cursor-pointer rounded-full border border-line bg-white px-4 text-14 font-semibold">{text.allDistricts}</button>
        </div>
      ) : (
        lists.map(([title, rows]) => rows.length > 0 && (
          <section key={title} aria-label={title}>
            <h2 className={heading}>{title}</h2>
            <ul>{rows.map(row)}</ul>
          </section>
        ))
      )}
    </div>
  )
}
