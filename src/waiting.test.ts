import assert from 'node:assert/strict'
import test from 'node:test'
import { national, placeById, placesReady, sampleId } from './numbers.ts'
import { answered, called, calledBeforeNo, notReached, saidNo, share } from './waiting.ts'

await placesReady
const sample = placeById(sampleId)!
const [first, second] = sample.fire

test('a call opens the waiting line, a second call joins it', () => {
  let waits = called({}, 'fire', first, 1)
  waits = called(waits, 'fire', second, 2)
  assert.equal(waits.fire.last, second.id)
  assert.equal(waits.fire.log.length, 2)
})

test('keeps nothing for violence, a lost child, distress or money', () => {
  for (const situation of ['violence', 'child', 'mind', 'money']) assert.deepEqual(called({}, situation, sample.thana[0], 1), {})
  assert.deepEqual(called({}, 'other', national.emergency999, 1), {})
})

test('999 joins an open line but does not open one', () => {
  assert.deepEqual(called({}, 'fire', national.emergency999, 1), {})
  const waits = called(called({}, 'fire', first, 1), 'fire', national.emergency999, 2)
  assert.equal(waits.fire.service, 'fire')
})

test('a call that did not go through leaves the record', () => {
  assert.deepEqual(notReached(called({}, 'fire', first, 1), 'fire', first.id), {})
  const waits = notReached(called(called({}, 'fire', first, 1), 'fire', second, 2), 'fire', second.id)
  assert.equal(waits.fire.last, first.id)
  const told = answered(called({}, 'fire', first, 1), 'fire', 'no', 2)
  assert.deepEqual(notReached(told, 'fire', first.id), {})
})

test('the line stays after "not yet", and only then offers a complaint', () => {
  let waits = called({}, 'fire', first, 1)
  assert.equal(saidNo(waits.fire), false)
  waits = answered(waits, 'fire', 'no', 2)
  assert.equal(waits.fire.stage, 'waiting')
  assert.equal(saidNo(waits.fire), true)
})

test('the next-numbers list skips the number already called, not the one being called now', () => {
  let waits = answered(called({}, 'fire', first, 1), 'fire', 'no', 2)
  assert.equal(calledBeforeNo(waits.fire), first.id)
  waits = called(waits, 'fire', second, 3)
  assert.equal(calledBeforeNo(waits.fire), first.id)
})

test('an answer is shared only when the citizen says yes', () => {
  const waits = answered(answered(called({}, 'fire', first, 1), 'fire', 'came', 2), 'fire', 'inTime', 3)
  assert.equal(waits.fire.shared, undefined)
  assert.equal(share(waits, 'fire', false).fire.shared, false)
  assert.equal(share(waits, 'fire', true).fire.shared, true)
})
