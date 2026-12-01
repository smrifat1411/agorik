import { daysIn, takaIn, wantsPapers } from './check.ts'
import { acc, grs, grsForm, legalAid } from './ladder.ts'
import type { Text } from './numbers'

export type Step = { name: Text; note: Text }
export type Action = { label: Text; to: string }
export type Answer = {
  title: Text
  // What the word means, for someone who has never heard it.
  plain?: Text
  facts: [kind: 'cost' | 'papers' | 'time' | 'where' | 'then' | 'get' | 'need', value: Text, note?: Text][]
  quote?: Text
  steps?: Step[]
  draft?: string
  // The first one is the filled button.
  actions: Action[]
  source?: [Text, url: string, checked: string]
  // An id of this list or of the services list.
  next: (string | Action)[]
}

export type AnswerId =
  | 'passport' | 'passportStatus' | 'passportCheck' | 'passportExtra' | 'passportLate'
  | 'land' | 'landStatus' | 'landPay' | 'landCheck' | 'landExtra' | 'landLate'
  | 'otherCheck' | 'otherExtra' | 'otherLate' | 'scam' | 'atm' | 'gd' | 'relief' | 'accident' | 'unknown'

export const call = (label: Text, number: string): Action => ({ label, to: `tel:${number}` })
export const online = (label: Text, url: string): Action => ({ label, to: url })

export const call333 = call(['৩৩৩-এ ফোন করুন', 'Call 333'], '333')
const callAcc = call(['দুদকে ফোন করুন, ১০৬ (ফ্রি)', 'Call the ACC, 106 (free)'], acc)
const call16445 = call(['১৬৪৪৫-এ ফোন করুন', 'Call 16445'], '16445')
const call16122 = call(['১৬১২২-এ ফোন করুন', 'Call 16122'], '16122')

export const grsSteps: Step[] = [
  { name: ['অনলাইনে লিখিত অভিযোগ (GRS)', 'Written complaint online (GRS)'], note: ['৩০ কর্মদিবসে জবাব দেওয়ার কথা', 'A reply is due in 30 working days'] },
  { name: ['জবাবে কাজ না হলে আপিল', 'An appeal if the reply does not help'], note: ['২০ কর্মদিবসে জবাব', 'A reply in 20 working days'] },
  { name: ['শেষে মন্ত্রিপরিষদ বিভাগ', 'Last, the Cabinet Division'], note: ['৬০ কর্মদিবসে জবাব', 'A reply in 60 working days'] },
]
const passportSteps: Step[] = [{ name: ['আগে ১৬৪৪৫-এ ফোন', 'First, call 16445'], note: ['পাসপোর্ট অফিসের কল সেন্টার', 'The passport call centre'] }, ...grsSteps]
const landSteps: Step[] = [
  { name: ['আগে ১৬১২২-এ ফোন', 'First, call 16122'], note: ['ভূমি সেবার কল সেন্টার, ২৪ ঘণ্টা', 'The land call centre, 24 hours'] },
  { name: ['এসি ল্যান্ডকে জানান', 'Tell the AC (Land)'], note: ['উপজেলা ভূমি অফিসের প্রধান', 'Head of the upazila land office'] },
  ...grsSteps,
]

const extraDraft = (work: string) =>
  `বিষয়: সরকারি ফির বাইরে টাকা চাওয়া\n\nআমি [তারিখ] ${work} জন্য [অফিসের নাম] অফিসে যাই। সরকারি ফির বাইরে আমার কাছে [কত] টাকা চাওয়া হয়েছে। বিষয়টি দেখার এবং নিয়মমতো সেবা দেওয়ার অনুরোধ করছি।\n\n[নাম]\n[ফোন নম্বর]`
const lateDraft = (work: string, time: string) =>
  `বিষয়: সময়মতো সেবা না পাওয়া\n\nআমি [তারিখ] ${work} জন্য [অফিসের নাম] অফিসে আবেদন করি। আবেদন নম্বর [নম্বর]। ${time}এখনো পাইনি। কেন দেরি হচ্ছে আর কবে পাব, জানানোর অনুরোধ করছি।\n\n[নাম]\n[ফোন নম্বর]`

