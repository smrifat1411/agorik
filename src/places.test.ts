import assert from 'node:assert/strict'
import test from 'node:test'
import { districts, phoneById, placeById, placesReady, sampleId } from './numbers.ts'

await placesReady
const sample = placeById(sampleId)!
const places = districts.flatMap(({ whole, towns, city }) => [...towns, ...city, whole])

test('every district, and the sample area as the app has shown it', () => {
  assert.equal(districts.length, 64)
  assert.deepEqual(sample.name, ['নরসিংদী সদর', 'Narsingdi Sadar'])
  assert.deepEqual(sample.fire.map(({ number }) => number), ['01901020902', '01901020904'])
  assert.deepEqual(sample.thana.map(({ number }) => number), ['01320091380', '01320091541'])
  assert.equal(phoneById('police-0137')?.number, '01320091380')
  assert.equal(phoneById('hosp-0247')?.number, '01701248152')
})

test('every number can be dialled', () => {
  for (const { fire, thana, thanaMore, hospital, hospitalMore, others = [] } of places)
    for (const { number } of [...fire, ...thana, ...thanaMore, ...hospital, ...hospitalMore, ...others]) assert.match(number, /^0\d{7,10}$/)
})

test('ids are unique, so a saved place or call finds its own', () => {
  assert.equal(new Set(places.map(({ id }) => id)).size, places.length)
})

test('an area without its own falls to the Sadar; a whole district lists the rest by upazila', () => {
  const narsingdi = districts.find(({ name }) => name[1] === 'Narsingdi')!
  assert.equal(narsingdi.whole.fire[0].id, sample.fire[0].id)
  assert.ok(narsingdi.whole.others!.every(({ sub }) => sub))
  assert.equal(narsingdi.whole.others!.filter(({ service }) => service === 'fire').length, 5)
  const dhaka = districts.find(({ name }) => name[1] === 'Dhaka')!
  assert.equal(dhaka.city.length, 50)
  assert.ok(dhaka.city.every(({ thana }) => thana[0].metro))
  assert.equal(placeById('t0101')?.hospital[0].id, 'hosp-0164')
})
