import type { Answer } from './answers'
import type { Text } from './numbers'

type Source = NonNullable<Answer['source']>
// ok: it is in the rule. some: only some people need it. off: it is not in the rule. plain: shown side by side, not judged.
type Verdict = 'ok' | 'some' | 'off' | 'plain'
export type Check = { said: Text; rule: Text; note?: Text; verdict: Verdict; source: Source; time?: true }
type Paper = { name: Text; words: RegExp; verdict: Verdict; rule: Text; note: Text }

const form: Source = [['ই-পাসপোর্ট পোর্টাল, নির্দেশাবলী', 'E-passport portal, instructions'], 'https://www.epassport.gov.bd/instructions/instructions', '2026-12-01']
const fees: Source = [['ই-পাসপোর্ট পোর্টাল, ফি', 'E-passport portal, fees'], 'https://www.epassport.gov.bd/instructions/passport-fees', '2026-12-01']
const charter: Source = [['পাসপোর্ট অধিদপ্তরের চার্টার', 'Passport department charter'], 'https://dip.gov.bd/pages/static-pages/6922e033933eb65569e25f86', '2026-12-01']
const landFees: Source = [['ভূমি মন্ত্রণালয়', 'Ministry of Land'], 'https://land.gov.bd/vumisheba-fee?lang=bn', '2026-11-27']
const landTime: Source = [['মিউটেশন সিস্টেম', 'Mutation system'], 'https://mutation.land.gov.bd', '2026-12-01']

const askWhy: Text = ['পোর্টালে লেখা “প্রযোজ্য ক্ষেত্রে”। আপনার বেলায় কেন লাগবে, লিখে দিতে বলুন।', 'The portal says “where applicable”. Ask them to write down why you need it.']
const notListed: Text = ['চার্টার আর পোর্টালের তালিকায় এই কাগজের নাম নেই। নাম বা তথ্য বদলালে আলাদা কাগজ লাগতে পারে।', 'It isn’t listed in the charter or on the portal. A change of name or other details may need more papers.']
const none: Text = ['লাগে না', 'Not needed']
const someNeed: Text = ['কারও কারও লাগে', 'Only some need it']
const offList: Text = ['তালিকায় নেই', 'Not on the list']
const notFee: Text = ['সরকারি ফি না', 'Not an official fee']
const needed: Text = ['লাগে', 'Needed']