const guideline: Answer['source'] = [['GRS নির্দেশিকা ২০১৮', 'GRS guideline 2018'], grs, '2026-11-27']
const dip: Answer['source'] = [['পাসপোর্ট অধিদপ্তর', 'Passport department'], 'https://dip.gov.bd/pages/static-pages/6922e033933eb65569e25f86', '2026-11-27']
const form: Answer['source'] = [['ই-পাসপোর্ট পোর্টাল, নির্দেশাবলী', 'E-passport portal, instructions'], 'https://www.epassport.gov.bd/instructions/instructions', '2026-12-01']
const land: Answer['source'] = [['ভূমি মন্ত্রণালয়', 'Ministry of Land'], 'https://mutation.land.gov.bd', '2026-11-27']
const board = (id = ''): Action => ({ label: ['ভোগান্তিতে জানান', 'Report it in Hassles'], to: `#/board${id && `/${id}`}` })

// Sample answers for the mockup, from official pages read on the date each one shows.
export const answers: Record<AnswerId, Answer> = {
  passport: {
    title: ['ই-পাসপোর্ট করতে', 'Getting an e-passport'],
    facts: [
      ['cost', ['৪,০২৫ টাকা থেকে', 'From Tk 4,025'], ['৫ বছরের, ৪৮ পাতা, সাধারণ', '5 years, 48 pages, regular']],
      ['papers', ['এনআইডির মূল কপি, ১৮-র কম হলে জন্ম নিবন্ধন', 'Your original NID; if under 18, the birth registration'], ['সাথে আবেদনের কপি আর টাকা জমার রসিদ। সত্যায়ন লাগে না।', 'Plus the application copy and the payment receipt. Nothing needs to be attested.']],
      ['time', ['১৫ কর্মদিবস', '15 working days'], ['ছবি আর আঙুলের ছাপ দেওয়ার দিন থেকে', 'From the day of your photo and fingerprints']],
      ['where', ['আপনার এলাকার পাসপোর্ট অফিস', 'Your area’s passport office']],
    ],
    quote: ['পাসপোর্ট অফিস কখনো টাকা জমার লিংক পাঠায় না। লিংক এলে সেটা ভুয়া।', 'The passport office never sends a payment link. If one comes, it is fake.'],
    actions: [online(['অনলাইনে আবেদন করুন', 'Apply online'], 'https://www.epassport.gov.bd'), call16445],
    source: dip,
    next: ['applied', 'passportCheck', 'passportExtra', 'passportLate'],
  },
  passportStatus: {
    title: ['পাসপোর্ট কতদূর হলো', 'Passport status'],
    facts: [
      ['need', ['১৩ সংখ্যার আবেদন আইডি', 'The 13-digit application ID'], ['ছবি তোলার দিন যে রসিদ দিয়েছে, সেখানে লেখা', 'On the slip you got on the photo day']],
      ['cost', ['ফ্রি', 'Free']],
    ],
    actions: [online(['অনলাইনে দেখুন', 'Check online'], 'https://www.epassport.gov.bd/authorization/application-status'), call16445],
    source: dip,
    next: ['applied', 'passportLate'],
  },
  passportCheck: {
    title: ['অফিস যা বলেছে, নিয়মে যা আছে', 'What they told you vs the rule'],
    facts: [['papers', ['আবেদনের কপি, এনআইডি আর টাকা জমার রসিদ', 'Application copy, NID and payment receipt'], ['১৮-র কম হলে ইংরেজি জন্ম নিবন্ধন। সরকারি চাকরি, তথ্য বদল বা হারানো পাসপোর্ট হলে আরও কাগজ লাগে।', 'Under 18 the English birth registration. Government staff, changed data and lost passports need more.']]],
    actions: [call16445, board('passport')],
    steps: passportSteps,
    draft: extraDraft('ই-পাসপোর্টের'),
    source: form,
    next: ['passportExtra', 'passportLate', 'passport'],
  },
  passportExtra: {
    title: ['পাসপোর্টে বাড়তি টাকা চাইলে', 'If they ask for extra money for a passport'],
    facts: [['cost', ['সরকারি ফি ৪,০২৫ টাকা থেকে', 'The official fee starts at Tk 4,025'], ['টাকা জমা হয় অনলাইনে বা ব্যাংকে, রসিদ পাবেন', 'You pay it online or at a bank, and get a receipt']]],
    actions: [board('passport'), callAcc],
    steps: passportSteps,
    draft: extraDraft('ই-পাসপোর্টের'),
    source: guideline,
    next: ['passport', 'passportCheck', 'passportLate'],
  },
  passportLate: {
    title: ['পাসপোর্টের সময় পার হলে', 'If your passport is late'],
    facts: [['time', ['১৫ কর্মদিবসে পাওয়ার কথা', 'It’s due in 15 working days'], ['ছবি আর আঙুলের ছাপ দেওয়ার দিন থেকে', 'From the day of your photo and fingerprints']]],
    actions: [call16445, online(['অনলাইনে অভিযোগ করুন', 'Complain online'], grsForm)],
    steps: passportSteps,
    draft: lateDraft('ই-পাসপোর্টের', 'নিয়ম অনুযায়ী ১৫ কর্মদিবসে পাওয়ার কথা, '),
    source: guideline,
    next: ['applied', 'passportStatus', board('passport')],
  },
  land: {
    title: ['জমির নামজারি করতে', 'Land mutation'],
    plain: ['জমির সরকারি কাগজে নিজের নাম তোলা', 'Putting your own name on the land record'],
    facts: [
      ['cost', ['মোট ১,১৭০ টাকা', 'Tk 1,170 in all'], ['আবেদনের সময় ৭০, অনুমোদন হলে ১,১০০', '70 when you apply, 1,100 once approved']],
      ['time', ['২৮ দিন', '28 days']],
      ['where', ['ঘরে বসে অনলাইনে, না পারলে ডিজিটাল সেন্টারে', 'Online from home, or at a digital centre']],
    ],
    actions: [online(['অনলাইনে আবেদন করুন', 'Apply online'], 'https://mutation.land.gov.bd'), call16122],
    source: land,
    next: ['landStatus', 'landPay', 'landExtra', 'landLate'],
  },
  landStatus: {
    title: ['নামজারি কতদূর হলো', 'Mutation status'],
    facts: [['need', ['বিভাগের নাম আর আবেদন নম্বর', 'Your division and application number']], ['get', ['ফাইল কার কাছে, শুনানি কবে', 'Who holds the file and when the hearing is']], ['cost', ['ফ্রি', 'Free']]],
    actions: [online(['অনলাইনে দেখুন', 'Check online'], 'https://mutation.land.gov.bd/search-application'), call16122],
    source: land,
    next: ['landLate'],
  },
  landPay: {
    title: ['অনুমোদনের পরের ফি', 'The fee after approval'],
    plain: ['অফিসে এটাকে ডিসিআর ফি বলে', 'The office calls it the DCR fee'],
    facts: [['cost', ['১,১০০ টাকা', 'Tk 1,100']], ['time', ['অনুমোদনের ৩০ দিনের মধ্যে', 'Within 30 days of approval'], ['না দিলে আবেদন নিজে থেকে বন্ধ হয়ে যায়', 'After that the application closes on its own']]],
    actions: [online(['অনলাইনে ফি দিন', 'Pay online'], 'https://mutation.land.gov.bd'), call16122],
    source: land,
    next: ['landExtra'],
  },
  landCheck: {
    title: ['অফিস যা বলেছে, নিয়মে যা আছে', 'What they told you vs the rule'],
    facts: [['papers', ['সবার এক রকম কাগজ লাগে না', 'Not everyone needs the same papers'], ['কোনটা লাগবে, ১৬১২২-এ ফোন করে মিলিয়ে নিন', 'Call 16122 to check which ones']]],
    actions: [call16122, board('land')],
    steps: landSteps,
    draft: extraDraft('জমির নামজারির'),
    source: land,
    next: ['landExtra', 'landLate', 'land'],
  },
  landExtra: {
    title: ['নামজারিতে বাড়তি টাকা চাইলে', 'If they ask for extra money for a mutation'],
    facts: [['cost', ['সরকারি ফি মোট ১,১৭০ টাকা', 'The official fee is Tk 1,170 in all'], ['আবেদনের সময় ৭০, অনুমোদন হলে ১,১০০', '70 when you apply, 1,100 once approved']]],
    actions: [board('land'), call16122],
    steps: landSteps,
    draft: extraDraft('জমির নামজারির'),
    source: land,
    next: ['land', 'landLate'],
  },
  landLate: {
    title: ['নামজারির সময় পার হলে', 'If your mutation is late'],
    facts: [['time', ['২৮ দিনে হওয়ার কথা', 'It’s due in 28 days']]],
    actions: [call16122, online(['অনলাইনে অভিযোগ করুন', 'Complain online'], 'https://hotline.land.gov.bd')],
    steps: landSteps,
    draft: lateDraft('জমির নামজারির', 'নিয়ম অনুযায়ী ২৮ দিনে হওয়ার কথা, '),
    source: land,
    next: [board('land'), 'landExtra'],
  },
  otherCheck: {
    title: ['অফিস যা বলেছে, নিয়মে যা আছে', 'What they told you vs the rule'],
    plain: ['এই কাজের নিয়ম এখনো আমাদের কাছে নেই। ৩৩৩-এ ফোন করে মিলিয়ে নিন।', 'We don’t have the rule for this service yet. Call 333 to check.'],
    facts: [],
    actions: [call333, board()],
    steps: grsSteps,
    source: guideline,
    next: ['otherExtra', 'otherLate'],
  },
  otherExtra: {
    title: ['কেউ ঘুষ বা বাড়তি টাকা চাইলে', 'If someone asks for a bribe or extra money'],
    facts: [],
    actions: [callAcc, board()],
    steps: grsSteps,
    draft: extraDraft('[কোন কাজ]-এর'),
    source: guideline,
    next: ['otherLate'],
  },
  otherLate: {
    title: ['অফিস ঘোরালে বা সময় পার হলে', 'If the office keeps sending you back and forth'],
    facts: [],
    actions: [online(['অনলাইনে অভিযোগ করুন', 'Complain online'], grsForm), call333],
    steps: grsSteps,
    draft: lateDraft('[কোন কাজ]-এর', ''),
    source: guideline,
    next: [board(), 'otherExtra'],
  },
  scam: {
    title: ['ফোন কেটে দিন', 'Hang up'],
    // The provider's own sentence, word for word.
    quote: ['“বিকাশ” কর্তৃপক্ষ কখনো আপনার পিন নম্বর, সিক্রেট কোড, অথবা সিকিউরিটি কোড জানতে চাইবেন না।', '“বিকাশ” কর্তৃপক্ষ কখনো আপনার পিন নম্বর, সিক্রেট কোড, অথবা সিকিউরিটি কোড জানতে চাইবেন না।'],
    facts: [['then', ['নিজে ১৬২৪৭-এ ফোন করে জিজ্ঞেস করুন', 'Then call 16247 yourself and ask']]],
    actions: [call(['১৬২৪৭-এ ফোন করুন', 'Call 16247'], '16247')],
    source: [['bkash.com', 'bkash.com'], 'https://www.bkash.com/page/security-tips', '2026-11-29'],
    next: [{ label: ['পিন বা টাকা দিয়ে ফেলেছি', 'I already gave the PIN or money'], to: '#/emergency/money' }],
  },
  atm: {
    title: ['এটিএমে টাকা কেটেছে, হাতে আসেনি', 'The ATM debited my account but gave no cash'],
    facts: [['where', ['আগে নিজের ব্যাংকে জানান', 'Tell your own bank first'], ['কাজ না হলে বাংলাদেশ ব্যাংকে', 'If that fails, Bangladesh Bank']], ['time', ['ব্যাংক ১০ দিনে জানাবে', 'The bank replies within 10 days'], ['সর্বোচ্চ ৪৫ দিন', '45 days at most']], ['need', ['তারিখ, কত টাকা, কোন বুথ', 'The date, the amount and the booth']]],
    quote: ['পিন, ওটিপি বা পুরো কার্ড নম্বর কাউকে দেবেন না।', 'Never give anyone the PIN, an OTP or the full card number.'],
    actions: [{ label: ['একজনের আবেদন কতদূর, দেখুন', 'See how one request went'], to: '#/cases/bank' }, call(['বাংলাদেশ ব্যাংক, ১৬২৩৬', 'Bangladesh Bank, 16236'], '16236')],
    source: [['বাংলাদেশ ব্যাংক', 'Bangladesh Bank'], 'https://www.bb.org.bd/en/index.php/services/cipc_procedure', '2026-11-29'],
    next: [],
  },
  gd: {
    title: ['হারানো শিশুর জন্য জিডি', 'A GD for a lost child'],
    plain: ['জিডি মানে থানায় লিখে জানানো', 'A GD is a written report at the police station'],
    facts: [['where', ['কাছের থানায়, ২৪ ঘণ্টা', 'At the nearest station, 24 hours']], ['get', ['জিডি নম্বর, এটা রেখে দিন', 'A GD number, keep it safe']]],
    actions: [online(['অনলাইনে জিডি করুন', 'File the GD online'], 'https://gd.police.gov.bd/')],
    draft: 'বরাবর\nভারপ্রাপ্ত কর্মকর্তা, [থানার নাম] থানা\n\nবিষয়: হারানো শিশুর জন্য সাধারণ ডায়েরি\n\nআমার সন্তান [নাম], বয়স [কত] বছর, [তারিখ ও সময়] [কোথায়] থেকে হারিয়ে গেছে। পরনে ছিল [পোশাক]। উচ্চতা [কত]। খুঁজে পেতে সাহায্যের অনুরোধ করছি।\n\n[নাম, শিশুর সাথে সম্পর্ক]\n[ফোন নম্বর]',
    source: [['gd.police.gov.bd', 'gd.police.gov.bd'], 'https://gd.police.gov.bd/', '2026-11-29'],
    next: [{ label: ['নম্বরগুলো দেখুন', 'See the numbers'], to: '#/emergency/child' }],
  },
  relief: {
    title: ['ক্ষতির সরকারি সাহায্য', 'Government relief after a loss'],
    plain: ['দুর্যোগ, আগুন বা বড় দুর্ঘটনায় অসচ্ছল পরিবারের জন্য', 'For low-income families after a disaster, a fire or a major accident'],
    facts: [
      ['get', ['পরিবার প্রতি ১০,০০০ টাকা পর্যন্ত', 'Up to Tk 10,000 per family'], ['আহত হলে ২৫,০০০, মারা গেলে ৫০,০০০ পর্যন্ত', 'Up to 25,000 if injured, 50,000 for a death']],
      ['papers', ['এনআইডি আর সাহায্যের ফরম', 'Your NID and the relief form']],
      ['where', ['ওয়ার্ড মেম্বার, ইউনিয়ন পরিষদ বা ইউএনও অফিস', 'Ward member, union council or UNO office']],
    ],
    actions: [call333],
    source: [['ত্রাণ মন্ত্রণালয়, নির্দেশিকা ২০২৬', 'Relief ministry, guideline 2026'], 'https://modmr.gov.bd/pages/files/694031d3a31054345f0d162b', '2026-11-29'],
    next: ['otherExtra', 'otherLate'],
  },
  accident: {
    title: ['সড়ক দুর্ঘটনার ক্ষতিপূরণ', 'Road accident compensation'],
    facts: [
      ['get', ['মারা গেলে ৫ লাখ টাকা', 'Tk 5 lakh for a death'], ['অঙ্গ হারালে বা আর সুস্থ না হলে ৩ লাখ, অন্য আঘাতে ১ লাখ', '3 lakh for a lost limb or no recovery, 1 lakh for other injuries']],
      ['time', ['দেরি না করে আবেদন করুন', 'Apply without delay'], ['সময় এখন ৯০ দিন, আগে ছিল ৩০', 'The limit is now 90 days; it was 30']],
      ['papers', ['ফরম ৩২, মামলার কাগজ, হাসপাতালের কাগজ বা মৃত্যু সনদ', 'Form 32, case papers, hospital papers or death certificate']],
      ['where', ['বিআরটিএর ট্রাস্টি বোর্ডে, অনলাইনেও', 'To the BRTA trustee board, online too']],
    ],
    actions: [online(['অনলাইনে আবেদন করুন', 'Apply online'], 'https://bsp.brta.gov.bd'), call333],
    source: [['প্রথম আলো, বাংলা ট্রিবিউন', 'Prothom Alo, Bangla Tribune'], 'https://www.prothomalo.com/bangladesh/jn9pfwssao', '2026-11-29'],
    next: ['otherExtra', 'otherLate'],
  },
  unknown: {
    title: ['এটা এখনো আমাদের তালিকায় নেই', 'This isn’t on our list yet'],
    plain: ['যেকোনো সরকারি কাজে এই তিন জায়গায় জানাতে পারেন', 'For any government service you can turn to these three'],
    facts: [],
    steps: [
      { name: ['৩৩৩', '333'], note: ['সরকারি যেকোনো তথ্য, ফোনে', 'Any government information, by phone'] },
      { name: ['grs.gov.bd', 'grs.gov.bd'], note: ['সরকারি অফিসের বিরুদ্ধে অভিযোগ', 'A complaint against a government office'] },
      { name: ['১৬৬৯৯', '16699'], note: ['বিনা খরচে সরকারি আইনি পরামর্শ', 'Free government legal advice'] },
    ],
    actions: [call333, call(['১৬৬৯৯-এ ফোন করুন (ফ্রি)', 'Call 16699 (free)'], legalAid), online(['অনলাইনে অভিযোগ করুন', 'Complain online'], grsForm)],
    next: [{ label: ['সব সেবা দেখুন', 'See all services'], to: '#/services' }],
  },
}

