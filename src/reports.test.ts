import assert from 'node:assert/strict'
import test from 'node:test'
import { added, amountIn, choices, fits, ledger, named, officeById, reportsOf, type Mine } from './reports.ts'

const mine = (state: Mine['state'], office = 'passport'): Mine[] => [{ office, kind: 'money', on: '2026-12-01', amount: 500, state }]

test('a report that matches nothing stays off the board until it is checked', () => {
  assert.equal(ledger(mine('checking')).length, ledger([]).length)
  assert.equal(added('passport', 'money', mine('checking')), 0)
})

test('after the check it goes up, still marked as not verified', () => {
  const [first] = reportsOf('passport', mine('up'))
  assert.equal(first.on, '2026-12-01')
  assert.equal(first.proof, 'seen')
  assert.equal(added('passport', 'money', mine('up')), 1)
})

test('an office with fewer than three reports shows none of them', () => {
  assert.equal(reportsOf('land', []).length, 0)
  assert.equal(ledger([]).some(({ office }) => office === 'land'), false)
  assert.equal(reportsOf('land', mine('up', 'land')).length, 3)
})

test('only the joined office has reports matched in its own record', () => {
  assert.deepEqual([...new Set(ledger([]).filter(({ proof }) => proof === 'record').map(({ office }) => office))], ['bank'])
})

test('the amount is read in Bangla and English digits', () => {
  assert.equal(amountIn('১,৫০০ টাকা'), 1500)
  assert.equal(amountIn('2000'), 2000)
  assert.equal(amountIn(''), undefined)
})

const today = '2026-12-02'
const counted = (filter: Parameters<typeof fits>[1]) => ledger([]).filter((report) => fits(report, filter, today)).length

test('filters work together', () => {
  assert.equal(counted({}), ledger([]).length)
  assert.equal(counted({ area: 'chattogram', kind: 'money' }), 2)
  assert.equal(counted({ area: 'khulna', sort: 'Passport' }), 0)
})

test('an amount falls in one band, and a report without one in none', () => {
  const inBand = (amount?: number) => [1000, 5000, 10000, Infinity].filter((band) => fits({ office: 'brta', kind: 'money', on: today, proof: 'seen', amount }, { band }, today))
  assert.deepEqual([inBand(1000), inBand(1001), inBand(10001), inBand()], [[1000], [5000], [Infinity], []])
})

test('the last 7 days start 7 days ago', () => {
  const on = (day: string) => fits({ office: 'bank', kind: 'late', on: day, proof: 'seen' }, { days: 7 }, today)
  assert.deepEqual([on('2026-11-25'), on('2026-11-24')], [true, false])
})

test('a choice that leaves nothing is not offered', () => {
  const areas = choices('area', { sort: 'BRTA' }, counted)
  assert.deepEqual(areas.map(({ value }) => value), ['chattogram'])
  assert.equal(areas[0].n, counted({ sort: 'BRTA' }))
})

test('an office is found by name, service or division in either language', () => {
  const brta = officeById('brta')!
  for (const query of ['বিআরটিএ', 'brta', 'ড্রাইভিং লাইসেন্স', 'চট্টগ্রাম', 'chattogram licence', '']) assert.ok(named(brta, query), query)
  assert.ok(!named(brta, 'পাসপোর্ট'))
})

test('paid, refused and not yet are told apart, and a report without money has no answer', () => {
  assert.deepEqual([counted({ paid: 'yes' }), counted({ paid: 'no' }), counted({ paid: 'yes', kind: 'late' })], [4, 2, 0])
  assert.equal(ledger([{ office: 'passport', kind: 'money', on: today, paid: 'no', state: 'up' }])[0].paid, 'no')
})
