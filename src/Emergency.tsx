import { useState, type ReactNode } from 'react'
import { localNumber, whereAmI } from './danger'
import { useOnline } from './hooks'
import { Contacts, Nearby, NearbyLink, SampleTag } from './Help'
import Icon from './Icon'
import { useLang } from './lang'
import { Sheet } from './Modal'
import { national, sources, wallets, type Phone } from './numbers'
import NumberLine from './NumberLine'
import Siren from './Siren'
import { order, pages, quiet, situations, type SituationId } from './situations'
import { findPlace, follow, useFix, usePlace, useWaits, waits as store } from './store'
import WaitingLine from './WaitingLine'
import { called, calledBeforeNo, notReached } from './waiting'

const chip = 'flex min-h-11 items-center gap-2 self-start rounded-full border border-line bg-white pr-4 pl-3 text-14 font-semibold'
const dangerBox = 'flex flex-col gap-2 rounded-card bg-danger-soft p-2'

const munAlert = 'https://munalert.org'
const onlineGd = 'https://gd.police.gov.bd/'
const stepSource = {
  child: ['https://bangla.thedailystar.net/ghas-phool/news-3963501', '2026-09-21'],
  money: ['https://www.bkash.com/customer-service/avoid-fraud', '2026-11-29'],
} as const
const fareSource = [
  [sources.fscdCharter[1], '2026-11-16'],
  ['https://hospital.kushtia.gov.bd/pages/static-pages/69811b24a31054345f1dedbc', '2026-10-12'],
]
const asks = { fire: 'relief', road: 'compensation', disaster: 'disasterRelief', child: 'gdDraft' } as const

