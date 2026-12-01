export type Text = readonly [bn: string, en: string]
export type Service = 'fire' | 'health' | 'police' | 'power'

export type Phone = {
  id: string
  name: Text
  number: string
  source: keyof typeof sources
  url?: string
  checked: string
  sub?: Text
  service?: Service
  // What a call log says: the post, never the office.
  post?: Text
  free?: true
}

export type Place = {
  id: string
  name: Text
  at: string
  metro?: true
  fire: Phone[]
  hospital: Phone[]
  hospitalMore: Phone[]
  thana: Phone[]
  thanaMore: Phone[]
  rail: Phone[]
}

export const sources = {
  fscd: [['ফায়ার সার্ভিস', 'FSCD'], 'https://fireservice.gov.bd/pages/static-pages/6922dcc6933eb65569e11fd1'],
  fscdCharter: [['ফায়ার সার্ভিস', 'FSCD'], 'https://fireservice.gov.bd/pages/office-citizen-charters/6922d89f933eb65569df94b9'],
  police: [['পুলিশ সদর দপ্তর', 'Police HQ'], 'https://www.police.gov.bd/en/unitContact'],
  railPolice: [['রেলওয়ে পুলিশ', 'Railway Police'], 'https://www.railwaypolice.gov.bd/q/contact-us'],
  dghs: [['স্বাস্থ্য অধিদপ্তর', 'DGHS'], 'https://hris.mohfw.gov.bd/public/facility-registry'],
  portal: [['জাতীয় তথ্য বাতায়ন', 'National portal'], 'https://bangladesh.gov.bd/pages/static-pages/69a55ba386514399668e4e89'],
  starMissing: [['ডেইলি স্টার', 'The Daily Star'], 'https://www.thedailystar.net/news/mun-alert-services-launched-rescue-missing-children-hotline-13219-activated-4079996'],
  star109: [['ডেইলি স্টার', 'The Daily Star'], 'https://www.thedailystar.net/supplements/16-days-activism-2025/news/when-danger-strikes-where-can-women-turn-4042526'],
  kaanPeteRoi: [['kaanpeteroi.org', 'kaanpeteroi.org'], 'https://kaanpeteroi.org/helpline-service/'],
  mindspace: [['mindspacebd.com', 'mindspacebd.com'], 'https://mindspacebd.com/'],
  bkash: [['bkash.com', 'bkash.com'], 'https://www.bkash.com/en/customer-service/contact-us'],
  nagad: [['nagad.com.bd', 'nagad.com.bd'], 'https://nagad.com.bd/bn/contact/'],
  rocket: [['dutchbanglabank.com', 'dutchbanglabank.com'], 'https://www.dutchbanglabank.com/rocket/rocket.html'],
  upay: [['upaybd.com', 'upaybd.com'], 'https://www.upaybd.com/need-help'],
  cid: [['cid.gov.bd', 'cid.gov.bd'], 'https://www.cid.gov.bd/hot-line-number-for-cyber-complain'],
  cyberWomen: [['police.gov.bd', 'police.gov.bd'], 'https://www.police.gov.bd/en/police_cyber_support_for_women'],
  bangladeshBank: [['bb.org.bd', 'bb.org.bd'], 'https://www.bb.org.bd/en/index.php/services/cipc_procedure'],
  power: [['powerdivision.gov.bd', 'powerdivision.gov.bd'], 'https://powerdivision.gov.bd/'],
  munAlert: [['munalert.org', 'munalert.org'], 'https://munalert.org'],
  gd: [['gd.police.gov.bd', 'gd.police.gov.bd'], 'https://gd.police.gov.bd/'],
  etsi: [['ETSI TS 122 030', 'ETSI TS 122 030'], 'https://www.etsi.org/deliver/etsi_ts/122000_122099/122030/'],
} satisfies Record<string, [Text, string]>

