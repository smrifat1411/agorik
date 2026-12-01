import assert from 'node:assert/strict'
import test from 'node:test'
import { added, amountIn, ledger, reportsOf, type Mine } from './reports.ts'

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
