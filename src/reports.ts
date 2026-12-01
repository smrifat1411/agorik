import type { Text } from './numbers'

export const kinds = ['money', 'papers', 'late', 'known', 'reject', 'flate', 'never'] as const
export type Kind = (typeof kinds)[number]

// record: the joined office's own system holds the same application.
// application: matched to an application kept in Agorik.
// seen: matched to nothing, so a person at Agorik read it before it went up.
export const proofs = ['seen', 'application', 'record'] as const
export type Proof = (typeof proofs)[number]

export type Report = { office: string; kind: Kind; on: string; amount?: number; proof: Proof; own?: true }
// No field for a person's name, phone or free text.
// kept: it came from an application kept in Agorik.
export type Mine = Omit<Report, 'proof' | 'own'> & { state: 'checking' | 'up'; kept?: true }

export type Row = { id: string; n: number; unit: Text; label: Text; note?: Text; how?: Text }
export type Story = { when: Text; proof: Proof; text: Text; reply?: Text; hours?: number }
export type Office = {
  id: string
  name: Text
  kind: Text
  service: Text
  // live: its system is connected. page: it only took its page. none: not joined.
  join: 'live' | 'page' | 'none'
  kinds: Kind[]
  rate?: { n: number; before?: number; text: Text }
  sub?: Text
  good?: Text
  rows: Row[]
  stories: Story[]
}

const people: Text = [' জন', '']
// Stays in sight beside the figure; how it was counted opens on a tap.
const self: Text = ['নাগরিকের জানানো', 'Told by citizens']

// Sample offices only: a figure never stands beside a real office.
export const offices: Office[] = [
  {
    id: 'passport',
    name: ['নমুনা পাসপোর্ট অফিস', 'Sample passport office'],
    kind: ['পাসপোর্ট · সরকারি অফিস', 'Passport · government office'],
    service: ['ই-পাসপোর্ট', 'E-passport'],
    join: 'page',
    kinds: ['money', 'papers', 'late', 'known'],
    rate: { n: 33, before: 41, text: ['জন ভোগান্তিতে, প্রতি ১০০ জনে', 'in 100 people met a hassle'] },
    sub: ['১৪৭টি বন্ধ আবেদন থেকে', 'From 147 closed applications'],
    good: ['৯৮ জন বাড়তি টাকা ছাড়া সময়মতো পেয়েছেন', '98 were served on time, without extra money'],
    rows: [
      { id: 'money', n: 27, unit: people, label: ['বাড়তি টাকা চেয়েছে', 'Asked for extra money'], note: ['নাগরিকের জানানো · এসডিজি ১৬.৫.১', 'Told by citizens · SDG 16.5.1'] },
      { id: 'late', n: 32, unit: people, label: ['দেরি হয়েছে', 'Delayed'], how: ['গড়ে ৬ কর্মদিবস বেশি · আবেদনের তারিখ থেকে গোনা', '6 working days late on average · counted from the dates'] },
      { id: 'ontime', n: 115, unit: people, label: ['সময়মতো পেয়েছেন', 'Served on time'], how: ['১৪৭ জনের মধ্যে · ১৫ কর্মদিবসে', 'Of 147 · within 15 working days'] },
      { id: 'papers', n: 14, unit: people, label: ['কাগজের জন্য ফেরত পাঠিয়েছে', 'Sent back over papers'], note: self },
      { id: 'known', n: 9, unit: people, label: ['পরিচিতকে আগে দিয়েছে', 'Served someone they know first'], note: self },
      { id: 'satisfied', n: 104, unit: people, label: ['সেবা পেয়ে সন্তুষ্ট', 'Satisfied with the service'], note: ['নাগরিকের জানানো · এসডিজি ১৬.৬.২', 'Told by citizens · SDG 16.6.2'], how: ['শেষ প্রশ্ন "সন্তুষ্ট?" থেকে, ১৪৭ জনের মধ্যে', 'From the closing question "Satisfied?", of 147'] },
    ],
    stories: [
      {
        when: ['নভেম্বর ২০২৬', 'Nov 2026'],
        proof: 'application',
        text: ['ফাইলের জন্য ১,৫০০ টাকা চেয়েছিল, দিইনি। সময় পার হওয়ার পর GRS-এ অভিযোগ করি, তারপর পাসপোর্ট পেয়েছি।', 'They asked me for 1,500 taka for the file and I did not pay. After the deadline I complained on GRS, then got the passport.'],
        reply: ['আপনার অভিযোগ পেয়েছি। ফাইলের জন্য টাকা চাওয়া নিষেধ। ফাইলের দায়িত্বে কে ছিলেন, খোঁজ নিচ্ছি।', 'We have your complaint. Asking money for a file is not allowed. We are checking who handled the file.'],
        hours: 22,
      },
      {
        when: ['অক্টোবর ২০২৬', 'Oct 2026'],
        proof: 'application',
        text: ['কাগজ ঠিক থাকার পরও দুইবার ফেরত পাঠিয়েছে। কোন কাগজ বাকি, লিখে দেয়নি।', 'My papers were right, yet they sent me back twice. They did not write down which paper was missing.'],
      },
    ],
  },
  {
    id: 'bank',
    name: ['নমুনা ব্যাংক', 'Sample bank'],
    kind: ['ব্যাংক · বেসরকারি', 'Bank · private'],
    service: ['এটিএমের টাকা ফেরত', 'ATM money refund'],
    join: 'live',
    kinds: ['late', 'reject'],
    rate: { n: 24, before: 29, text: ['জন ভোগান্তিতে, প্রতি ১০০ জনে', 'in 100 people met a hassle'] },
    sub: ['৬২টি বন্ধ আবেদন থেকে', 'From 62 closed requests'],
    good: ['১০ দিনে টাকা ফেরত পেয়েছেন ৪৭ জন', '47 people got the money back in 10 days'],
    rows: [
      { id: 'late', n: 15, unit: people, label: ['দেরি হয়েছে', 'Delayed'], how: ['গড়ে ৭ দিন বেশি · ব্যাংকের রেকর্ড থেকে', '7 days late on average · from the bank’s record'] },
      { id: 'ontime', n: 47, unit: people, label: ['১০ দিনে টাকা পেয়েছেন', 'Got the money in 10 days'], how: ['৬২ জনের মধ্যে · ব্যাংকের রেকর্ডে মিলেছে, নাগরিক নিশ্চিত করেছেন', 'Of 62 · matched in the bank’s record, confirmed by the citizen'] },
      { id: 'noreply', n: 6, unit: ['টি', ''], label: ['৪৮ ঘণ্টায় জবাব আসেনি', 'No reply in 48 hours'], how: ['৮৮টি আবেদনের মধ্যে', 'Of 88 requests'] },
      { id: 'reject', n: 4, unit: people, label: ['কারণ ছাড়া বাতিল', 'Rejected without a reason'], note: self },
    ],
    stories: [
      {
        when: ['নভেম্বর ২০২৬', 'Nov 2026'],
        proof: 'record',
        text: ['এটিএমে ৫,০০০ টাকা কেটেছিল, হাতে আসেনি। নবম দিনে ফেরত পেয়েছি।', 'The ATM took 5,000 taka and gave nothing. I got it back on the ninth day.'],
        reply: ['বুথের হিসাব মিলিয়ে টাকা ফেরত দেওয়া হয়েছে।', 'The booth’s account was checked and the money returned.'],
        hours: 6,
      },
    ],
  },
  {
    id: 'fire',
    name: ['নমুনা ফায়ার স্টেশন', 'Sample fire station'],
    kind: ['ফায়ার সার্ভিস · জরুরি সেবা', 'Fire service · emergency'],
    service: ['আগুনে সাড়া', 'Fire response'],
    join: 'none',
    kinds: ['flate', 'never'],
    rate: { n: 21, text: ['বার দেরিতে এসেছে বা আসেনি, প্রতি ১০০ কলে', 'in 100 calls came late or never came'] },
    sub: ['কল করার পর ৩৩ জনের উত্তর থেকে', 'From 33 callers’ answers after the call'],
    good: ['এসেছিল ২৬ জনের কাছে', 'It came to 26 people'],
    rows: [
      { id: 'came', n: 26, unit: people, label: ['এসেছিল', 'Came'], note: self, how: ['কল করার পর নাগরিকের উত্তর', 'Callers’ answers after the call'] },
      { id: 'flate', n: 4, unit: people, label: ['দেরিতে এসেছিল', 'Came late'], note: self, how: ['নাগরিকের নিজের কথা, মাপা সময় নয়', 'The caller’s own word, not a measured time'] },
      { id: 'never', n: 3, unit: people, label: ['আসেনি', 'Never came'], note: self },
    ],
    stories: [],
  },
  {
    id: 'land',
    name: ['নমুনা ভূমি অফিস', 'Sample land office'],
    kind: ['ভূমি · সরকারি অফিস', 'Land · government office'],
    service: ['জমির নামজারি', 'Land mutation'],
    join: 'none',
    kinds: ['money', 'papers', 'late'],
    rows: [],
    stories: [],
  },
]