const registry = (id: number) => `https://hris.mohfw.gov.bd/public/facility-registry/facilities/${id}/profile?tab=detailed-information`
const duty: Text = ['ডিউটি অফিসার · ২৪ ঘণ্টা', 'Duty officer · 24 hours']
const oc: Text = ['ওসি', 'Officer in charge']
const head: Text = ['হাসপাতাল প্রধান', 'Head of the hospital']

const fire = (id: string, name: Text, number: string): Phone => ({ id, name, number, source: 'fscd', checked: '2026-08-11', service: 'fire', post: ['ফায়ার স্টেশন', 'Fire station'] })
const police = (id: string, name: Text, number: string, sub?: Text): Phone => ({
  id, name, number, sub, source: 'police', checked: '2026-11-28', service: 'police',
  post: sub === duty ? ['থানা, ডিউটি অফিসার', 'Police station, duty officer'] : sub === oc ? ['থানার ওসি', 'Officer in charge'] : ['পুলিশ কন্ট্রোল রুম', 'Police control room'],
})
const hospital = (id: string, name: Text, number: string, facility: number, checked: string, sub?: Text): Phone => ({
  id, name, number, sub, source: 'dghs', url: registry(facility), checked, service: 'health',
  post: sub === head ? ['হাসপাতালের প্রধান', 'Head of the hospital'] : ['হাসপাতাল', 'Hospital'],
})

const narsingdiThana: Text = ['নরসিংদী মডেল থানা', 'Narsingdi Model Police Station']
const madhabdiThana: Text = ['মাধবদী থানা', 'Madhabdi Police Station']
const narsingdiHospital: Text = ['নরসিংদী জেলা হাসপাতাল', 'Narsingdi District Hospital']
const uttaraWest: Text = ['উত্তরা পশ্চিম থানা', 'Uttara West Police Station']
const uttaraEast: Text = ['উত্তরা পূর্ব থানা', 'Uttara East Police Station']
const kuwaitHospital: Text = ['কুয়েত বাংলাদেশ মৈত্রী সরকারি হাসপাতাল', 'Kuwait Bangladesh Friendship Govt. Hospital']
const lohagaraThana: Text = ['লোহাগাড়া থানা', 'Lohagara Police Station']
const lohagaraHospital: Text = ['লোহাগাড়া উপজেলা স্বাস্থ্য কমপ্লেক্স', 'Lohagara Upazila Health Complex']

