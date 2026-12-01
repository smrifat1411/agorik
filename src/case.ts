import type { Waiting } from './waiting'
import { daysUsed } from './workdays.ts'

export type TrackId = 'thana' | 'hospital'
export type Act = { what: 'sent' | 'number' | 'seen' | 'no' | 'solved' | 'rated' | 'note' | 'closed' | 'reopened'; at: number; text?: string; track?: TrackId }

export const wrongs = ['held', 'notGiven', 'tip', 'oxygen', 'broker', 'rude'] as const
export type Wrong = (typeof wrongs)[number]
// What the citizen told about one night; the ambulance case only.
export type Story = {
  told?: string
  wrongs: Wrong[]
  ok?: boolean
  who?: 'staff' | 'outside' | 'unknown'
  patient?: 'parent' | 'spouse' | 'child' | 'other'
  asked?: 'who' | 'all'
}
export type Case = Waiting & { situation: string; openedAt: number; acts: Act[]; drafts: Record<string, string>; story?: Story }

// A case outlives its waiting line.
export function filed(cases: Case[], situation: string, wait: Waiting, at: number): Case[] {
  const old = cases.find(({ id }) => id === wait.id)
  return [...cases.filter((found) => found !== old), { openedAt: at, acts: [], drafts: {}, ...old, ...wait, situation }]
}

export const outcome = ({ stage }: Waiting) => (stage === 'waiting' ? 'never' : stage === 'late' ? 'late' : 'came')

export type Progress = { rung: number; sent?: number; number?: string; seen?: Act; closed?: 'solved' | 'closed'; closedAt?: number; rated: boolean }

export function step(now: Progress, act: Act): Progress {
  const { what, at, text } = act
  switch (what) {
    case 'sent': return { ...now, sent: at, number: undefined, seen: undefined }
    case 'number': return { ...now, number: text }
    case 'seen': return { ...now, seen: act }
    case 'no': return { ...now, rung: now.rung + 1, sent: undefined, number: undefined, seen: undefined }
    case 'solved':
    case 'closed': return { ...now, closed: what, closedAt: at, rated: false }
    case 'reopened': return { ...now, closed: undefined, closedAt: undefined }
    case 'rated': return { ...now, rated: true }
    case 'note': return now
  }
}

export const rungState = ({ rung, sent, closed }: Progress, index: number) =>
  index < rung || (closed === 'solved' && index === rung && sent !== undefined) ? 'done' : index === rung && !closed ? 'now' : 'ahead'

// One part for each rung: 1 is done, 0 is ahead, between them the share of the days used.
export const partsOf = (rungs: { days?: number }[], { rung, sent, closed }: Progress) =>
  rungs.map(({ days }, index) =>
    closed === 'solved' || index < rung ? 1
    : index > rung ? 0
    : sent && days ? Math.min(0.96, daysUsed(sent, Date.now()) / days)
    : sent ? 0.5
    : 0,
  )

export const start: Progress = { rung: 0, rated: false }
export const progress = ({ acts }: Pick<Case, 'acts'>, track?: TrackId) => acts.filter((act) => act.track === track).reduce(step, start)