// What a chip says to open an answer.
export const chipFor: Record<string, Text> = {
  applied: ['আবেদন করে ফেলেছি', 'I’ve applied'],
  passport: ['ফি আর কাগজ', 'Fee and papers'],
  passportStatus: ['কতদূর হলো দেখব', 'Check the status'],
  passportCheck: ['অফিস অন্য কথা বলছে', 'They’re telling me something else'],
  passportExtra: ['বাড়তি টাকা চাইছে', 'They want extra money'],
  passportLate: ['সময় পার হয়ে গেছে', 'It’s overdue'],
  land: ['ফি আর সময়', 'Fee and time'],
  landStatus: ['কতদূর হলো দেখব', 'Check the status'],
  landPay: ['অনুমোদন হয়েছে, ফি দেব', 'Approved, I’ll pay the fee'],
  landCheck: ['অফিস অন্য কথা বলছে', 'They’re telling me something else'],
  landExtra: ['বাড়তি টাকা চাইছে', 'They want extra money'],
  landLate: ['সময় পার হয়ে গেছে', 'It’s overdue'],
  otherExtra: ['বাড়তি টাকা চাইছে', 'They want extra money'],
  otherLate: ['অফিস ঘোরাচ্ছে', 'They keep sending me back and forth'],
  eticket: ['হাসপাতালের টিকিট', 'Hospital ticket'],
  rescrutiny: ['খাতা আবার দেখাব', 'Have it re-checked'],
  bill: ['বিল বেশি এসেছে', 'The bill is too high'],
  billCheck: ['বিল কত, দেখব', 'Check my bill'],
  noAllowance: ['টাকা আসেনি', 'The money didn’t come'],
}
export const services = { passport: ['ই-পাসপোর্ট', 'E-passport'], land: ['জমির নামজারি', 'Land mutation'], other: ['অন্য কাজ', 'Something else'] } satisfies Record<string, Text>

