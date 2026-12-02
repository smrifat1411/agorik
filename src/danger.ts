import { national, placeById, type Phone, type Place } from './numbers.ts'
import type { Waits } from './waiting.ts'

// The last location this phone had, and when.
export type Fix = { id: string; at: number }

// Where the citizen is: the last location, however old, else the area they picked by hand.
export function whereAmI(fix: Fix | null, picked?: Place, find = placeById): { place?: Place; at?: number } {
  const place = find(fix?.id)
  return place ? { place, at: fix!.at } : { place: picked }
}

// One local number that fits the danger: the fire station when a fire was called in (102 where the area has none), else the thana. 999 only when no place is known.
export const localNumber = (place: Place | undefined, waits: Waits): Phone =>
  place && waits.fire?.stage === 'waiting' ? (place.fire[0] ?? national.fire102) : (place?.thana[0] ?? national.emergency999)
