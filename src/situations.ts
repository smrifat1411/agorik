import type { icons } from './icons'
import { national, wallets, type Phone, type Place, type Service, type Text } from './numbers'

export const order = ['fire', 'road', 'ill', 'theft', 'violence', 'child', 'mind', 'money', 'disaster', 'hazard', 'all', 'other'] as const
export type SituationId = (typeof order)[number]
export type GroupId = 'earthquake' | 'lightning' | 'flood' | 'rail' | 'wire' | 'boat' | 'fireStations' | 'thanas' | 'hospitals' | 'held' | 'noAmbulance'

export type Situation = {
  icon: keyof typeof icons
  row: Phone[]
  page?: Phone[]
  groups?: [GroupId, Phone[]][]
  more: Phone[]
  // The next numbers, by the service that was called.
  next?: Partial<Record<Service, Phone[]>>
  // Its number belongs to the area, so without one the row asks for the area.
  local?: boolean
}

export const pages: SituationId[] = ['fire', 'road', 'ill', 'violence', 'child', 'money', 'disaster', 'hazard', 'all']
// Nothing about these calls is kept on the phone.
export const quiet: string[] = ['violence', 'child', 'mind', 'money']

const askAmbulance: Text = ['অ্যাম্বুলেন্স আছে কি না জিজ্ঞেস করুন', 'Ask whether it has an ambulance']
const opensLater: Text = ['কান পেতে রই খুলবে বিকাল ৩টায়', 'Kaan Pete Roi opens at 3 PM']

export function situations(place: Place | undefined, hour: number, wallet = 0): Record<SituationId, Situation> {
  const { fire102, fireControl, emergency999 } = national
  const fire = place?.fire ?? []
  const hospital = place?.hospital ?? []
  const thana = place?.thana ?? []
  const hospitalMore = place?.hospitalMore ?? []
  const thanaMore = place?.thanaMore ?? []

  const mind: Phone[] =
    hour >= 15 || hour < 3 ? [national.kaanPeteRoi]
    : hour < 6 ? [national.mindspace]
    : hospital.slice(0, 1).map((phone) => ({ ...phone, sub: opensLater }))

  const station = fire.slice(0, 1).map((phone) => ({ ...phone, sub: askAmbulance }))
  const held = [...thana.slice(0, 1), ...thanaMore.slice(0, 1)]
  const notGiven = [...hospital, ...station, ...hospitalMore]

  return {
    fire: { icon: 'fire', row: place ? fire : [fire102], page: place ? fire : [fire102], more: place ? [fire102, fireControl, emergency999] : [fireControl, emergency999], local: true },
    road: {
      icon: 'car',
      row: hospital,
      page: [...hospital.slice(0, 1), ...fire.slice(0, 1), ...thana.slice(0, 1)],
      more: [...hospital.slice(1), ...hospitalMore, ...fire.slice(1), ...thana.slice(1), ...thanaMore, emergency999],
      local: true,
    },
    ill: {
      icon: 'ill',
      row: hospital,
      groups: [['noAmbulance', [...hospital.slice(0, 1), ...(place ? station : [fire102])]], ['held', thana.slice(0, 1)]],
      more: [...hospital.slice(1), ...hospitalMore, ...thanaMore.slice(0, 1), ...(place ? [fire102] : []), emergency999],
      next: {
        police: [...held, ...hospitalMore, ...hospital, fire102, emergency999],
        health: [...notGiven, fire102, emergency999],
        fire: [...hospital, ...hospitalMore, fire102, emergency999],
      },
      local: true,
    },
    theft: { icon: 'police', row: thana, more: [...thanaMore, emergency999], local: true },
    violence: {
      icon: 'violence',
      row: [national.violence109],
      page: [national.violence109, national.child1098, ...thana.slice(0, 1)],
      more: [...thana.slice(1), ...thanaMore, emergency999],
    },
    child: {
      icon: 'child',
      row: [national.missing13219],
      page: [national.missing13219, national.missingCell, ...thana.slice(0, 1)],
      more: [...thana.slice(1), ...thanaMore, national.child1098, emergency999],
    },
    mind: { icon: 'mind', row: mind, more: hospital.filter(({ id }) => id !== mind[0]?.id), local: mind.length === 0 },
    money: { icon: 'pay', row: [], page: [wallets[wallet]], more: [national.cyberWomen, national.bangladeshBank, emergency999] },
    disaster: {
      icon: 'flood',
      row: [],
      groups: [['earthquake', fire], ['lightning', hospital], ['flood', [fire102]]],
      more: [emergency999],
      local: true,
    },
    hazard: {
      icon: 'warn',
      row: [],
      groups: [['rail', thana.slice(0, 1)], ['wire', [national.power]], ['boat', [national.coastGuard]]],
      more: [...(place?.rail ?? []), ...thana.slice(1), ...thanaMore, emergency999],
      local: true,
    },
    all: {
      icon: 'list',
      row: [],
      groups: [['fireStations', fire], ['thanas', thana], ['hospitals', hospital]],
      more: [...thanaMore, ...hospitalMore, fire102, emergency999],
      local: true,
    },
    other: { icon: 'emergency', row: [emergency999], more: [] },
  }
}
