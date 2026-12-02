import assert from 'node:assert/strict'
import test from 'node:test'
import { localNumber, whereAmI } from './danger.ts'
import { datesIn } from './dates.ts'
import { placeById, placesReady, sampleId } from './numbers.ts'
import type { Waits } from './waiting.ts'

await placesReady
const narsingdi = placeById(sampleId)!
// Uttara West, a Dhaka city thana: its own thana and hospital, no fire station of its own.
const uttara = placeById('t0101')!
const fire: Waits = { fire: { id: 1, service: 'fire', stage: 'waiting', last: 'x', log: [] } }

test('the last location wins over a hand-picked area, however old', () => {
  const at = Date.now() - 3 * 24 * 3600_000
  assert.deepEqual(whereAmI({ id: uttara.id, at }, narsingdi), { place: uttara, at })
  assert.deepEqual(whereAmI(null, narsingdi), { place: narsingdi })
  assert.deepEqual(whereAmI(null), { place: undefined })
  assert.deepEqual(whereAmI({ id: 'gone', at }, narsingdi), { place: narsingdi })
})

test('the thana of that place, the fire station for a fire, 999 only without a place', () => {
  assert.equal(localNumber(uttara, {}).id, uttara.thana[0].id)
  assert.equal(localNumber(narsingdi, fire).id, narsingdi.fire[0].id)
  assert.equal(localNumber(uttara, fire).number, '102')
  assert.equal(localNumber(undefined, fire).number, '999')
  assert.equal(localNumber(undefined, {}).number, '999')
})

test('the age of a location is told as it is', () => {
  const ago = datesIn('bn').ago
  assert.equal(ago(Date.now()), 'এখন')
  assert.equal(ago(Date.now() - 125_000), '২ মিনিট আগে')
  assert.equal(ago(Date.now() - 3 * 3600_000), '৩ ঘণ্টা আগে')
  assert.equal(ago(Date.now() - 49 * 3600_000), '২ দিন আগে')
  assert.equal(datesIn('en').ago(Date.now() - 125_000), '2 minutes ago')
})
