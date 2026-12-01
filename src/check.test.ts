import assert from 'node:assert/strict'
import test from 'node:test'
import { understand } from './answers.ts'
import { checkDraft, checksOf, daysIn, papersIn, takaIn } from './check.ts'
import { answerOf } from './services.ts'

const verdicts = (id: string, question: string) => checksOf(id, question).map(({ said, rule, verdict }) => [said[0], rule[0], verdict])

test('a paper they ask for opens the rule, not the money card', () => {
  for (const said of ['পাসপোর্টে প্রত্যয়নপত্র চাইছে', 'পাসপোর্ট অফিস বাড়তি কাগজ চাইছে', 'পাসপোর্টের কাগজ সত্যায়িত করে আনতে বলেছে', 'পাসপোর্টে ছবি লাগবে বলছে', 'পাসপোর্টের জন্য টাকা জমার রসিদ চাইছে']) assert.deepEqual(understand(said).ids, ['passportCheck'], said)
  assert.deepEqual(understand('পাসপোর্টে কী কাগজ লাগে?').ids, ['passport'])
  assert.deepEqual(understand('এনআইডি দিয়ে পাসপোর্ট করতে চাই').ids, ['passport'])
  assert.deepEqual(understand('পাসপোর্টের জন্য ঘুষ চাইছে').ids, ['passportExtra'])
  assert.deepEqual(understand('বাড়তি কাগজ চাইছে'), { ids: [], trouble: 'Check' })
})

test('only what the official list rules out is called not needed', () => {
  assert.deepEqual(verdicts('passportCheck', 'সত্যায়িত কাগজ চাইছে'), [['সত্যায়িত কাগজ', 'লাগে না', 'off']])
  assert.deepEqual(verdicts('passportCheck', 'প্রত্যয়নপত্র চাইছে'), [['প্রত্যয়নপত্র', 'কারও কারও লাগে', 'some']])
  assert.deepEqual(verdicts('passportCheck', 'চেয়ারম্যানের সনদ আনতে বলেছে'), [['চেয়ারম্যান বা কাউন্সিলরের সনদ', 'তালিকায় নেই', 'off']])
  assert.equal(verdicts('passportCheck', 'এনআইডি চাইছে')[0][2], 'ok')
  assert.deepEqual(papersIn('ছবি তোলার পর দুই মাস লাগবে বলছে'), [])
})

test('money: the twelve passport fees and the land fee', () => {
  assert.equal(verdicts('passportExtra', 'পাসপোর্টে ১৫০০ টাকা চাইছে')[0][2], 'off')
  assert.deepEqual(verdicts('passportExtra', 'পাসপোর্টে ৬,৩২৫ টাকা চাইছে'), [['৬,৩২৫ টাকা', 'সরকারি ফি', 'ok']])
  assert.deepEqual(verdicts('landExtra', 'নামজারির জন্য ৫০০০ টাকা চাইছে'), [['৫,০০০ টাকা', '১,১৭০ টাকা', 'off']])
  assert.equal(verdicts('landExtra', 'নামজারিতে ১১৭০ টাকা চাইছে')[0][2], 'ok')
  assert.equal(takaIn('দেড় হাজার টাকা চাইছে'), 1500)
  assert.equal(takaIn('দালাল ২ হাজার চাইছে'), 2000)
  assert.equal(takaIn('পাঁচশ টাকা চাইছে'), 500)
  assert.equal(takaIn('they want 5000 taka'), 5000)
  assert.equal(takaIn('আমার নম্বর ০১৭১২৩৪৫৬৭৮, কাগজ চাইছে'), undefined)
  assert.equal(takaIn('পাসপোর্ট করতে চাই'), undefined)
})

test('time: more than the rule, within it, and time already gone', () => {
  assert.deepEqual(understand('পাসপোর্টে দুই মাস লাগবে বলছে').ids, ['passportCheck'])
  assert.deepEqual(verdicts('passportCheck', 'পাসপোর্টে দুই মাস লাগবে বলছে'), [['দুই মাস', '১৫ কর্মদিবস', 'off']])
  assert.equal(verdicts('passportCheck', 'পাসপোর্টে ১৫ কর্মদিবস লাগবে বলছে')[0][2], 'ok')
  assert.equal(verdicts('landCheck', 'নামজারিতে ৪৫ দিন লাগবে বলছে')[0][2], 'off')
  assert.equal(daysIn('দুই মাস ধরে ঘুরাচ্ছে, কিছু বলছে না'), undefined)
  assert.equal(daysIn('একদিন গিয়েছি, টাকা চাইছে, বলছে দিতেই হবে'), undefined)
})

test('one story, every wrong in it', () => {
  const story = 'পাসপোর্ট অফিস প্রত্যয়নপত্র আর সত্যায়িত কাগজ চাইছে, ২০০০ টাকা চাইছে, বলছে দুই মাস লাগবে'
  assert.deepEqual(understand(story).ids, ['passportExtra'])
  const checks = checksOf('passportExtra', story)
  assert.deepEqual(checks.map(({ verdict }) => verdict), ['off', 'off', 'some', 'off'])
  for (const { said, rule } of checks) assert.match(checkDraft('ই-পাসপোর্টের', checks), new RegExp(`${said[0]} (চাওয়া হয়েছে|লাগবে), কিন্তু (এটা|নিয়মে) ${rule[0]}`))
})

test('another service shows its own fee beside the amount', () => {
  const [check] = checksOf('otherExtra', 'জন্ম নিবন্ধনে ৫০০ টাকা চাইছে', answerOf('birth'))
  assert.deepEqual([check.said[0], check.rule[0]], ['৫০০ টাকা', '৪৫ দিনের মধ্যে ফ্রি'])
  assert.deepEqual(checksOf('otherExtra', 'ঘুষ চাইছে', answerOf('birth')), [])
})
