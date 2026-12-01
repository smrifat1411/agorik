import assert from 'node:assert/strict'
import test from 'node:test'
import { progress } from './case.ts'
import { freshNight, hear, moneyIn, reopened, solved, tracksOf } from './night.ts'
import { daysUsed } from './workdays.ts'

test('one told night becomes the wrongs it names', () => {
  const { story } = freshNight()
  assert.deepEqual(story!.wrongs, ['held', 'notGiven', 'tip'])
  assert.equal(moneyIn(story!.told), '২০০ টাকা')
  assert.deepEqual(hear('কিছু না'), [])
})

test('each wrong goes to its own office', () => {
  assert.deepEqual(tracksOf({ wrongs: ['held'] }), ['thana'])
  assert.deepEqual(tracksOf({ wrongs: ['held'], who: 'staff' }), ['thana', 'hospital'])
  assert.deepEqual(tracksOf({ wrongs: ['rude'] }), ['hospital'])
})

test('the two tracks keep their own steps, whatever day the sample is opened', () => {
  for (let day = 0; day < 14; day++) {
    const now = new Date(2026, 11, 1 + day, 15).getTime()
    const night = freshNight(now)
    const thana = progress(night, 'thana')
    const hospital = progress(night, 'hospital')
    assert.deepEqual([thana.rung, thana.seen?.text], [0, 'taken'])
    assert.deepEqual([hospital.rung, hospital.number], [1, '204176'])
    assert.equal(daysUsed(hospital.sent!, now), 6)
    assert.equal(progress(night).closed, undefined)
  }
})

test('the case closes with its last open office, and reopening opens both again', () => {
  const one = solved(freshNight(), 'thana', 1e13)
  assert.equal(progress(one, 'thana').closed, 'solved')
  assert.equal(progress(one).closed, undefined)
  const both = solved(one, 'hospital', 1e13 + 1)
  assert.equal(progress(both).closed, 'solved')
  const again = reopened(both, 1e13 + 2)
  assert.deepEqual([progress(again).closed, progress(again, 'thana').closed, progress(again, 'hospital').closed], [undefined, undefined, undefined])
  assert.equal(progress(again, 'hospital').rung, 1)
})

test('a night with one office closes as soon as that office is solved', () => {
  const night = freshNight()
  const alone = { ...night, story: { ...night.story!, wrongs: ['held' as const], who: 'outside' as const } }
  assert.equal(progress(solved(alone, 'thana', 1e13)).closed, 'solved')
})
