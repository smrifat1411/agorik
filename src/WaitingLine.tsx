import Icon from './Icon'
import { useLang } from './lang'
import { phoneById, postOf } from './numbers'
import { follow, useWaits, waits as store } from './store'
import { answered, saidNo, share, without, type Entry } from './waiting'

export default function WaitingLine({ situation }: { situation: string }) {
  const { t, format, say, clock } = useLang()
  const waits = useWaits()
  const wait = waits[situation]
  if (!wait) return null

  const text = t.waiting
  const { stage } = wait
  const service = situation === 'ill' ? 'ill' : wait.service
  function answer(value: Parameters<typeof answered>[2]) {
    follow(answered(store.get(), situation, value, Date.now()), situation)
  }

  const write = ({ what, at, phone }: Entry) => {
    const called = phone ? phoneById(phone) : undefined
    const said = what === 'call' ? format(text.logCall, { name: called ? say(postOf(called)) : '' }) : what === 'came' ? text.yes[service] : text.no[service]
    return `${clock(at)} ${said}`
  }

  const asks = {
    waiting: {
      title: text.came[service],
      first: text.yes[service],
      second: text.no[service],
      onFirst: () => answer('came'),
      onSecond: () => {
        answer('no')
        location.hash = `#/emergency/${situation}/next`
      },
    },
    came: {
      title: service === 'ill' ? text.onTimeIll : service === 'health' ? text.onTimeHealth : text.onTime,
      first: text.inTime,
      second: text.late,
      onFirst: () => answer('inTime'),
      onSecond: () => answer('late'),
    },
  }
  const ask = stage === 'waiting' || stage === 'came' ? asks[stage] : undefined
  const shareable = stage === 'late' || (stage === 'good' && service !== 'ill')
  const asking = shareable && wait.shared === undefined
  const said = wait.shared ? (stage === 'good' ? text.good : text.unverified) : text.notShared
  const title = ask?.title ?? (stage === 'late' ? text.caseOpen : service === 'ill' ? text.goodIll : asking ? text.askGood : said)

  return (
    <section aria-label={title} className="flex flex-col gap-2 rounded-card bg-surface pt-2 pr-2 pb-3 pl-4">
      <div className="flex items-center gap-2">
        <strong className="flex-1 font-semibold">{title}</strong>
        <button
          type="button"
          aria-label={t.close}
          onClick={() => store.set(without(store.get(), situation))}
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-2"
        >
          <Icon name="close" size={20} />
        </button>
      </div>
      {ask && (
        <div className="grid grid-cols-2 gap-2 pr-2 text-14 font-semibold">
          <button type="button" onClick={ask.onFirst} className="min-h-12 cursor-pointer rounded-field border border-line bg-white px-2">
            {ask.first}
          </button>
          <button type="button" onClick={ask.onSecond} className="min-h-12 cursor-pointer rounded-field bg-ink px-2 text-white">
            {ask.second}
          </button>
        </div>
      )}
      {stage !== 'good' && <p className="pr-2 text-12 text-ink-2">{wait.log.map(write).join(' · ')}</p>}
      {asking && (
        <>
          {stage === 'late' && <p className="pr-2 text-14 font-semibold">{text.askLate}</p>}
          <p className="pr-2 text-12 text-ink-2">{t.help.nearbyPrivate}</p>
          <div className="grid grid-cols-2 gap-2 pr-2 text-14 font-semibold">
            <button type="button" onClick={() => store.set(share(store.get(), situation, true))} className="min-h-12 cursor-pointer rounded-field border border-line bg-white px-2">
              {text.share}
            </button>
            <button type="button" onClick={() => store.set(share(store.get(), situation, false))} className="min-h-12 cursor-pointer rounded-field border border-line bg-white px-2">
              {text.keep}
            </button>
          </div>
        </>
      )}
      {stage === 'late' && !asking && <p className="text-12 text-ink-2">{said}</p>}
      {stage === 'waiting' && saidNo(wait) && !wait.complaint && (
        <a
          href={`#/cases/${wait.id}`}
          onClick={() => answer('complain')}
          className="flex min-h-11 items-center self-start text-14 font-semibold underline underline-offset-3"
        >
          {text.complain}
        </a>
      )}
      {wait.complaint && (
        <a href={`#/cases/${wait.id}`} className="flex min-h-11 items-center self-start text-14 font-semibold underline underline-offset-3">
          {text.seeCase}
        </a>
      )}
    </section>
  )
}
