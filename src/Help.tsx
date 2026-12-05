import { useEffect, useState } from 'react'
import { localNumber, whereAmI } from './danger'
import { useOnline } from './hooks'
import Icon from './Icon'
import { useLang } from './lang'
import Modal from './Modal'
import { sampleId } from './numbers'
import { findPlace, fix as fixes, useFix, usePlace, useWaits } from './store'

const button = 'flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-field px-3 text-14 font-semibold'
const heading = 'flex items-center gap-2 font-heading text-18 font-bold'

export function SampleTag() {
  const { t } = useLang()
  return <span className="rounded-tag bg-sample-soft px-2 py-0.5 font-body text-12 font-semibold text-sample">{t.sample}</span>
}

export function useDangerText() {
  const { t, format, say, clock, ago } = useLang()
  const online = useOnline()
  const fix = useFix()
  const picked = usePlace()
  const waits = useWaits()
  const { place, at } = whereAmI(fix, picked, findPlace)
  const [locating, setLocating] = useState(online)

  // The message opens with the last location at once; a newer one replaces it when it comes. Sample location for the mockup.
  useEffect(() => {
    setLocating(online)
    if (!online) return
    const timer = setTimeout(() => {
      fixes.set({ id: fixes.get()?.id ?? picked?.id ?? sampleId, at: Date.now() })
      setLocating(false)
    }, 1400)
    return () => clearTimeout(timer)
  }, [online])

  const phone = localNumber(place, waits)
  const where = place && format(at ? t.help.place : t.help.area, { name: say(place.name) })
  const link = place && at !== undefined && format(t.help.location, { age: ago(at), url: `https://www.google.com/maps/search/?api=1&query=${place.at}` })
  const who = `${say(phone.name)}: ${phone.number}`
  const time = format(t.help.time, { time: clock(Date.now()) })
  const lines = (...all: (string | false | undefined)[]) => all.filter(Boolean).join('\n')

  return {
    sms: lines(t.help.draft, where, link, who, time),
    nearby: lines(t.help.nearbyMessage, where, link, who, time),
    locating,
    placed: !!place,
  }
}

export function NearbyLink({ outlined }: { outlined?: boolean }) {
  const { t } = useLang()
  return (
    <a href="#/emergency/nearby" className={`flex min-h-14 items-center gap-3 rounded-card bg-white px-4 py-2 ${outlined ? 'border border-line' : ''}`}>
      <Icon name="bluetooth" />
      <span className="flex flex-col">
        <span className="text-14 font-semibold">{t.help.nearby}</span>
        <span className="text-12 text-ink-2">{t.help.nearbySub}</span>
      </span>
    </a>
  )
}

