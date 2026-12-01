import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { answers, chipFor, understand } from './answers.ts'
import { answerOf, listed, rowNamed, rows, search, sections } from './services.ts'
import { suggest } from './suggestions.ts'

const found = (query: string) => search(query).flatMap(({ rows }) => rows.map(({ id }) => id))

test('every row opens a page or a card with a way on and a source', () => {
  for (const { id, to } of rows) {
    if (to) continue
    const { actions, next, source } = answerOf(id)
    assert.ok(actions.length > 0 && source, id)
    // applied opens a form, not a card.
    for (const step of next) if (typeof step === 'string' && step !== 'applied') assert.ok(chipFor[step] && answerOf(step), `${id} → ${step}`)
  }
})

test('no id and no name is used twice', () => {
  assert.equal(new Set(sections.map(({ id }) => id)).size, sections.length)
  assert.equal(new Set(rows.map(({ id }) => id)).size, rows.length)
  assert.equal(new Set(rows.map(({ name }) => name[0])).size, rows.length)
  for (const { id, answer } of rows) if (answer) assert.ok(!(id in answers), id)
})

test('a home tile has its section', () => {
  for (const id of readFileSync('src/Home.tsx', 'utf8').matchAll(/#\/services\/(\w+)/g)) assert.ok(sections.some((section) => section.id === id[1]), id[1])
})

test('finds by name, by section and by number in either digits', () => {
  assert.ok(found('পাসপোর্ট').includes('passport'))
  assert.ok(found('driving').includes('licence'))
  assert.equal(found('ভর্তি').length, sections.find(({ id }) => id === 'education')!.rows.length)
  assert.ok(found('১৬৯৯৯').includes('bill'))
  assert.ok(found('16999').includes('bill'))
  assert.deepEqual(found('xyz'), [])
})

test('treats both spellings of য় alike', () => {
  assert.deepEqual(found('বয়স্ক'), found('বয়স্ক'))
  assert.equal(rowNamed('বয়স্ক, বিধবা ও প্রতিবন্ধী ভাতা')?.id, 'allowance')
})

test('a sentence finds its row', () => {
  assert.deepEqual(listed('গরু অসুস্থ, কী করব?'), ['vet'])
  assert.deepEqual(listed('জন্ম নিবন্ধন করতে চাই'), ['birth'])
  assert.deepEqual(listed('পাশের বাসায় সারারাত জোরে গান বাজে'), [])
})

test('every suggestion on home ends in a card or a page', () => {
  const { home } = JSON.parse(readFileSync('src/locales/bn.json', 'utf8'))
  for (const [id, text] of Object.entries<string>(home.suggestions)) {
    const hit = suggest(text).find((one) => one.id === id)
    if (!hit || hit.to !== '#/answer') continue
    const { ids, trouble } = understand(text)
    assert.ok(rowNamed(text) || ids.length > 0 || trouble || listed(text).length > 0, text)
  }
})