const dangers: [RegExp, string][] = [
  [/আগুন|\bfire\b|agun/, '#/emergency/fire'],
  [/অ্যাম্বু|এম্বু|ambulance|সাপে/, '#/emergency/ill'],
  [/ভূমিকম্প|earthquake/, '#/emergency'],
  [/রেল ?লাইন|\brail\b|\btrack\b/, '#/emergency/hazard'],
  [/নির্যাতন|উত্যক্ত|ইভটিজ|harass|violence/, '#/emergency/violence'],
  [/(বাচ্চা|শিশু|মেয়ে|ছেলে|child|daughter|\bson\b).*(হারি|খুঁজে|খুজে|পাচ্ছি না|lost|missing|find)|(হারি|খুঁজে|lost|missing|find).*(বাচ্চা|শিশু|মেয়ে|ছেলে|child|daughter|\bson\b)/, '#/emergency/child'],
]

const topics: [RegExp, AnswerId][] = [
  [/(শিশু|বাচ্চা|child).*(জিডি|\bgd\b)|(জিডি|\bgd\b).*(শিশু|বাচ্চা|child)/, 'gd'],
  [/ক্ষতিপূরণ|compensation/, 'accident'],
  [/সাহায্য|ত্রাণ|relief/, 'relief'],
  [/পিন|ওটিপি|সিক্রেট|\bpin\b|\botp\b/, 'scam'],
  [/এটিএম|\batm\b/, 'atm'],
  [/পাসপোর্ট|passport/, 'passport'],
  [/নামজারি|নাম জারি|জমি|খতিয়ান|তহসিল|ভূমি|namjari|jomi|land|mutation/, 'land'],
]
const extra = /ঘুষ|বাড়তি|বখশিশ|বকশিশ|চাইছে|চাচ্ছে|চেয়েছে|ghush|bribe|extra/
const money = /টাকা(?! ?জমা)|ঘুষ|খরচ|বখশিশ|বকশিশ|taka|money|bribe|ghush/
const late = /ঘুরা|ঘোরা|দেরি|আটকে|মাস ধরে|পার হয়|\blate\b|stuck|back and forth/