// Three sample areas for the mockup. The full directory comes in the build phase.
export const places: Place[] = [
  {
    id: 'narsingdi',
    name: ['নরসিংদী সদর', 'Narsingdi Sadar'],
    at: '23.93223,90.71541',
    fire: [
      fire('fireNarsingdi', ['নরসিংদী ফায়ার স্টেশন', 'Narsingdi Fire Station'], '01901020902'),
      fire('fireMadhabdi', ['মাধবদী ফায়ার স্টেশন', 'Madhabdi Fire Station'], '01901020904'),
    ],
    hospital: [
      hospital('hospitalNarsingdi', narsingdiHospital, '01701248152', 447, '2026-11-22'),
      hospital('hospital100', ['১০০ শয্যা বিশিষ্ট জেলা হাসপাতাল, নরসিংদী', 'Narsingdi 100 Bed Zilla Hospital'], '01730324787', 448, '2026-11-15', ['জরুরি বিভাগ · ২৪ ঘণ্টা', 'Emergency desk · 24 hours']),
    ],
    hospitalMore: [hospital('hospitalNarsingdi2', narsingdiHospital, '02224452092', 447, '2026-11-22')],
    thana: [police('thanaNarsingdi', narsingdiThana, '01320091380', duty), police('thanaMadhabdi', madhabdiThana, '01320091541', duty)],
    thanaMore: [
      police('ocNarsingdi', narsingdiThana, '01320091375', oc),
      police('ocMadhabdi', madhabdiThana, '01320091536', oc),
      police('controlNarsingdi', ['নরসিংদী জেলা পুলিশ কন্ট্রোল রুম', 'Narsingdi police control room'], '01320092298'),
    ],
    rail: [],
  },
  {
    id: 'uttara',
    name: ['উত্তরা, ঢাকা', 'Uttara, Dhaka'],
    at: '23.87470,90.38980',
    metro: true,
    fire: [fire('fireUttara', ['উত্তরা ফায়ার স্টেশন', 'Uttara Fire Station'], '01901020782')],
    hospital: [hospital('hospitalUttara', kuwaitHospital, '0248958918', 23250, '2026-11-26')],
    hospitalMore: [hospital('hospitalUttara2', kuwaitHospital, '0248958920', 23250, '2026-11-26')],
    thana: [police('thanaUttaraWest', uttaraWest, '01320041824', duty), police('thanaUttaraEast', uttaraEast, '01320041796', duty)],
    thanaMore: [police('ocUttaraWest', uttaraWest, '01320041817', oc), police('ocUttaraEast', uttaraEast, '01320041789', oc)],
    rail: [
      { id: 'railControl', name: ['রেলওয়ে পুলিশ কন্ট্রোল রুম, ঢাকা', 'Railway Police control room, Dhaka'], number: '01320179098', source: 'railPolice', checked: '2026-11-29', service: 'police', post: ['রেলওয়ে পুলিশ', 'Railway Police'] },
      { ...police('railThana', ['ঢাকা রেলওয়ে থানা', 'Dhaka Railway Police Station'], '01320178646', duty), checked: '2026-11-29' },
    ],
  },
  {
    id: 'lohagara',
    name: ['লোহাগাড়া, চট্টগ্রাম', 'Lohagara, Chattogram'],
    at: '21.98607,92.11205',
    fire: [fire('fireLohagara', ['লোহাগাড়া ফায়ার স্টেশন', 'Lohagara Fire Station'], '01901021605')],
    hospital: [hospital('hospitalLohagara', lohagaraHospital, '01730324449', 787, '2026-11-14', ['জরুরি বিভাগ · ২৪ ঘণ্টা', 'Emergency desk · 24 hours'])],
    hospitalMore: [hospital('hospitalLohagara2', lohagaraHospital, '01701248418', 787, '2026-11-14', head)],
    thana: [police('thanaLohagara', lohagaraThana, '01320107813', duty)],
    thanaMore: [police('ocLohagara', lohagaraThana, '01320107808', oc)],
    rail: [],
  },
]

