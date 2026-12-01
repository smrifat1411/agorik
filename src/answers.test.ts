import assert from 'node:assert/strict'
import test from 'node:test'
import { answers, askedFor, chipFor, routeOf, understand } from './answers.ts'

test('finds the service and the trouble in one sentence', () => {
  assert.deepEqual(understand('পাসপোর্টে কী কাগজ লাগে?').ids, ['passport'])
  assert.deepEqual(understand('পাসপোর্ট করতে চাই').ids, ['passport'])
  assert.deepEqual(understand('তহসিল অফিসে নামজারির জন্য ৫০০০ টাকা চাইছে। সরকারি ফি কত?').ids, ['landExtra'])
  assert.deepEqual(understand('amar jomi kaj stuck').ids, ['landLate'])
})

test('keeps only the trouble when no service is named', () => {
  assert.deepEqual(understand('অফিস খরচ চাইছে, দেব?'), { ids: [], trouble: 'Extra' })
  assert.deepEqual(understand('এক মাস ধরে ঘুরাচ্ছে'), { ids: [], trouble: 'Late' })
  assert.deepEqual(understand('ঘুষ বা হয়রানি'), { ids: [], trouble: 'Extra' })
})

test('a scam call is not an office asking for money', () => {
  assert.deepEqual(understand('বিকাশ থেকে ফোন করে পিন চাইছে').ids, ['scam'])
  assert.deepEqual(understand('পাশের বাসায় সারারাত জোরে গান বাজে'), { ids: [], trouble: undefined })
})

test('danger goes to its numbers, papers for afterwards do not', () => {
  assert.equal(routeOf('মেলায় মেয়েকে খুঁজে পাচ্ছি না'), '#/emergency/child')
  assert.equal(routeOf('মেলায় মেয়েকে খুঁজে পাচ্ছি না'), '#/emergency/child')
  assert.equal(routeOf('রেললাইন ভাঙা দেখছি'), '#/emergency/hazard')
  assert.equal(routeOf('আগুনে ক্ষতি হয়েছে, সরকারি সাহায্য পাব কীভাবে?'), '#/answer')
  assert.equal(routeOf('হারানো শিশুর জন্য জিডি লিখব'), '#/answer')
  assert.equal(routeOf('শিশু ভাতা'), '#/answer')
})

test('reads the amount asked for', () => {
  assert.equal(askedFor('নামজারির জন্য ৫,০০০ টাকা চাইছে'), 5000)
  assert.equal(askedFor('they want 5000 taka'), 5000)
  assert.equal(askedFor('৭০ টাকা'), undefined)
})

test('every answer has a way on, and every chip has its words', () => {
  for (const [id, { actions, next }] of Object.entries(answers)) {
    assert.ok(actions.length > 0, id)
    for (const to of next) if (typeof to === 'string') assert.ok(chipFor[to], `${id} → ${to}`)
  }
})