export const officeById = (id?: string) => offices.find((office) => office.id === id)

const samples: Report[] = [
  { office: 'bank', kind: 'late', on: '2026-11-28', proof: 'record' },
  { office: 'passport', kind: 'money', on: '2026-11-26', amount: 1500, proof: 'seen' },
  { office: 'fire', kind: 'flate', on: '2026-11-25', proof: 'seen' },
  { office: 'passport', kind: 'late', on: '2026-11-24', proof: 'application' },
  { office: 'bank', kind: 'reject', on: '2026-11-21', proof: 'record' },
  { office: 'passport', kind: 'papers', on: '2026-11-19', proof: 'application' },
  { office: 'fire', kind: 'never', on: '2026-11-17', proof: 'seen' },
  { office: 'land', kind: 'money', on: '2026-11-16', amount: 3000, proof: 'seen' },
  { office: 'bank', kind: 'late', on: '2026-11-14', proof: 'record' },
  { office: 'passport', kind: 'money', on: '2026-11-12', amount: 2000, proof: 'application' },
  { office: 'fire', kind: 'flate', on: '2026-11-08', proof: 'seen' },
  { office: 'land', kind: 'late', on: '2026-11-05', proof: 'application' },
]

// Below this an office's own reports stay hidden: one report would point at its author.
export const least = 3

const all = (mine: Mine[]): Report[] =>
  [...mine.filter(({ state }) => state === 'up').map(({ office, kind, on, amount, kept }): Report => ({ office, kind, on, amount, proof: kept ? 'application' : 'seen', own: true })), ...samples]
    .sort((a, b) => b.on.localeCompare(a.on))

export const reportsOf = (id: string, mine: Mine[]) => {
  const found = all(mine).filter(({ office }) => office === id)
  return found.length >= least ? found : []
}

export const ledger = (mine: Mine[]) => all(mine).filter(({ office }) => reportsOf(office, mine).length > 0)

// A report still being checked is counted nowhere.
export const added = (id: string, kind: string, mine: Mine[]) =>
  mine.filter((report) => report.office === id && report.kind === kind && report.state === 'up').length

export const amountIn = (text: string) => {
  const number = Number(text.replace(/[০-৯]/g, (digit) => String('০১২৩৪৫৬৭৮৯'.indexOf(digit))).replace(/\D/g, ''))
  return number > 0 ? number : undefined
}
