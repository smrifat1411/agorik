import type { Phone, Service } from './numbers'

export type Entry = { what: 'call' | 'no' | 'came'; at: number; phone?: string }
export type Waiting = {
  id: number
  service: Service
  stage: 'waiting' | 'came' | 'good' | 'late'
  last: string
  log: Entry[]
  complaint?: 'late' | 'never'
  // Asked after the answer; nothing goes to the board unless it is true.
  shared?: boolean
}
// One open call for each situation, kept on this phone.
export type Waits = Record<string, Waiting>

// Never for violence, a lost child, distress or money: phones are shared.
const waitsFor = ['fire', 'road', 'ill', 'theft', 'disaster', 'hazard']

export function called(waits: Waits, situation: string, phone: Phone, at: number): Waits {
  const open = waits[situation]?.stage === 'waiting' ? waits[situation] : undefined
  const service = open?.service ?? phone.service
  if (!waitsFor.includes(situation) || !service) return waits
  const log = [...(open?.log ?? []), { what: 'call' as const, at, phone: phone.id }]
  return { ...waits, [situation]: { ...open, id: open?.id ?? at, service, stage: 'waiting', last: phone.id, log } }
}

// "লাগেনি": the call never went through, so it leaves the record.
export function notReached(waits: Waits, situation: string, phone: string): Waits {
  const wait = waits[situation]
  const index = wait?.stage === 'waiting' ? wait.log.findLastIndex((entry) => entry.what === 'call' && entry.phone === phone) : -1
  if (index < 0) return waits
  const log = wait.log.toSpliced(index, 1)
  const last = log.findLast((entry) => entry.what === 'call')?.phone
  if (last) return { ...waits, [situation]: { ...wait, log, last } }
  return wait.complaint ? waits : without(waits, situation)
}

export function answered(waits: Waits, situation: string, answer: 'no' | 'came' | 'inTime' | 'late' | 'complain', at: number): Waits {
  const wait = waits[situation]
  if (!wait) return waits
  const next: Waiting =
    answer === 'no' ? { ...wait, log: [...wait.log, { what: 'no', at }] }
    : answer === 'came' ? { ...wait, stage: 'came', log: [...wait.log, { what: 'came', at }] }
    : answer === 'inTime' ? { ...wait, stage: 'good' }
    : answer === 'late' ? { ...wait, stage: 'late', complaint: 'late' }
    : { ...wait, complaint: 'never' }
  return { ...waits, [situation]: next }
}

export function share(waits: Waits, situation: string, yes: boolean): Waits {
  const wait = waits[situation]
  return wait ? { ...waits, [situation]: { ...wait, shared: yes } } : waits
}

export const saidNo = (wait: Waiting) => wait.log.some((entry) => entry.what === 'no')

// The number that had been called when the citizen last said "এখনো আসেনি".
export function calledBeforeNo({ log }: Waiting) {
  const no = log.findLastIndex((entry) => entry.what === 'no')
  return log.slice(0, Math.max(no, 0)).findLast((entry) => entry.what === 'call')?.phone
}

export function without(waits: Waits, situation: string): Waits {
  const { [situation]: _, ...rest } = waits
  return rest
}
