import { useSyncExternalStore } from 'react'
import { kept } from './store'

// The sample joined office: its news comes by itself, the citizen only answers.
export const news = ['reached', 'accepted', 'matched', 'probe', 'done'] as const
export type News = (typeof news)[number]
export type Bank = { filedAt: number; came: { what: News; at: number }[]; got?: 'yes' | 'no'; told?: number; cell?: 'yes' | 'no'; rating?: string }

export const limit = 10
export const longest = 45
export const reference = 'NB-12048'

const minute = 60_000
const day = 1440 * minute

function fresh(): Bank {
  const filedAt = Date.now() - 3 * day
  return {
    filedAt,
    came: [
      { what: 'reached', at: filedAt + minute },
      { what: 'accepted', at: filedAt + 190 * minute },
      { what: 'matched', at: filedAt + day },
    ],
  }
}

export const bank = kept<Bank>('sampleBank', fresh())
export const replay = () => bank.set(fresh())
export const useBank = () => useSyncExternalStore(bank.subscribe, bank.get)

// The first day is not counted, as in the bank's 10 days.
export const bankDay = (from: number, now: number) => Math.round((new Date(now).setHours(12, 0, 0, 0) - new Date(from).setHours(12, 0, 0, 0)) / day)
export const isOver = ({ got, cell }: Bank) => got === 'yes' || cell === 'yes'
