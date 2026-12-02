import assert from 'node:assert/strict'
import test from 'node:test'
import { progress } from './case.ts'
import { passportDraft } from './draft.ts'
import { passportRungs } from './ladder.ts'
import { amountSaid, freshPassport, hear, isOver, limit, moved, opens, reportsIn, settled, started } from './passport.ts'
import { daysUsed, lastDay } from './workdays.ts'

const at = (iso: string) => new Date(`${iso}T15:00`).getTime()

test('what was said becomes a kind and an amount', () => {
  assert.deepEqual(hear('ফাইলের জন্য অফিসে ১৫০০ টাকা চেয়েছে'), ['money'])
  assert.equal(amountSaid('ফাইলের জন্য অফিসে ১৫০০ টাকা চেয়েছে'), 1500)
  assert.deepEqual(hear('কাগজ ফেরত দিয়েছে, পরিচিত একজনকে আগে দিয়েছে'), ['papers', 'known'])
  assert.deepEqual(hear('কবে পাব?'), [])
})

test('the last day is still in time, the day after it is not', () => {
  const from = at('2026-12-01')
  const last = lastDay(from, limit).at
  assert.equal(isOver(from, new Date(last).setHours(23, 0)), false)
  assert.equal(isOver(from, opens(from)), true)
})

test('the sample is on day 4, and moved it is just past its last day', () => {
  for (const now of [at('2026-12-01'), at('2026-12-04'), at('2026-12-19')]) {
    assert.equal(daysUsed(freshPassport(now).from, now), 4)
    const late = moved(freshPassport(now), now)
    assert.equal(isOver(late.from, now), true)
    assert.equal(isOver(late.from, now - 5 * 864e5), false)
    assert.equal(late.acts[0].at, late.from)
  }
})

test('a report goes up at once only with the application number', () => {
  const found = { ...started(at('2026-12-01'), at('2026-12-02')), told: [{ kind: 'money' as const, at: at('2026-12-02'), amount: 1500 }] }
  assert.equal(reportsIn(found)[0].state, 'checking')
  assert.equal(reportsIn({ ...found, id: '4122' })[0].state, 'up')
})

test('the days come first, then the call, then GRS with the facts in its draft', () => {
  const found = freshPassport(at('2026-12-01'))
  assert.equal(passportRungs[progress(found).rung].days, limit)
  const late = { ...found, acts: [...found.acts, { what: 'no' as const, at: 1 }, { what: 'no' as const, at: 2 }] }
  assert.equal(passportRungs[progress(late).rung].days, 30)
  assert.match(passportDraft(late, 2), /১,৫০০ টাকা/)
  assert.match(passportDraft(late, 2), /৪১২২-০০০০৭৫৮২৩/)
})

test('the last answer fills what was open, and never changes a yes or a no', () => {
  const told = (['later', undefined, 'yes', 'no'] as const).map((paid) => ({ kind: 'money' as const, at: 1, paid }))
  assert.deepEqual(settled([...told, { kind: 'papers', at: 1 }], 'no').map(({ paid }) => paid), ['no', 'no', 'yes', 'no', undefined])
  assert.deepEqual(settled(told, undefined), told)
})

test('whether it was paid never goes into the letter the citizen signs', () => {
  const found = freshPassport(at('2026-12-01'))
  const letter = (paid?: 'yes' | 'no') => passportDraft({ ...found, told: found.told.map((one) => ({ ...one, paid })) }, 2)
  assert.equal(letter('yes'), letter())
  assert.equal(letter('no'), letter())
})