export const national = {
  fire102: { id: 'fire102', name: ['ফায়ার সার্ভিস ও সিভিল ডিফেন্স', 'Fire Service and Civil Defence'], number: '102', source: 'portal', checked: '2026-07-28', service: 'fire', post: ['১০২', '102'] },
  fireControl: { id: 'fireControl', name: ['ফায়ার সার্ভিস কন্ট্রোল রুম', 'Fire Service control room'], number: '01901020077', source: 'fscdCharter', checked: '2026-11-16', service: 'fire', post: ['কন্ট্রোল রুম', 'Control room'] },
  emergency999: { id: 'emergency999', name: ['জাতীয় জরুরি সেবা', 'National emergency'], number: '999', source: 'portal', checked: '2026-07-28', free: true, post: ['৯৯৯', '999'] },
  violence109: { id: 'violence109', name: ['নারী ও শিশু নির্যাতন প্রতিরোধ', 'Violence against women and children'], number: '109', source: 'star109', checked: '2025-11-24', free: true },
  child1098: { id: 'child1098', name: ['চাইল্ড হেল্পলাইন', 'Child helpline'], number: '1098', source: 'portal', checked: '2026-07-28', free: true },
  missing13219: { id: 'missing13219', name: ['হারানো শিশু (সিআইডি)', 'Missing children (CID)'], number: '13219', source: 'starMissing', checked: '2026-01-13', free: true },
  missingCell: { id: 'missingCell', name: ['সিআইডি মিসিং চিলড্রেন সেল', 'CID Missing Children Cell'], number: '01320017060', source: 'starMissing', checked: '2026-01-13' },
  kaanPeteRoi: { id: 'kaanPeteRoi', name: ['কান পেতে রই', 'Kaan Pete Roi'], number: '09612119911', source: 'kaanPeteRoi', checked: '2026-11-29', sub: ['NGO · বিকাল ৩টা থেকে রাত ৩টা', 'NGO · 3 PM to 3 AM'] },
  mindspace: { id: 'mindspace', name: ['ভেন্ট বাই মাইন্ডস্পেস', 'Vent by Mindspace'], number: '09678678778', source: 'mindspace', checked: '2026-11-29', sub: ['NGO · সন্ধ্যা ৬টা থেকে সকাল ৬টা', 'NGO · 6 PM to 6 AM'] },
  cyberPolice: { id: 'cyberPolice', name: ['সিআইডি সাইবার পুলিশ সেন্টার', 'CID Cyber Police Centre'], number: '01320010148', source: 'cid', checked: '2026-11-29' },
  cyberWomen: { id: 'cyberWomen', name: ['পুলিশ সাইবার সাপোর্ট ফর উইমেন', 'Police Cyber Support for Women'], number: '01320000888', source: 'cyberWomen', checked: '2026-11-29', sub: ['নারীদের জন্য', 'For women'] },
  bangladeshBank: { id: 'bangladeshBank', name: ['বাংলাদেশ ব্যাংক (সিআইপিসি)', 'Bangladesh Bank (CIPC)'], number: '16236', source: 'bangladeshBank', checked: '2026-11-29', sub: ['অফিস সময়ে, কর্মদিবসে', 'Office hours, working days'] },
  power: { id: 'power', name: ['বিদ্যুৎ বিভাগ কল সেন্টার', 'Power Division call centre'], number: '16999', source: 'power', checked: '2026-11-29', service: 'power', post: ['বিদ্যুৎ কল সেন্টার', 'Electricity call centre'] },
  coastGuard: { id: 'coastGuard', name: ['কোস্ট গার্ড', 'Coast Guard'], number: '16111', source: 'portal', checked: '2026-07-28' },
  forwardCheck: { id: 'forwardCheck', name: ['কল ফরওয়ার্ড চালু কি না', 'Is call forwarding on?'], number: '*#21#', source: 'etsi', checked: '2026-11-29' },
  forwardOff: { id: 'forwardOff', name: ['সব কল ফরওয়ার্ড বন্ধ', 'Cancel all call forwarding'], number: '##002#', source: 'etsi', checked: '2026-11-29' },
} satisfies Record<string, Phone>

export const wallets = [
  { label: ['বিকাশ', 'bKash'], id: 'bkash', name: ['বিকাশ হেল্পলাইন', 'bKash helpline'], number: '16247', source: 'bkash', checked: '2026-11-29', sub: ['২৪ ঘণ্টা', '24 hours'] },
  { label: ['নগদ', 'Nagad'], id: 'nagad', name: ['নগদ হেল্পলাইন', 'Nagad helpline'], number: '16167', source: 'nagad', checked: '2026-11-29' },
  { label: ['রকেট', 'Rocket'], id: 'rocket', name: ['রকেট হেল্পলাইন', 'Rocket helpline'], number: '16216', source: 'rocket', checked: '2026-11-29' },
  { label: ['উপায়', 'Upay'], id: 'upay', name: ['উপায় হেল্পলাইন', 'Upay helpline'], number: '16268', source: 'upay', checked: '2026-11-29', sub: ['২৪ ঘণ্টা', '24 hours'] },
] satisfies (Phone & { label: Text })[]

const all: Phone[] = [...Object.values(national), ...wallets]
for (const { fire, hospital, hospitalMore, thana, thanaMore, rail } of places) all.push(...fire, ...hospital, ...hospitalMore, ...thana, ...thanaMore, ...rail)

export const phoneById = (id: string) => all.find((phone) => phone.id === id)
export const postOf = ({ post, name }: Phone) => post ?? name
