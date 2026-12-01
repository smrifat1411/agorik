import { phoneById, places, type Phone, type Place, type Service, type Text } from './numbers.ts'
import type { TrackId } from './case'
import type { Waiting } from './waiting'

type Post = { name: Text; to: string }
export type Rung = Post & { days?: number }

export const grs = 'https://www.grs.gov.bd'
export const grsForm = `${grs}/complainWithoutLogin.do`
export const legalAid = '16699'
export const acc = '106'
export const policeHq = '01320000666'

// A real office stands only beside a number to dial or a printed fee. A case, a draft and a count use these.
const samples: Record<Service, Text> = {
  fire: ['নমুনা ফায়ার স্টেশন', 'Sample fire station'],
  health: ['নমুনা জেলা হাসপাতাল', 'Sample district hospital'],
  police: ['নমুনা থানা', 'Sample police station'],
  power: ['নমুনা বিদ্যুৎ অফিস', 'Sample electricity office'],
}
export const officeOf = ({ service }: { service: Service }) => samples[service]

const phonesOf = ({ fire, hospital, hospitalMore, thana, thanaMore, rail }: Place) => [...fire, ...hospital, ...hospitalMore, ...thana, ...thanaMore, ...rail]

export const callsOf = ({ log }: Pick<Waiting, 'log'>) =>
  log.flatMap(({ what, at, phone }) => {
    const found = what === 'call' && phone ? phoneById(phone) : undefined
    return found ? [{ at, phone: found }] : []
  })

const placeOf = (phone: Phone) => places.find((place) => phonesOf(place).some(({ id }) => id === phone.id))
const inMetro = (wait: Pick<Waiting, 'log'>) => callsOf(wait).some(({ phone }) => placeOf(phone)?.metro)
const inRail = (wait: Pick<Waiting, 'log'>) => callsOf(wait).some(({ phone }) => phone.id.startsWith('rail'))

const guideline: Text = ['GRS নির্দেশিকা ২০১৮', 'GRS guideline 2018']
const policeCharter: Text = ['পুলিশ সদর দপ্তরের চার্টার', 'Police HQ charter']

function policePosts(wait: Pick<Waiting, 'log'>): [Post, Post] {
  const oc: Post = { name: ['থানার ওসি', 'Officer in charge of the station'], to: `ভারপ্রাপ্ত কর্মকর্তা, ${samples.police[0]}` }
  return [
    oc,
    inRail(wait) ? { name: ['পুলিশের অভিযোগ কর্মকর্তা', 'Police grievance officer'], to: 'অভিযোগ নিষ্পত্তি কর্মকর্তা, বাংলাদেশ পুলিশ' }
    : inMetro(wait) ? { name: ['পুলিশের উপকমিশনার', 'Deputy Commissioner of police'], to: 'উপকমিশনার, মহানগর পুলিশ' }
    : { name: ['জেলার পুলিশ সুপার', 'Superintendent of Police'], to: 'পুলিশ সুপার' },
  ]
}

const hospitalPosts: [Post, Post] = [
  { name: ['হাসপাতালের তত্ত্বাবধায়ক', 'Superintendent of the hospital'], to: `তত্ত্বাবধায়ক, ${samples.health[0]}` },
  { name: ['হাসপাতালের অভিযোগ কর্মকর্তা', 'Grievance officer of the hospital'], to: `অভিযোগ নিষ্পত্তি কর্মকর্তা, ${samples.health[0]}` },
]

const rungsOf = ([post, grievance]: [Post, Post]): Rung[] => [
  post,
  { ...grievance, name: [`${grievance.name[0]} (GRS)`, `${grievance.name[1]} (GRS)`], days: 30 },
  { name: ['আপিল', 'Appeal'], to: 'আপিল কর্মকর্তা', days: 20 },
  { name: ['মন্ত্রিপরিষদ বিভাগের অভিযোগ সেল', 'Cabinet Division complaint cell'], to: 'অভিযোগ ব্যবস্থাপনা সেল, মন্ত্রিপরিষদ বিভাগ', days: 60 },
]

// The office's own days come first, then the steps of a complaint.
export const passportRungs: Rung[] = [
  { name: ['পাসপোর্ট পাওয়ার কথা', 'The passport is due'], to: '', days: 15 },
  ...rungsOf([
    { name: ['পাসপোর্টের কল সেন্টার, ১৬৪৪৫', 'Passport call centre, 16445'], to: '' },
    { name: ['পাসপোর্টের অভিযোগ কর্মকর্তা', 'Passport grievance officer'], to: 'অভিযোগ নিষ্পত্তি কর্মকর্তা, ইমিগ্রেশন ও পাসপোর্ট অধিদপ্তর' },
  ]),
]

export const trackRungs = (wait: Pick<Waiting, 'log'>, id: TrackId) => rungsOf(id === 'thana' ? policePosts(wait) : hospitalPosts)

export function ladder(wait: Waiting): { rungs: Rung[]; source: Text; url: string } {
  switch (wait.service) {
    case 'fire':
      return {
        rungs: rungsOf([
          { name: ['দায়িত্বপ্রাপ্ত কর্মকর্তা', 'Officer in charge'], to: `দায়িত্বপ্রাপ্ত কর্মকর্তা, ${samples.fire[0]}` },
          { name: ['ফায়ার সার্ভিসের অভিযোগ কর্মকর্তা', 'Fire service grievance officer'], to: 'অভিযোগ নিষ্পত্তি কর্মকর্তা, ফায়ার সার্ভিস ও সিভিল ডিফেন্স' },
        ]),
        source: ['ফায়ার সার্ভিসের চার্টার · ১৬ নভে ২০২৬', 'Fire Service charter · 16 Nov 2026'],
        url: 'https://fireservice.gov.bd/pages/office-citizen-charters/6922d89f933eb65569df94b9',
      }
    case 'police':
      return { rungs: rungsOf(policePosts(wait)), source: policeCharter, url: 'https://www.police.gov.bd/en/citizen_charter' }
    case 'health':
      return { rungs: rungsOf(hospitalPosts), source: guideline, url: grs }
    case 'power':
      return {
        rungs: rungsOf([
          { name: ['দায়িত্বপ্রাপ্ত কর্মকর্তা', 'Officer in charge'], to: `দায়িত্বপ্রাপ্ত কর্মকর্তা, ${samples.power[0]}` },
          { name: ['বিদ্যুৎ অফিসের অভিযোগ কর্মকর্তা', 'Grievance officer of the electricity office'], to: `অভিযোগ নিষ্পত্তি কর্মকর্তা, ${samples.power[0]}` },
        ]),
        source: guideline,
        url: grs,
      }
  }
}