// Read on the portal (3 Aug 2026) and in the charter (17 Nov 2026). Police clearance is from the charter's PDF.
export const papers: (Paper & { source?: Source })[] = [
  { name: ['সত্যায়িত কাগজ', 'Attested papers'], words: /সত্যায়|attest/, verdict: 'off', rule: none, note: ['ই-পাসপোর্টে কোনো কাগজ সত্যায়ন করতে হয় না।', 'No paper needs to be attested for an e-passport.'] },
  { name: ['ছবি', 'A photo'], words: /ছবি(?! ?(তোল|তুল|আর|দেওয়ার দিন))|photo(?! day)/, verdict: 'off', rule: ['৬ বছর হলে লাগে না', 'Not needed from age 6'], note: ['ফরমে ছবি লাগে না। শুধু ৬ বছরের কম হলে 3R সাইজের ছবি দিতে হয়।', 'The form needs no photo. Only a child under 6 brings one, in 3R size.'] },
  { name: ['প্রত্যয়নপত্র', 'A certification letter'], words: /প্রত্যয়ন|certification letter/, verdict: 'some', rule: someNeed, note: askWhy },
  { name: ['চেয়ারম্যান বা কাউন্সিলরের সনদ', 'A chairman’s or councillor’s certificate'], words: /চেয়ারম্যান|কাউন্সিলর|নাগরিক(ত্ব)? ?সনদ|chairman|councillor/, verdict: 'off', rule: offList, note: notListed, source: charter },
  { name: ['বিদ্যুৎ বা গ্যাসের বিল', 'A power or gas bill'], words: /(বিদ্যুৎ|গ্যাস|কারেন্ট).*বিল|utility bill|power bill/, verdict: 'off', rule: offList, note: notListed, source: charter },
  { name: ['বিয়ের কাগজ', 'Marriage papers'], words: /বিবাহ|বিয়ে|কাবিন|নিকাহ|marriage/, verdict: 'some', rule: someNeed, note: askWhy },
  { name: ['অনাপত্তি সনদ (এনওসি)', 'A no-objection certificate (NOC)'], words: /এনওসি|অনাপত্তি|\bnoc\b/, verdict: 'some', rule: ['সরকারি চাকরি হলে', 'For government staff'], note: ['সরকারি বা স্বায়ত্তশাসিত অফিসে চাকরি করলে। সরকারি চাকরিজীবীর স্বামী, স্ত্রী আর ১৫ বছরের কম বয়সী সন্তানেরও লাগে।', 'For staff of government and autonomous offices. A government employee’s spouse and children under 15 need it too.'], source: charter },
  { name: ['পেশার সনদ', 'A professional certificate'], words: /পেশা|টেকনিক্যাল|profession|technical/, verdict: 'some', rule: ['কিছু পেশায় লাগে', 'For some professions'], note: ['যেমন ডাক্তার, ইঞ্জিনিয়ার আর ড্রাইভার।', 'Such as doctors, engineers and drivers.'] },
  { name: ['পুলিশ ক্লিয়ারেন্স', 'Police clearance'], words: /পুলিশ ?(ক্লিয়|ভেরি)|police (clear|verif)/, verdict: 'some', rule: ['শুধু অতি জরুরিতে', 'Super express only'], note: ['২ কর্মদিবসের অতি জরুরি আবেদনে লাগে। সাধারণ আর জরুরি আবেদনের তালিকায় নেই।', 'For the 2-working-day super express. It is not on the list for regular or express.'], source: charter },
  { name: ['জন্ম নিবন্ধন', 'Birth registration'], words: /জন্ম ?(নিবন্ধন|সনদ)|birth (reg|cert)/, verdict: 'some', rule: ['২০ বছর পর্যন্ত', 'Up to age 20'], note: ['১৮-র কম হলে ইংরেজি জন্ম নিবন্ধন, ১৮ থেকে ২০ হলে সেটা বা এনআইডি। ২০-এর বেশি হলে এনআইডি।', 'Under 18: the English birth registration. From 18 to 20: that or the NID. Over 20: the NID.'] },
  { name: ['এনআইডি', 'NID'], words: /এনআইডি|জাতীয় পরিচয়|\bnid\b/, verdict: 'ok', rule: needed, note: ['২০ বছরের বেশি হলে লাগবেই। ১৮-র কম হলে মা বা বাবার এনআইডি নম্বর।', 'Always needed over 20. Under 18, a parent’s NID number.'] },
  { name: ['টাকা জমার রসিদ', 'The payment receipt'], words: /রসিদ|চালান|receipt|challan/, verdict: 'ok', rule: needed, note: ['ফি জমার এ-চালান কপি।', 'The A-Challan copy of your payment.'], source: charter },
  { name: ['আগের পাসপোর্ট', 'The old passport'], words: /(আগের|পুরনো|পুরোনো|পুরাতন) পাসপোর্ট|old passport/, verdict: 'some', rule: ['আগে পাসপোর্ট থাকলে', 'If you had one before'], note: ['মূল বইটা দেখাতে হয়।', 'You have to show the original passport.'] },
  { name: ['জিডি', 'A GD'], words: /জিডি|\bgd\b/, verdict: 'some', rule: ['পাসপোর্ট হারালে', 'If it was lost'], note: ['হারানো বা চুরি হলে মূল জিডির কপি লাগে।', 'If it was lost or stolen, the original GD copy.'] },
]

const passportFees: [pages: number, years: number, regular: number, express: number, superExpress: number][] = [
  [48, 5, 4025, 6325, 8625],
  [48, 10, 5750, 8050, 10350],
  [64, 5, 6325, 8625, 12075],
  [64, 10, 8050, 10350, 13800],
]
const isPassportFee = (taka: number) => passportFees.some(([, , ...each]) => each.includes(taka))
const landParts = [20, 50, 70, 100, 1000, 1100, 1170]

