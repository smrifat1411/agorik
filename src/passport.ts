import type { Act } from './case'
import { amountIn, type Kind, type Mine, type Paid } from './reports.ts'
import { moneyIn } from './night.ts'
import { daysUsed, lastDay } from './workdays.ts'

export const limit = 15
export const told = ['money', 'papers', 'known'] as const satisfies Kind[]

export type Told = { kind: Kind; at: number; amount?: number; paid?: Paid; said?: string }
export type Passport = {
  own?: true
  // The day of the photo and fingerprints: the working days run from here.
  from: number
  openedAt: number
  id?: string
  told: Told[]
  acts: Act[]
  drafts: Record<number, string>
  // The last question, whether anything went wrong, is answered.
  asked?: true
}

// Keyword list for the mockup.
const words: Record<(typeof told)[number], RegExp> = {
  money: /টাকা|ঘুষ|খরচ|taka|money|bribe/i,
  papers: /কাগজ|ফেরত|paper/i,
  known: /পরিচিত|সিরিয়াল|someone they know|queue/i,
}

export const hear = (text: string) => told.filter((kind) => new RegExp(words[kind].source.normalize('NFC'), 'i').test(text.normalize('NFC')))
export const amountSaid = (text: string) => amountIn(moneyIn(text) ?? '')

export const opens = (from: number) => lastDay(from, limit).at + 864e5
export const isOver = (from: number, now: number) => new Date(now).setHours(12, 0, 0, 0) >= opens(from)

// With its number an application is matched, so its reports go up without the queue.
export const reportsIn = ({ id, told }: Passport): Mine[] =>
  told.map(({ kind, at, amount, paid }) => ({ office: 'passport', kind, on: new Date(at).toLocaleDateString('en-CA'), amount, paid, state: id ? 'up' : 'checking', kept: true }))

export const started = (from: number, now: number, id?: string): Passport => ({ own: true, from, openedAt: now, id, told: [], acts: [{ what: 'sent', at: from }], drafts: {} })

function back(now: number, days: number) {
  const date = new Date(now)
  date.setHours(11, 20, 0, 0)
  while (daysUsed(date.getTime(), now) < days) date.setDate(date.getDate() - 1)
  return date.getTime()
}

// A made-up application on its fourth day. Replayed, it has nothing told yet.
export function freshPassport(now = Date.now(), replayed = false): Passport {
  const from = back(now, 4)
  const at = back(now, 1)
  return { ...started(from, from, '4122-000075823'), own: undefined, told: replayed ? [] : [{ kind: 'money', amount: 1500, paid: 'later', at }] }
}

// At the end the answer is asked again, unless it is already a yes or a no.
export const unsettled = ({ kind, paid }: Pick<Told, 'kind' | 'paid'>) => kind === 'money' && paid !== 'yes' && paid !== 'no'
export const settled = (told: Told[], paid?: Paid) => told.map((one) => (paid && unsettled(one) ? { ...one, paid } : one))

// The sample's clock, moved to the day after the last one.
export function moved(found: Passport, now: number): Passport {
  let from = found.from
  while (!isOver(from, now)) from -= 864e5
  const by = found.from - from
  const earlier = <T extends { at: number }>(item: T) => ({ ...item, at: item.at - by })
  return { ...found, from, openedAt: found.openedAt - by, told: found.told.map(earlier), acts: found.acts.map(earlier) }
}