// Keyboards write য়, ড় and ঢ় in two ways; NFC makes them one.
const plain = (text: string) => text.trim().toLowerCase().normalize('NFC')
const normal = (found: RegExp) => new RegExp(found.source.normalize('NFC'))
const matches = (list: [RegExp, AnswerId][], text: string) => list.filter(([found]) => normal(found).test(text)).map(([, id]) => id)

type Trouble = 'Extra' | 'Late' | 'Check'

// A paper they ask for or a time they name is checked against the rule, unless money is asked for too.
function troubleIn(text: string): Trouble | undefined {
  const papers = wantsPapers(text)
  if (normal(extra).test(text) && (!papers || normal(money).test(text) || takaIn(text))) return 'Extra'
  if (papers) return 'Check'
  if (normal(late).test(text)) return 'Late'
  return daysIn(text) ? 'Check' : undefined
}

// Keyword matching for the mockup. With a service, or without one when only the trouble is named.
export function understand(question: string): { ids: AnswerId[]; trouble?: Trouble } {
  const text = plain(question)
  const found = matches(topics, text)
  const trouble = troubleIn(text)
  const ids = found.map((id): AnswerId => {
    if (id !== 'passport' && id !== 'land') return id
    // An amount is checked even when nobody is said to ask for it.
    const about = trouble ?? (takaIn(text) ? 'Check' : undefined)
    return about ? `${id}${about}` : id
  })
  return { ids: ids.slice(0, 3), trouble }
}

// Danger goes to its numbers at once, with no question. Papers for afterwards are not danger.
export function routeOf(question: string) {
  const text = plain(question)
  const after = matches(topics, text).some((id) => id === 'gd' || id === 'accident' || id === 'relief')
  return (after ? undefined : dangers.find(([found]) => normal(found).test(text))?.[1]) ?? '#/answer'
}
