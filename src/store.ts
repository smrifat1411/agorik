import { useSyncExternalStore } from 'react'
import type { Mine } from './reports'
import { filed, type Case } from './case'
import { freshNight, sampleId } from './night'
import { places } from './numbers'
import { without, type Waits } from './waiting'

export function kept<T>(key: string, empty: T) {
  const listeners = new Set<() => void>()
  let value = empty
  try {
    value = JSON.parse(localStorage.getItem(key) ?? '') as T
  } catch {}

  return {
    get: () => value,
    set(next: T) {
      value = next
      try {
        localStorage.setItem(key, JSON.stringify(next))
      } catch {}
      listeners.forEach((listener) => listener())
    },
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
  }
}

export const waits = kept<Waits>('waiting', {})
export const cases = kept<Case[]>('emergencyCases', [])
// The sample case, beside the citizen's own.
export const night = kept<Case>('sampleNight', freshNight())
export const replayNight = () => night.set(freshNight(Date.now(), true))
export const reports = kept<Mine[]>('boardReports', [])
// An area id, 'later' when the citizen skipped it, null before the first answer.
export const area = kept<string | null>('area', null)

// An open case follows its waiting line.
export function follow(next: Waits, situation: string) {
  waits.set(next)
  const wait = next[situation]
  if (wait?.complaint) cases.set(filed(cases.get(), situation, wait, Date.now()))
}

export function changeCase(id: number, change: (found: Case) => Case) {
  if (id === sampleId) night.set(change(night.get()))
  else cases.set(cases.get().map((found) => (found.id === id ? change(found) : found)))
}

// When the citizen closes the case, its waiting line stops asking.
export function stopAsking({ id, situation }: Case) {
  if (waits.get()[situation]?.id === id) waits.set(without(waits.get(), situation))
}

export const useCases = () => useSyncExternalStore(cases.subscribe, cases.get)
export const useNight = () => useSyncExternalStore(night.subscribe, night.get)
export const useWaits = () => useSyncExternalStore(waits.subscribe, waits.get)
export const useReports = () => useSyncExternalStore(reports.subscribe, reports.get)
export const useArea = () => useSyncExternalStore(area.subscribe, area.get)
export const usePlace = () => {
  const id = useArea()
  return places.find((place) => place.id === id)
}
