import { useEffect } from 'react'
import { bank as store, bankDay, isOver, limit, longest, news, reference, replay, useBank, type Bank } from './bank'
import { SampleTag } from './Help'
import { useCopy, useOnline } from './hooks'
import Icon from './Icon'
import { useLang } from './lang'
import { datesIn } from './dates'
import { Bar, Source, Track, type TrackStep } from './Track'
import { card, chip, filled, outlined, small } from './ui'

const day = 864e5
const bengali = datesIn('bn')

const drafts = ({ filedAt }: Bank) => [
  `বিষয়: এটিএমে টাকা কেটেছে, হাতে আসেনি\n\nআমি নমুনা ব্যাংকের গ্রাহক। এটিএম থেকে ৫,০০০ টাকা তোলার সময় টাকা কেটেছে, নগদ আসেনি। আবেদন নম্বর ${bengali.digits(reference)} (${bengali.date(filedAt)})। আপনারা “কাজ শেষ” জানিয়েছেন, কিন্তু টাকা পাইনি। টাকা ফেরতের অনুরোধ করছি।`,
  `বিষয়: ব্যাংকের অভিযোগ নিষ্পত্তি না হওয়া\n\nনমুনা ব্যাংক, আবেদন নম্বর ${bengali.digits(reference)} (${bengali.date(filedAt)})। এটিএমে ৫,০০০ টাকা কেটেছে, হাতে আসেনি। ব্যাংকের অভিযোগ সেলে জানানোর পরও টাকা পাইনি। নিষ্পত্তির ব্যবস্থা নেওয়ার অনুরোধ করছি।`,
]

export default function BankCase() {
  const { t, format, digits, day: date, clock } = useLang()
  const online = useOnline()
  const found = useBank()
  const { copy, last: copied } = useCopy()
  const words = t.bank
  const { came, got, told, cell, rating, filedAt } = found
  const last = came[came.length - 1]
  const done = last.what === 'done'
  const over = isOver(found)
  const change = (next: Partial<Bank>) => store.set({ ...store.get(), ...next })

  // Sample news on a timer, while the phone is online. No server is asked.
  useEffect(() => {
    if (!online || over || came.length >= news.length) return
    const timer = setTimeout(() => change({ came: [...came, { what: news[came.length], at: Date.now() }] }), 5000)
    return () => clearTimeout(timer)
  }, [online, over, came.length])

  const steps: TrackStep[] = [
    { title: words.sent, state: 'done', who: `${t.case.you} · ${digits(reference)}`, when: date(filedAt) },
    ...news.map((what, index): TrackStep => {
      const item = came[index]
      const state = item ? (index === came.length - 1 && !done ? 'now' : 'done') : 'ahead'
      return {
        title: words.news[what],
        n: index + 2,
        state,
        who: item && (words.more[what] ? `${words.name} · ${words.more[what]}` : words.name),
        when: item && (index >= 3 ? clock(item.at) : date(item.at)),
      }
    }),
    { title: words.ask, n: news.length + 2, state: over || got ? 'done' : done ? 'now' : 'ahead', who: got ? `${t.case.you} · ${got === 'yes' ? words.yes : words.no}` : undefined },
  ]
  if (got === 'no') {
    steps.push(
      { title: words.cell, n: news.length + 3, state: cell ? 'done' : 'now', who: told ? `${t.case.you} · ${t.case.haveTold}` : format(words.cellTime, { date: date(filedAt + limit * day) }), when: told ? date(told) : undefined },
      { title: words.bb, n: news.length + 4, state: cell === 'no' ? 'now' : 'ahead', who: format(words.bbTime, { date: date(filedAt + longest * day) }) },
    )
  }

  const used = bankDay(filedAt, Date.now())
  const parts = [1, ...news.map((_, index) => (index < came.length ? 1 : 0)), over ? 1 : 0]
  const now = done ? parts.length - 1 : -1
  const step = over ? parts.length : Math.min(came.length + (done ? 2 : 1), parts.length)

  const action =
    over ? (
      <>
        {rating !== 'skip' && <p className="max-w-[84%] self-start rounded-card rounded-bl-tag bg-surface px-4 py-3">{rating ? t.case.noted : t.case.askRating}</p>}
        {!rating && (
          <div className="flex flex-wrap gap-2">
            {(['ok', 'mid', 'no'] as const).map((value) => <button key={value} type="button" onClick={() => change({ rating: value })} className={chip}>{t.case.ratings[value]}</button>)}
            <button type="button" onClick={() => change({ rating: 'skip' })} className={chip}>{t.case.skip}</button>
          </div>
        )}
        <p className="w-fit rounded-tag bg-ok-soft px-2 py-0.5 text-12 font-semibold text-ok">{words.matched}</p>
      </>
    )
    : !done ? null
    : !got ? (
      <section aria-live="polite" className={card}>
        <h2 className="font-heading text-18 font-bold">{words.refunded}</h2>
        <button type="button" onClick={() => change({ got: 'yes' })} className={filled}>{words.yes}</button>
        <button type="button" onClick={() => change({ got: 'no' })} className={outlined}>{words.no}</button>
      </section>
    )
    : (
      <section className={card}>
        <h2 className="font-heading text-18 font-bold">{!told ? format(t.case.now, { name: words.cell }) : !cell ? words.askCell : format(t.case.now, { name: words.bb })}</h2>
        {told && !cell ? (
          <>
            <button type="button" onClick={() => change({ cell: 'yes' })} className={filled}>{words.yes}</button>
            <button type="button" onClick={() => change({ cell: 'no' })} className={outlined}>{words.no}</button>
          </>
        ) : (
          <>
            {cell === 'no'
              ? <a href="tel:16236" className={filled}>{format(t.case.callNumber, { number: digits('16236') })}</a>
              : <button type="button" onClick={() => change({ told: Date.now() })} className={filled}>{t.case.haveTold}</button>}
            <button type="button" onClick={() => copy(drafts(found)[told ? 1 : 0], told ? 1 : 0)} className={outlined}><span aria-live="polite">{copied?.key !== (told ? 1 : 0) ? t.case.copy : copied.ok ? t.case.copied : t.case.copyFailed}</span></button>
          </>
        )}
      </section>
    )

  return (
    <>
      <section aria-label={t.case.status} className="flex shrink-0 flex-col gap-2 border-b border-line px-4 pb-3">
        <p className="flex items-center gap-2 text-14 text-ink-2">
          <Icon name="pay" size={20} />
          <span className="flex-1">{words.name}</span>
          <SampleTag />
        </p>
        <div className="flex items-center justify-between gap-2">
          <strong className="font-heading text-18 font-bold">{over ? t.case.solvedClosed : format(t.track.dayOf, { used, limit })}</strong>
          <Source joined lastNews={clock(last.at)} />
        </div>
        <Bar parts={parts} now={now} label={format(t.track.step, { n: step, all: parts.length })} />
        {!over && !done && <button type="button" onClick={() => change({ got: 'yes' })} className={small}>{words.gotIt}</button>}
      </section>
      <main className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 pt-4 pb-4">
        {action}
        <div aria-live="polite" className="rounded-card bg-surface px-4 pt-4">
          <Track steps={steps} label={t.track.title} />
        </div>
        {!online && !done && <p className="text-14 text-ink-2">{t.track.waitsForNet}</p>}
        <p className="text-center text-12 text-ink-2">{words.note}</p>
        <button type="button" onClick={replay} className="min-h-11 cursor-pointer self-center px-4 text-14 font-semibold underline underline-offset-3">{words.replay}</button>
      </main>
    </>
  )
}
