import { progress, type Act, type Case, type Story, type TrackId, type Wrong } from './case.ts'
import { daysUsed } from './workdays.ts'

// Keyword list for the mockup.
const words: Record<Wrong, string[]> = {
  held: ['আটক', 'blocked', 'stopped'],
  notGiven: ['অ্যাম্বুলেন্স চাই', 'অ্যাম্বুলেন্স দেয়নি', 'সরকারি অ্যাম্বুলেন্স', 'government ambulance'],
  tip: ['বকশিশ', 'টাকা নিয়েছে', 'টাকাও নিয়েছে', 'বাড়তি টাকা', 'ট্রলি', 'trolley', 'bribe'],
  oxygen: ['অক্সিজেন', 'oxygen'],
  broker: ['দালাল', 'broker'],
  rude: ['খারাপ ব্যবহার', 'গালি', 'rude'],
}

const plain = (text: string) => text.toLowerCase().normalize('NFC')

export const hear = (text: string): Wrong[] =>
  (Object.keys(words) as Wrong[]).filter((wrong) => words[wrong].some((word) => plain(text).includes(plain(word))))

// "২০০ টাকা" or "200 taka", as the citizen said it.
export const moneyIn = (text = '') => text.match(/[০-৯\d][০-৯\d,]* ?(টাকা|taka)/i)?.[0]

export const bribed = ({ wrongs }: Story) => wrongs.includes('tip') || wrongs.includes('oxygen')

export function tracksOf({ wrongs, who }: Story): TrackId[] {
  const hospital = who === 'staff' || wrongs.some((wrong) => wrong !== 'held')
  return [...(wrongs.includes('held') ? ['thana' as const] : []), ...(hospital ? ['hospital' as const] : [])]
}

export const tracksIn = ({ story }: Case) => (story ? tracksOf(story) : [])

// The case closes when its last open office is solved.
export function solved(found: Case, track: TrackId, at: number): Case {
  const acts: Act[] = [...found.acts, { what: 'solved', at, track }]
  const now = { ...found, acts }
  return tracksIn(now).every((id) => progress(now, id).closed) ? { ...now, acts: [...acts, { what: 'solved', at }] } : now
}

// Reopening the case reopens the offices it was solved at.
export const reopened = (found: Case, at: number): Case => ({
  ...found,
  acts: [...found.acts, { what: 'reopened', at }, ...tracksIn(found).filter((id) => progress(found, id).closed).map((track): Act => ({ what: 'reopened', at, track }))],
})

export const sampleId = 1

// A made-up case: the thana took the written complaint, the hospital's complaint is on GRS, day 6 of 30.
// Replayed, it starts last night, with nothing told yet.
export function freshNight(now = Date.now(), replayed = false): Case {
  const ago = (days: number, hour: number, minute: number) => {
    const date = new Date(now)
    date.setDate(date.getDate() - days)
    date.setHours(hour, minute, 0, 0)
    return date.getTime()
  }
  let filed = 0
  while (daysUsed(ago(filed, 12, 0), now) < 6) filed++
  const night = replayed ? 1 : filed + 3
  const told = 'আব্বাকে বিভাগীয় হাসপাতালে নিতে বলেছিল। সরকারি অ্যাম্বুলেন্স চাইলাম, দেয়নি। বাইরের একটা ভাড়া করলাম, গেটে কয়েকজন আটকে দিল। ট্রলিতে তোলার জন্য ২০০ টাকাও নিয়েছে।'
  return {
    id: sampleId,
    service: 'health',
    stage: 'late',
    situation: 'ill',
    complaint: 'late',
    last: 'thanaNarsingdi',
    log: [
      { what: 'call', at: ago(night, 21, 40), phone: 'hospitalNarsingdi' },
      { what: 'call', at: ago(night, 21, 52), phone: 'thanaNarsingdi' },
      { what: 'no', at: ago(night, 22, 5) },
      { what: 'came', at: ago(night, 22, 40) },
    ],
    openedAt: ago(night, 22, 41),
    acts: replayed ? [] : [
      { track: 'thana', what: 'sent', at: ago(night - 1, 10, 15) },
      { track: 'thana', what: 'seen', at: ago(night - 1, 10, 40), text: 'taken' },
      { track: 'hospital', what: 'sent', at: ago(night - 1, 11, 0) },
      { track: 'hospital', what: 'no', at: ago(filed, 9, 30) },
      { track: 'hospital', what: 'sent', at: ago(filed, 12, 0) },
      { track: 'hospital', what: 'number', at: ago(filed, 12, 1), text: '204176' },
    ],
    drafts: {},
    story: replayed ? undefined : { told, wrongs: hear(told), ok: true, who: 'outside', patient: 'parent', asked: 'all' },
  }
}