// Keyboards write য়, ড় and ঢ় in two ways; NFC makes them one. Digits may be either.
const plain = (text: string) => text.trim().toLowerCase().normalize('NFC').replace(/[০-৯]/g, (digit) => String('০১২৩৪৫৬৭৮৯'.indexOf(digit)))
const normal = ({ source }: RegExp) => new RegExp(source.normalize('NFC'))
const has = (found: RegExp, text: string) => normal(found).test(text)

const wants = /চাইছে|চাচ্ছে|চাইতেছে|চেয়েছে|চাইল|বলছে|বলেছে|বলল|আনতে|want|ask|\bsay|said|tell|told/

const numbers: Record<string, number> = { এক: 1, দেড়: 1.5, দুই: 2, আড়াই: 2.5, তিন: 3, চার: 4, পাঁচ: 5, ছয়: 6, সাত: 7, আট: 8, নয়: 9, দশ: 10, one: 1, two: 2, three: 3, six: 6 }
const spoken = Object.keys(numbers).join('|')
const valueOf = (word: string) => Number(word.replace(/,/g, '')) || Object.entries(numbers).find(([name]) => name.normalize('NFC') === word)?.[1] || 0

// "৫,০০০ টাকা", "২ হাজার", "দেড় হাজার", "পাঁচশ টাকা", "5000 taka".
export function takaIn(question: string) {
  const text = plain(question)
  const big = text.match(normal(new RegExp(`(\\d+|${spoken}) ?(হাজার|শো|শত|শ(?= ?টাকা)|thousand|hundred)`)))
  if (big) return valueOf(big[1]) * (/হাজার|thousand/.test(big[2]) ? 1000 : 100)
  const said = text.match(/(\d[\d,]*) ?(টাকা|taka|tk)/) ?? (has(wants, text) ? text.match(/(?<![\d,])(\d[\d,]{2,6})(?![\d,]| ?(দিন|কর্মদিবস|মাস|সপ্তাহ|day|month|week))/) : null)
  return said ? valueOf(said[1]) : undefined
}

const unitDays = (unit: string) => (/মাস|month/.test(unit) ? 30 : /সপ্তাহ|week/.test(unit) ? 7 : 1)

// How long they say it takes. Time that has already gone is not a promise.
export function daysIn(question: string) {
  const text = plain(question)
  if (!has(/লাগ|বলছে|বলেছে|বলল|পরে আস|পরে যে|take|say|said|tell|told/, text)) return
  const found = normal(new RegExp(`(\\d+|${spoken}) ?(কর্মদিবস|দিন|সপ্তাহ|মাস|working days?|days?|weeks?|months?)(?!\\S* ?(ধরে|হয়|হলো|হল|গেল|আগে|পার))`)).exec(text)
  if (!found) return
  const [words, n, unit] = found
  const days = valueOf(n) * unitDays(unit)
  // "একদিন" is also "one day, when I went".
  if (days < 3) return
  // Fifteen working days are about 21 days; the portal prints both.
  return { words, days: /কর্মদিবস|working/.test(unit) ? days * 1.4 : days }
}

export const papersIn = (question: string) => (has(new RegExp(`${wants.source}|লাগ|need`), plain(question)) ? papers.filter(({ words }) => has(words, plain(question))) : [])

// They ask for papers, named or not.
export const wantsPapers = (question: string) =>
  papersIn(question).length > 0 || (has(/কাগজ|ডকুমেন্ট|paper|document/, plain(question)) && has(new RegExp(`${wants.source}|ফেরত`), plain(question)))

const bnDigits = (text: string) => text.replace(/\d/g, (digit) => '০১২৩৪৫৬৭৮৯'[Number(digit)])
const taka = (n: number): Text => [`${new Intl.NumberFormat('bn').format(n)} টাকা`, `Tk ${new Intl.NumberFormat('en').format(n)}`]

