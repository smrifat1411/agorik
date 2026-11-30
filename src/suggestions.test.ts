import assert from 'node:assert/strict'
import test from 'node:test'
import { suggest } from './suggestions.ts'

const ids = (text: string) => suggest(text).map(({ id }) => id)

test('finds a service in Bangla, Banglish and English', () => {
  assert.ok(ids('নাম').includes('mutation'))
  assert.ok(ids('amar jomi').includes('mutation'))
  assert.ok(ids('Passport').includes('passport'))
})

test('treats both spellings of য় alike', () => {
  assert.deepEqual(ids('ব\u09AF\u09BCস্ক'), ['oldAge'])
  assert.deepEqual(ids('ব\u09DFস্ক'), ['oldAge'])
})

test('stays quiet on one letter and on unknown words, shows three at most', () => {
  assert.deepEqual(ids(' প '), [])
  assert.deepEqual(ids('xyz'), [])
  assert.equal(ids('জমি শিশু রেল ঘুষ').length, 3)
})

test('never drops danger behind other matches', () => {
  assert.equal(ids('জমি ভাতা রেল বিল আগুন')[0], 'fire')
})