export function Contacts({ editing }: { editing: boolean }) {
  const { t, format } = useLang()
  const online = useOnline()
  const { sms, locating, placed } = useDangerText()
  const names = t.help.contacts
  const [people, setPeople] = useState([0, 1])
  const [opened, setOpened] = useState<number[]>([])
  const [writing, setWriting] = useState<number | undefined>(0)
  const [caller, setCaller] = useState(0)
  const [asking, setAsking] = useState(false)

  const next = people.find((person) => !opened.includes(person))
  const call = people[Math.min(caller, people.length - 1)]
  const spare = names.findIndex((_, index) => !people.includes(index))

  function close() {
    if (writing !== undefined && !opened.includes(writing)) setOpened([...opened, writing])
    setWriting(undefined)
  }

  const round = (name: string) => <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface font-semibold">{name[0]}</span>

  if (editing || people.length === 0) {
    return (
      <section className="flex flex-col gap-3">
        <h2 className={heading}>{t.help.who}<SampleTag /></h2>
        <ul>
          {people.map((person) => (
            <li key={person} className="flex min-h-14 items-center gap-3">
              {round(names[person])}
              <strong className="flex-1 font-semibold">{names[person]}</strong>
              <button
                type="button"
                aria-label={format(t.help.remove, { name: names[person] })}
                onClick={() => setPeople(people.filter((other) => other !== person))}
                className="flex size-11 cursor-pointer items-center justify-center rounded-full text-ink-2"
              >
                <Icon name="close" />
              </button>
            </li>
          ))}
        </ul>
        {spare >= 0 && (
          <button type="button" onClick={() => setPeople([...people, spare])} className={`${button} border border-line bg-white`}>
            <Icon name="addPerson" size={20} />
            {t.help.other}
          </button>
        )}
        <a href="#/emergency/help" className={`${button} bg-ink text-white`}>{t.help.done}</a>
      </section>
    )
  }

  return (
    <section className="flex flex-col gap-3">
      <h2 className={heading}>{t.help.tell}<SampleTag /></h2>
      <ul>
        {people.map((person) => (
          <li key={person} className="flex min-h-14 items-center gap-3">
            {round(names[person])}
            <span className="flex min-w-0 flex-1 flex-col">
              <strong className="font-semibold">{names[person]}</strong>
              <span className="text-12 text-ink-2">{opened.includes(person) ? t.help.opened : t.help.notYet}</span>
            </span>
            {opened.includes(person) && (
              <button
                type="button"
                aria-label={format(t.help.again, { name: names[person] })}
                onClick={() => setWriting(person)}
                className="flex size-11 cursor-pointer items-center justify-center rounded-full"
              >
                <Icon name="replay" />
              </button>
            )}
          </li>
        ))}
      </ul>
      {next !== undefined && (
        <button type="button" onClick={() => setWriting(next)} className="flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-field bg-danger font-semibold text-white">
          <Icon name="sms" />
          {format(t.help.sms, { name: names[next] })}
        </button>
      )}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setAsking(true)} className={`${button} border border-line bg-white`}>
          <Icon name="call" size={20} />
          {format(t.help.callContact, { name: names[call] })}
        </button>
        {online ? (
          <a href={`https://wa.me/?text=${encodeURIComponent(sms)}`} target="_blank" rel="noreferrer" className={`${button} border border-line bg-white`}>
            <Icon name="chat" size={20} />
            WhatsApp
          </a>
        ) : (
          <button type="button" disabled aria-label={t.help.whatsappOffline} className={`${button} cursor-not-allowed bg-surface text-ink-2`}>
            <Icon name="towerOff" size={20} />
            WhatsApp
          </button>
        )}
      </div>
      {asking && (
        <div role="group" aria-label={t.emergency.talked} className="flex items-center gap-2 rounded-field bg-surface py-1 pr-1 pl-3 text-14 font-semibold">
          <span className="flex-1">{t.emergency.talked}</span>
          <button type="button" onClick={() => setAsking(false)} className="min-h-11 cursor-pointer rounded-field bg-white px-4">{t.emergency.yes}</button>
          <button
            type="button"
            onClick={() => {
              setAsking(false)
              setCaller(caller + 1)
            }}
            className="min-h-11 cursor-pointer rounded-field bg-ink px-4 text-white"
          >
            {t.emergency.notReached}
          </button>
        </div>
      )}
      <NearbyLink outlined />
      <a href="#/emergency/help/contacts" className="flex min-h-11 items-center self-start text-14 font-semibold text-ink-2 underline underline-offset-3">{t.help.edit}</a>

      {writing !== undefined && (
        <Modal label={t.help.smsApp} onClose={close} className="m-auto h-dvh max-h-none bg-white">
          <div className="flex h-full flex-col">
            <header className="flex h-15 shrink-0 items-center gap-3 bg-[#eef1f8] pr-3 pl-1">
              <button type="button" aria-label={t.back} onClick={close} className="flex size-11 cursor-pointer items-center justify-center rounded-full">
                <Icon name="back" />
              </button>
              <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-full bg-[#c9d6f5] font-semibold text-[#23408e]">{names[writing][0]}</span>
              <strong className="flex-1 font-semibold">{names[writing]}</strong>
              <SampleTag />
            </header>
            <p className="mt-3 self-center rounded-tag bg-surface px-3 py-0.5 text-12 text-ink-2">{t.help.smsApp}</p>
            <div role="status" className="mt-2 self-center text-12 text-ink-2">
              {locating ? t.place.locating : !placed && <a href="#/place/help" className="flex min-h-11 items-center text-14 font-semibold text-ink underline underline-offset-3">{t.emergency.choosePlace}</a>}
            </div>
            <div className="mt-auto flex items-end gap-2 px-3 pt-3 pb-4">
              <p aria-label={t.help.message} className="min-w-0 flex-1 rounded-sheet bg-[#eef1f8] px-4 py-3 text-14 wrap-anywhere whitespace-pre-wrap">{sms}</p>
              <button type="button" aria-label={t.help.send} onClick={close} className="flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#2f5bd3] text-white">
                <Icon name="send" />
              </button>
            </div>
          </div>
        </Modal>
      )}
    </section>
  )
}