function moneyCheck(service: 'passport' | 'land', n: number): Check {
  if (service === 'land') {
    const ok = landParts.includes(n)
    return {
      said: taka(n),
      rule: ok ? ['সরকারি ফি', 'An official fee'] : n > 1170 ? ['১,১৭০ টাকা', 'Tk 1,170'] : notFee,
      note: ['মোট ১,১৭০ টাকা: আবেদনের সময় ৭০, অনুমোদন হলে ১,১০০।', 'Tk 1,170 in all: 70 when you apply, 1,100 once approved.'],
      verdict: ok ? 'ok' : 'off',
      source: landFees,
    }
  }
  return isPassportFee(n)
    ? { said: taka(n), rule: ['সরকারি ফি', 'An official fee'], note: ['জমা হয় অনলাইনে বা ব্যাংকে। রসিদ নিন।', 'You pay it online or at a bank. Take the receipt.'], verdict: 'ok', source: fees }
    : { said: taka(n), rule: notFee, note: ['সরকারি ফি ৪,০২৫ থেকে ১৩,৮০০ টাকা। জমা হয় অনলাইনে বা ব্যাংকে, রসিদ পাবেন।', 'Official fees run from Tk 4,025 to 13,800. You pay online or at a bank and get a receipt.'], verdict: 'off', source: fees }
}

function daysCheck(service: 'passport' | 'land', { words, days }: { words: string; days: number }): Check {
  const limit = service === 'land' ? 28 : 21
  const said: Text = [bnDigits(words), words]
  return service === 'land'
    ? { said, rule: ['২৮ দিন', '28 days'], verdict: days > limit ? 'off' : 'ok', source: landTime, time: true }
    : { said, rule: ['১৫ কর্মদিবস', '15 working days'], note: ['জরুরি হলে ৭, অতি জরুরি হলে ২ কর্মদিবস। ছবি আর আঙুলের ছাপ দেওয়ার দিন থেকে।', 'Express 7, super express 2. Counted from the day of your photo and fingerprints.'], verdict: days > limit ? 'off' : 'ok', source: fees, time: true }
}

// What the citizen was told, each beside the rule. For another service, only its fee.
export function checksOf(id: string, question: string, other?: Answer): Check[] {
  const n = takaIn(question)
  const service = /^(passport|land)(Check|Extra|Late)$/.exec(id)?.[1] as 'passport' | 'land' | undefined
  if (!service) {
    const fee = other?.facts.find(([kind]) => kind === 'cost')
    return id === 'otherExtra' && n && fee && other?.source ? [{ said: taka(n), rule: fee[1], note: fee[2], verdict: 'plain', source: other.source }] : []
  }
  const time = daysIn(question)
  return [
    ...(n ? [moneyCheck(service, n)] : []),
    ...(service === 'passport' ? papersIn(question).map(({ name, rule, note, verdict, source = form }): Check => ({ said: name, rule, note, verdict, source })) : []),
    ...(time ? [daysCheck(service, time)] : []),
  ]
}

// The complaint names each thing asked for and the rule it goes against.
export function checkDraft(work: string, checks: Check[]) {
  const lines = checks.filter(({ verdict }) => verdict !== 'ok').map(({ said, rule, source, time }, index) =>
    `${bnDigits(String(index + 1))}. ${time ? `আমাকে বলা হয়েছে ${said[0]} লাগবে` : `আমার কাছে ${said[0]} চাওয়া হয়েছে`}, কিন্তু ${rule === notFee || rule === offList ? 'এটা' : 'নিয়মে'} ${rule[0]} (${source[0][0]})।`)
  return `বিষয়: নিয়মের বাইরে চাওয়া প্রসঙ্গে\n\nআমি [তারিখ] ${work} জন্য [অফিসের নাম] অফিসে যাই।\n\n${lines.join('\n')}\n\nনিয়মমতো সেবা দেওয়ার, আর এর বাইরে কিছু লাগলে কারণ লিখে জানানোর অনুরোধ করছি।\n\n[নাম]\n[ফোন নম্বর]`
}
