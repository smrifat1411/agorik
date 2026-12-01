import assert from 'node:assert/strict'
import test from 'node:test'
import { dayCount, daysUsed, lastDay } from './workdays.ts'

const at = (iso: string) => new Date(`${iso}T21:00`).getTime()
const end = (from: string, days: number) => {
  const { at: last, about } = lastDay(at(from), days)
  return `${new Date(last).toISOString().slice(0, 10)}${about ? ' about' : ''}`
}

test('Fridays, Saturdays and holidays do not count', () => {
  assert.equal(end('2026-12-01', 1), '2026-12-02')
  assert.equal(end('2026-12-03', 1), '2026-12-06')
  assert.equal(end('2026-12-15', 1), '2026-12-17')
  assert.equal(end('2026-12-01', 30), '2027-01-13')
})

test('a count that crosses a moon holiday or the end of the list is only about right', () => {
  assert.equal(end('2027-01-20', 3), '2027-01-26 about')
  assert.equal(end('2027-04-13', 1), '2027-04-15')
  assert.match(end('2027-12-30', 5), /about$/)
})

test('the first day is day 1, whatever the hour', () => {
  assert.equal(dayCount(at('2026-12-01'), at('2026-12-01')), 1)
  assert.equal(dayCount(new Date('2026-12-01T23:50').getTime(), new Date('2026-12-02T00:10').getTime()), 2)
})

test('the days used reach the limit on the last day', () => {
  const from = at('2026-12-01')
  assert.equal(daysUsed(from, from), 0)
  assert.equal(daysUsed(from, at('2026-12-06')), 3)
  assert.equal(daysUsed(from, lastDay(from, 30).at), 30)
})