export default function Emergency({ path, onAsk }: { path: string; onAsk: (question: string) => void }) {
  const { t, format, say, digits, day, ago } = useLang()
  const online = useOnline()
  const place = usePlace()
  const here = whereAmI(useFix(), place, findPlace)
  const waits = useWaits()
  const [asking, setAsking] = useState('')
  const [failed, setFailed] = useState<string[]>([])
  const [talked, setTalked] = useState<Record<string, number>>({})
  const [wallet, setWallet] = useState(0)
  const [box, setBox] = useState(false)

  const text = t.emergency
  const all = situations(place, new Date().getHours(), wallet)
  const [, at, sub] = path.split('/')
  const id = order.find((name) => name === at)
  const page = id && pages.includes(id) ? id : undefined
  const sheet = id && (sub === 'more' || sub === 'next') ? sub : undefined

  function line(phone: Phone, situation: string, look: 'soft' | 'filled' | 'outlined' | 'quiet', big?: boolean, inSheet?: boolean) {
    const key = `${situation}:${phone.id}`
    // The path is in the key, so the question goes away with its screen.
    const here = `${path} ${key}${inSheet ? ' sheet' : ''}`
    return (
      <NumberLine
        key={phone.id}
        phone={phone}
        look={look}
        big={big}
        asking={asking === here}
        talkedAt={talked[key]}
        onCall={() => {
          setAsking(here)
          follow(called(store.get(), situation, phone, Date.now()), situation)
        }}
        onTalked={(reached) => {
          setAsking('')
          if (reached && !quiet.includes(situation)) setTalked({ ...talked, [key]: Date.now() })
          if (reached) return
          follow(notReached(store.get(), situation, phone.id), situation)
          setFailed([...failed, phone.id])
          const next = all[situation as SituationId]?.more.length ? `${situation}/next` : 'all'
          if (!sheet) location.hash = `#/emergency/${next}`
        }}
      />
    )
  }

  const onlineLine = (name: string, url: string, source: keyof typeof sources, note?: string) => (
    <div className="flex items-center gap-3">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-14 font-semibold">{name}</span>
        {note && <span className="text-12 text-ink-2">{note}</span>}
        <span className="text-12 text-ink-2">{say(sources[source][0] as [string, string])}</span>
      </div>
      {online ? (
        <a href={url} target="_blank" rel="noreferrer" aria-label={name} className="flex size-12 shrink-0 items-center justify-center rounded-full border border-line bg-white"><Icon name="link" /></a>
      ) : (
        <button type="button" disabled aria-label={format(text.needsInternet, { name })} className="flex size-12 shrink-0 items-center justify-center rounded-full bg-surface text-ink-2"><Icon name="towerOff" /></button>
      )}
    </div>
  )

  const choosePlace = <a href="#/place" className={chip}><Icon name="place" size={20} />{text.choosePlace}</a>
  const waiting = (situation: string) => waits[situation] && !asking.startsWith(`${path} ${situation}:`) && <WaitingLine situation={situation} />

  const placeLine = (
    <a href="#/place" aria-label={place ? format(text.areaLabel, { name: say(place.name) }) : undefined} className="-mt-3 flex min-h-11 items-center gap-2 self-start text-14">
      <span className="text-ink-2"><Icon name="place" size={20} /></span>
      {place ? (
        <>
          <strong className="font-semibold">{say(place.name)}</strong>
          <span className="text-ink-2">· {text.change}</span>
        </>
      ) : (
        <strong className="font-semibold">{text.choosePlace}</strong>
      )}
    </a>
  )

  const list = (
    <>
      <section aria-labelledby="in-danger" className="flex flex-col gap-3 rounded-card bg-danger-soft p-4">
        <h2 id="in-danger" className="font-heading text-18 font-bold text-danger">{text.inDanger}</h2>
        <div className="grid grid-cols-2 gap-2">
          <a href="#/emergency/help" className="flex min-h-14 items-center justify-center gap-2 rounded-field bg-danger px-3 py-2 text-14 font-semibold text-white">
            <Icon name="sms" />
            {t.help.tell}
          </a>
          <Siren />
        </div>
        <NearbyLink />
      </section>
      <div>
        {order.map((name) => {
          const { icon, row, groups, local } = all[name]
          const note = text.notes[name as keyof typeof text.notes]
          const title = (
            <>
              <span className={name === 'all' ? 'text-ink-2' : 'text-danger'}><Icon name={icon} /></span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="leading-[1.3] font-bold">{text.situations[name]}</span>
                {note && <span className="text-12 text-ink-2">{note}</span>}
              </span>
            </>
          )
          return (
            <section key={name} className="flex flex-col gap-1 border-b border-line py-3">
              {name === 'other' ? null : pages.includes(name) ? (
                <h2><a href={`#/emergency/${name}`} className="flex min-h-11 items-center gap-3">{title}<span className="text-ink-2"><Icon name="next" size={20} /></span></a></h2>
              ) : (
                <h2 className="flex min-h-11 items-center gap-3">{title}</h2>
              )}
              <div className={`flex flex-col gap-2 ${name === 'other' ? '' : 'pl-9'}`}>
                {row.map((phone) =>
                  name === 'other'
                    ? line({ ...phone, name: [t.emergency.situations.other, t.emergency.situations.other], sub: phone.name }, name, 'quiet')
                    : line(phone, name, 'soft'),
                )}
                {local && !place && row.length === 0 && !groups && choosePlace}
              </div>
              {waiting(name)}
            </section>
          )
        })}
      </div>
    </>
  )

  const open = (name: SituationId) => {
    const { icon, page: numbers, groups, more, local } = all[name]
    const ask = name in asks ? text.ask[asks[name as keyof typeof asks]] : undefined
    const steps = name === 'child' || name === 'money' ? name : undefined
    return (
      <>
        <h2 className="flex items-center gap-3 font-heading text-22 font-bold text-danger"><Icon name={icon} />{text.situations[name]}</h2>
        {waiting(name)}
        {name === 'money' && (
          <div role="group" aria-label={text.wallet} className="flex flex-wrap gap-2">
            {wallets.map(({ id, label }, index) => (
              <button
                key={id}
                type="button"
                aria-pressed={index === wallet}
                onClick={() => setWallet(index)}
                className={`min-h-11 cursor-pointer rounded-full border px-4 text-14 font-semibold ${index === wallet ? 'border-ink bg-ink text-white' : 'border-line bg-white'}`}
              >
                {say(label as [string, string])}
              </button>
            ))}
          </div>
        )}
        {numbers && numbers.length > 0 && (
          <div className={dangerBox}>
            {numbers.map((phone, index) => (
              <div key={phone.id} className="rounded-field bg-white py-3 pr-2 pl-3">{line(phone, name, index === 0 ? 'filled' : 'outlined', true)}</div>
            ))}
            {name === 'child' && <div className="rounded-field bg-white py-3 pr-2 pl-3">{onlineLine(text.munAlert, munAlert, 'munAlert', text.munAlertSub)}</div>}
          </div>
        )}
        {local && !place && choosePlace}
        {groups?.map(([group, phones]) => phones.length > 0 && (
          <section key={group} className="flex flex-col gap-2 border-b border-line pb-3">
            <h3 className="font-bold">{text.groups[group]}</h3>
            {phones.map((phone) => line(phone, name, 'soft'))}
          </section>
        ))}
        {name === 'ill' && (
          <details className="rounded-card bg-surface px-4 text-14">
            <summary className="flex min-h-12 cursor-pointer items-center justify-between font-bold">{text.fare.title}<span className="rotate-90 text-ink-2"><Icon name="next" size={20} /></span></summary>
            <dl className="flex flex-col gap-2">
              {text.fare.rows.map(([who, fare]) => (
                <div key={who}>
                  <dt className="font-semibold">{who}</dt>
                  <dd>{fare}</dd>
                </div>
              ))}
            </dl>
            <p className="pt-2 text-ink-2">{text.fare.none}</p>
            <p className="flex flex-col pt-1 pb-2 text-12 text-ink-2">
              {text.fare.sources.map((source, index) => <a key={source} href={fareSource[index][0]} target="_blank" rel="noreferrer" className="self-start py-1">{source} · {day(fareSource[index][1])}</a>)}
            </p>
          </details>
        )}
        {more.length > 0 && (
          <a href={`#/emergency/${name}/more`} className="flex min-h-11 items-center self-start text-14 font-semibold text-danger">
            {text.more}
            <Icon name="next" size={20} />
          </a>
        )}
        {steps && (
          <section className="flex flex-col gap-3">
            <h3 className="font-heading text-18 font-bold">{text.now}</h3>
            <ol className="flex flex-col gap-3">
              {text.steps[steps].map((step, index) => (
                <li key={step} className="flex gap-3 text-14">
                  <span aria-hidden="true" className="flex size-6 shrink-0 items-center justify-center rounded-full bg-ink text-12 font-bold text-white">{format('{n}', { n: index + 1 })}</span>
                  {step}
                </li>
              ))}
            </ol>
            <a href={stepSource[steps][0]} target="_blank" rel="noreferrer" className="self-start py-1 text-12 text-ink-2">{text.stepSource[steps]} · {day(stepSource[steps][1])}</a>
          </section>
        )}
        {name === 'money' && (
          <>
            {line(national.forwardCheck, name, 'outlined')}
            {line(national.forwardOff, name, 'outlined')}
            <h3 className="font-heading text-18 font-bold">{text.then}</h3>
            {line(national.cyberPolice, name, 'outlined')}
            {onlineLine(text.onlineGd, onlineGd, 'gd')}
          </>
        )}
        {name === 'hazard' && here.place && (
          <>
            <button type="button" aria-expanded={box} onClick={() => setBox(!box)} className={`${chip} cursor-pointer`}>
              <Icon name="place" size={20} />
              {text.describePlace}
            </button>
            {box && (
              <div className="flex flex-col rounded-card bg-surface px-4 py-3 text-14">
                <strong className="flex items-center gap-2 font-semibold">{say(here.place.name)}<SampleTag /></strong>
                {here.at && (
                  <>
                    <span>{digits(here.place.at.replace(',', ', '))}</span>
                    <span className="text-ink-2">{format(text.fixAge, { age: ago(here.at) })}</span>
                  </>
                )}
              </div>
            )}
          </>
        )}
        {ask && (
          <a href="#/answer" onClick={() => onAsk(ask[1])} className={chip}>
            <Icon name={name === 'child' ? 'draft' : 'pay'} size={20} />
            {ask[0]}
          </a>
        )}
      </>
    )
  }

  const moreNumbers = (name: SituationId) => {
    const { row, page: numbers, more, next } = all[name]
    const tried = [...failed, waits[name] && calledBeforeNo(waits[name])]
    const chain = (waits[name] && next?.[waits[name].service]) ?? [...(numbers ?? row), ...more]
    const left = chain.filter(({ id }) => !tried.includes(id))
    const phones = sheet === 'more' ? more : left.length > 0 ? left : chain
    // The sheet stays where it was opened from; a row without a page goes back to the list.
    const close = () => {
      setFailed([])
      location.replace(`#/emergency${pages.includes(name) ? `/${name}` : ''}`)
    }
    return (
      <Sheet title={text.more} onClose={close}>
        <ol>
          {phones.map((phone) => <li key={phone.id} className="border-b border-line py-3">{line(phone, name, 'outlined', false, true)}</li>)}
        </ol>
      </Sheet>
    )
  }

  if (at === 'help' || at === 'nearby') {
    return <HelpPage nearby={at === 'nearby'} sub={sub} line={line} />
  }

  return (
    <div className="flex flex-col gap-3 pb-2">
      {placeLine}
      {page ? open(page) : list}
      {id && sheet && moreNumbers(id)}
    </div>
  )
}

type Line = (phone: Phone, situation: string, look: 'outlined') => ReactNode

function HelpPage({ nearby, sub, line }: { nearby: boolean; sub?: string; line: Line }) {
  const { t } = useLang()
  const { place } = whereAmI(useFix(), usePlace(), findPlace)
  const local = localNumber(place, useWaits())
  // A nearby phone is never certain, so 999 is beside it there.
  const phones = nearby && local !== national.emergency999 ? [national.emergency999, local] : [local]

  return (
    <div className="flex flex-col gap-3 pb-2">
      {nearby ? <Nearby receiving={sub === 'phone'} /> : <Contacts editing={sub === 'contacts'} />}
      <div className={dangerBox}>
        {!place && <a href="#/place/help" className={chip}><Icon name="place" size={20} />{t.emergency.choosePlace}</a>}
        {phones.map((phone) => <div key={phone.id} className="rounded-field bg-white py-3 pr-2 pl-3">{line(phone, 'help', 'outlined')}</div>)}
      </div>
    </div>
  )
}