export function Nearby({ receiving }: { receiving: boolean }) {
  const { t } = useLang()
  const { nearby } = useDangerText()
  const [state, setState] = useState<'off' | 'searching' | 'found'>('off')
  const [going, setGoing] = useState(false)

  // Sample search for the mockup.
  useEffect(() => {
    if (state !== 'searching') return
    const timer = setTimeout(() => setState('found'), 1800)
    return () => clearTimeout(timer)
  }, [state])

  if (receiving) {
    return (
      <section className="flex flex-col gap-3">
        <h2 className={heading}>{t.help.receives}<SampleTag /></h2>
        <div className="flex flex-col gap-3 rounded-card bg-danger-soft p-4">
          <strong className="flex items-center gap-2 font-semibold text-danger"><Icon name="bluetooth" />{t.help.receivedTitle}</strong>
          <p className="text-14 whitespace-pre-wrap">{nearby}</p>
          <div role="status">
            {going && <p className="text-14 font-semibold text-ok">{t.help.goingDone}</p>}
          </div>
          {!going && <button type="button" onClick={() => setGoing(true)} className="min-h-12 cursor-pointer rounded-field bg-ink font-semibold text-white">{t.help.going}</button>}
          <p className="text-14 text-ink-2">{t.help.careful}</p>
        </div>
      </section>
    )
  }

  return (
    <section className="flex flex-col gap-3">
      <h2 className={heading}>{t.help.nearby}<SampleTag /></h2>
      <p className="text-14 text-ink-2">{t.help.nearbyHow}</p>
      <p className="rounded-card bg-surface px-4 py-3 text-14 whitespace-pre-wrap">{nearby}</p>
      <p className="text-12 text-ink-2">{t.help.nearbyPrivate}</p>
      <p className="rounded-field bg-marigold-soft p-3 text-14">{t.help.nearbyWarn}</p>
      <div role="status">
        {state !== 'off' && (
          <div className="flex items-center gap-3 rounded-card bg-surface py-3 pr-2 pl-4">
            <span className="flex flex-1 flex-col font-semibold">
              {state === 'searching' ? t.help.searching : t.help.reached}
              {state === 'found' && <span className="text-14 font-normal text-ok">{t.help.coming}</span>}
            </span>
            <button type="button" onClick={() => setState('off')} className="min-h-11 cursor-pointer rounded-full border border-line bg-white px-4 text-14 font-semibold">{t.stop}</button>
          </div>
        )}
      </div>
      {state === 'off' && (
        <button type="button" onClick={() => setState('searching')} className="flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-field bg-danger font-semibold text-white">
          <Icon name="bluetooth" />
          {t.help.nearbyGo}
        </button>
      )}
      <a href="#/emergency/nearby/phone" className="flex min-h-11 items-center self-start text-14 font-semibold text-ink-2 underline underline-offset-3">{t.help.nearbySee}</a>
    </section>
  )
}
