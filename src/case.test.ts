import assert from 'node:assert/strict'
import test from 'node:test'
import { filed, outcome, progress, rungState, type Act, type Case } from './case.ts'
import { placeById, placesReady, sampleId } from './numbers.ts'
import { answered, called, notReached, without } from './waiting.ts'

await placesReady
const sample = placeById(sampleId)!
const [first, second] = sample.fire
const told = answered(answered(called({}, 'fire', first, 1), 'fire', 'no', 2), 'fire', 'complain', 3)

function after(...acts: (Act['what'] | [Act['what'], string])[]) {
  const [found] = filed([], 'fire', told.fire, 3)
  return progress({ ...found, acts: acts.map((act, i) => (typeof act === 'string' ? { what: act, at: 10 + i } : { what: act[0], at: 10 + i, text: act[1] })) })
}

test('late opens a case, and closing the line or calling again does not lose it', () => {
  const late = answered(answered(called({}, 'fire', first, 1), 'fire', 'came', 2), 'fire', 'late', 3)
  const cases = filed([], 'fire', late.fire, 3)
  assert.equal(outcome(cases[0]), 'late')
  const again = answered(called(without(late, 'fire'), 'fire', first, 9), 'fire', 'complain', 10)
  assert.equal(filed(cases, 'fire', again.fire, 10).length, 2)
})

test('a case follows its line and keeps its own steps', () => {
  const cases: Case[] = filed([], 'fire', told.fire, 3).map((found) => ({ ...found, acts: [{ what: 'sent', at: 4 }] }))
  const late = answered(answered(called(told, 'fire', second, 5), 'fire', 'came', 6), 'fire', 'late', 7)
  const [found, ...rest] = filed(cases, 'fire', late.fire, 7)
  assert.equal(rest.length, 0)
  assert.equal(found.complaint, 'late')
  assert.equal(found.openedAt, 3)
  assert.equal(found.acts.length, 1)
})

test('taking back the first call does not make a second case', () => {
  const line = called(told, 'fire', second, 5)
  const cases = filed([], 'fire', line.fire, 5)
  assert.equal(filed(cases, 'fire', notReached(line, 'fire', first.id).fire, 6).length, 1)
})

test('"not solved" opens the next rung and forgets the last number', () => {
  assert.equal(after('sent').rung, 0)
  assert.equal(after('sent', 'no', 'sent', ['number', '12']).number, '12')
  const now = after('sent', 'no', 'sent', ['number', '12'], ['seen', 'probe'], 'no')
  assert.deepEqual([now.rung, now.sent, now.number, now.seen], [2, undefined, undefined, undefined])
})

test('"solved" closes at once, before the satisfaction question', () => {
  const now = after('sent', 'solved')
  assert.equal(now.closed, 'solved')
  assert.equal(now.rated, false)
  assert.equal(after('sent', 'solved', ['rated', 'ok']).rated, true)
})

test('a closed case opens again at the same rung', () => {
  const now = after('sent', 'no', 'sent', 'closed', 'reopened')
  assert.deepEqual([now.closed, now.rung, now.sent], [undefined, 1, 12])
})

test('a solved case marks only the rungs that were used', () => {
  const now = after('sent', 'no', 'sent', 'solved')
  assert.deepEqual([0, 1, 2, 3].map((index) => rungState(now, index)), ['done', 'done', 'ahead', 'ahead'])
  assert.deepEqual([0, 1].map((index) => rungState(after('sent'), index)), ['now', 'ahead'])
})
