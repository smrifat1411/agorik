import { outcome, type Case, type Story, type TrackId, type Wrong } from './case.ts'
import { datesIn } from './dates.ts'
import { callsOf, ladder, officeOf, passportRungs, trackRungs } from './ladder.ts'
import { bribed, moneyIn } from './night.ts'
import { postOf } from './numbers.ts'
import { limit, type Passport, type Told } from './passport.ts'
import { lastDay } from './workdays.ts'

const { date, digits, time } = datesIn('bn')

const events: Record<string, string> = {
  fire: 'আগুনের খবর',
  road: 'সড়ক দুর্ঘটনার খবর',
  theft: 'ঘটনার খবর',
  disaster: 'দুর্যোগের খবর',
  hazard: 'বিপদের খবর',
}
const results = { never: 'সাহায্য আসেনি।', late: 'সাহায্য দেরিতে এসেছে।', came: 'জানানোর পর সাহায্য এসেছে।' }
const charter = ' চার্টারে এই সেবার সময় লেখা আছে “সংবাদ প্রাপ্তি থেকে কার্যক্রম শেষ না হওয়া পর্যন্ত”।'

const callList = (found: Case) =>
  callsOf(found)
    .map(({ at, phone }, index, calls) => {
      const newDay = index === 0 || date(at) !== date(calls[index - 1].at)
      return `${newDay ? `${date(at)} ` : ''}${time(at)}, ${postOf(phone)[0]}`
    })
    .join('; ')

// Always in Bangla, the language the offices take.
export function draft(found: Case, rung: number): string {
  if (found.drafts[rung] !== undefined) return found.drafts[rung]

  const calls = callsOf(found)
  const facts =
    `${events[found.situation]} জানাতে ${digits(String(calls.length))} বার ফোন করেছি (${callList(found)})। ` +
    results[outcome(found)] +
    (found.service === 'fire' ? charter : '')
  const office = officeOf(found)[0]

  const sent = found.acts.filter(({ what }) => what === 'sent')
  const complaint = sent[1]
  const number = found.acts.findLast(({ what, at, text }) => what === 'number' && text && complaint && at > complaint.at && (!sent[2] || at < sent[2].at))?.text
  const tracking = `ট্র্যাকিং নম্বর ${number ? digits(number) : '[নম্বর]'}`
  const complainedOn = complaint ? date(complaint.at) : '[তারিখ]'

  const to = `বরাবর: ${ladder(found).rungs[rung].to}`
  switch (rung) {
    case 0:
      return `${to}\nবিষয়: খবর দেওয়ার পরও সময়মতো সাহায্য না পাওয়া\n\n${office}। ${facts}\n\nকেন এমন হলো, জানানোর এবং ব্যবস্থা নেওয়ার অনুরোধ করছি।`
    case 1:
      return `${to}\nবিষয়: খবর দেওয়ার পরও সময়মতো সাহায্য না পাওয়ার অভিযোগ\n\n${office}। ${facts} দায়িত্বপ্রাপ্ত অফিসকে জানিয়েও সমাধান পাইনি।\n\nঘটনা তদন্ত করে ফল জানানোর অনুরোধ করছি।`
    case 2:
      return `${to}\nবিষয়: অভিযোগের আপিল\n\n${office}। ${complainedOn} GRS-এ অভিযোগ করেছি (${tracking}), সমাধান পাইনি। ${facts}\n\nআপিল হিসেবে নিষ্পত্তির অনুরোধ করছি।`
    default:
      return `${to}\nবিষয়: আপিলের পরও সমাধান না পাওয়া\n\n${office}। ${facts} ${complainedOn} GRS-এ অভিযোগ (${tracking}) এবং আপিলের পরও সমাধান পাইনি।\n\nঅভিযোগ ব্যবস্থাপনা সেলের হস্তক্ষেপ চাই।`
  }
}

const patients = { parent: 'আমি রোগীর সন্তান।', spouse: 'আমি রোগীর স্বামী/স্ত্রী।', child: 'আমি রোগীর বাবা/মা।', other: '' }
const blockers = { staff: 'যারা আটকেছে, তাদের মধ্যে হাসপাতালের লোক ছিল।', outside: 'যারা আটকেছে, তারা বাইরের লোক।', unknown: '' }
const said: Record<Exclude<Wrong, 'held'>, (story: Story) => string> = {
  notGiven: () => 'সরকারি অ্যাম্বুলেন্স চেয়েছি, দেওয়া হয়নি।',
  tip: ({ told }) => `${moneyIn(told) ?? 'বকশিশ বা বাড়তি টাকা'} নেওয়া হয়েছে।`,
  oxygen: () => 'টাকা না পেয়ে অক্সিজেন খুলে নেওয়া হয়েছে।',
  broker: () => 'দালাল ধরতে বলা হয়েছে।',
  rude: () => 'খারাপ ব্যবহার করা হয়েছে।',
}

function nightFacts(found: Case, story: Story, track: TrackId) {
  const { wrongs, who, patient } = story
  const lines =
    track === 'thana'
      ? ['রোগী নিয়ে রওনা হওয়ার সময় অ্যাম্বুলেন্স আটকে রাখা হয়েছে।', who && blockers[who], '[গাড়ির নম্বর, কতক্ষণ আটকে ছিল, সাক্ষী: জানা থাকলে লিখুন]']
      : [
          ...wrongs.flatMap((wrong) => (wrong === 'held' ? [] : [said[wrong](story)])),
          who === 'staff' && 'অ্যাম্বুলেন্স আটকানোর সময় হাসপাতালের লোক ছিল।',
        ]
  return [`${date(found.log[0]?.at ?? found.openedAt)}, ${officeOf({ service: 'health' })[0]}।`, ...lines, patient && patients[patient], `ফোন করেছি: ${callList(found)}।`]
    .filter(Boolean)
    .join(' ')
}

export function nightDraft(found: Case, track: TrackId, rung: number): string {
  const kept = found.drafts[`${track}${rung}`]
  if (kept !== undefined || !found.story) return kept ?? ''

  const to = `বরাবর: ${trackRungs(found, track)[rung].to}`
  const about =
    track === 'thana' ? 'অ্যাম্বুলেন্স আটকে রাখা'
    : bribed(found.story) ? 'রোগী নিয়ে যাওয়ার সময় সরকারি সেবা না দেওয়া ও টাকা নেওয়া'
    : 'রোগী নিয়ে যাওয়ার সময় সরকারি সেবা না দেওয়া'
  const facts = nightFacts(found, found.story, track)

  const acts = found.acts.filter((act) => act.track === track)
  const filed = acts.filter(({ what }) => what === 'sent')[1]
  const number = filed && acts.find(({ what, at }) => what === 'number' && at > filed.at)?.text
  const onGrs = `${filed ? date(filed.at) : '[তারিখ]'} GRS-এ অভিযোগ করেছি (ট্র্যাকিং নম্বর ${number ? digits(number) : '[নম্বর]'})`
  const before =
    track === 'hospital' ? 'হাসপাতালের তত্ত্বাবধায়ককে জানিয়েও সমাধান পাইনি।'
    : acts.some(({ text }) => text === 'taken') ? 'থানায় লিখিত অভিযোগ দিয়েছি, ব্যবস্থা নেওয়া হয়নি।'
    : 'থানা আমার লিখিত অভিযোগ নেয়নি।'

  switch (rung) {
    case 0:
      return `${to}\nবিষয়: ${about}\n\n${facts}\n\n${track === 'thana' ? 'লিখিত অভিযোগ হিসেবে নিয়ে তদন্তের অনুরোধ করছি।' : 'কেন এমন হলো, জানানোর এবং ব্যবস্থা নেওয়ার অনুরোধ করছি।'}`
    case 1:
      return `${to}\nবিষয়: ${about}, অভিযোগ\n\n${facts} ${before}\n\nঘটনা তদন্ত করে ফল জানানোর অনুরোধ করছি।`
    case 2:
      return `${to}\nবিষয়: অভিযোগের আপিল\n\n${facts} ${onGrs}, সমাধান পাইনি।\n\nআপিল হিসেবে নিষ্পত্তির অনুরোধ করছি।`
    default:
      return `${to}\nবিষয়: আপিলের পরও সমাধান না পাওয়া\n\n${facts} ${onGrs}। আপিলের পরও সমাধান পাইনি।\n\nঅভিযোগ ব্যবস্থাপনা সেলের হস্তক্ষেপ চাই।`
  }
}

const taka = new Intl.NumberFormat('bn')
const toldText: Partial<Record<Told['kind'], (told: Told) => string>> = {
  money: ({ amount }) => (amount ? `ফাইলের জন্য আরও ${taka.format(amount)} টাকা চাওয়া হয়েছে` : 'ফাইলের জন্য বাড়তি টাকা চাওয়া হয়েছে'),
  papers: () => 'কাগজের কথা বলে আমাকে ফিরিয়ে দেওয়া হয়েছে',
  known: () => 'সিরিয়াল না মেনে পরিচিত একজনকে আগে সেবা দেওয়া হয়েছে',
}

export function passportDraft(found: Passport, rung: number): string {
  if (found.drafts[rung] !== undefined) return found.drafts[rung]

  const id = found.id ? digits(found.id) : '[আবেদন নম্বর]'
  const last = date(lastDay(found.from, limit).at)
  const told = found.told.flatMap((one) => (toldText[one.kind] ? [` ${date(one.at)} অফিসে ${toldText[one.kind]!(one)}।`] : [])).join('')
  const facts =
    `আমি ${date(found.from)} নমুনা পাসপোর্ট অফিসে ছবি আর আঙুলের ছাপ দিয়েছি (আবেদন নম্বর ${id})। ` +
    `পাসপোর্ট অধিদপ্তরের সেবা প্রদান প্রতিশ্রুতি অনুযায়ী ${taka.format(limit)} কর্মদিবসে, অর্থাৎ ${last}-এর মধ্যে পাসপোর্ট পাওয়ার কথা। এখনো পাইনি।${told}`

  const filed = found.acts.filter(({ what }) => what === 'sent')[1]
  const number = filed && found.acts.find(({ what, at }) => what === 'number' && at > filed.at)?.text
  const onGrs = `${filed ? date(filed.at) : '[তারিখ]'} GRS-এ অভিযোগ করেছি (ট্র্যাকিং নম্বর ${number ? digits(number) : '[নম্বর]'})`

  const to = `বরাবর: ${passportRungs[rung].to}`
  switch (rung) {
    case 1:
      return `${facts} ফাইল কোথায় আটকে আছে, আর কবে পাব?`
    case 2:
      return `${to}\nবিষয়: নির্ধারিত সময়ে ই-পাসপোর্ট না পাওয়া\n\n${facts}\n\nদ্রুত পাসপোর্ট দেওয়ার এবং দেরির কারণ জানানোর অনুরোধ করছি।`
    case 3:
      return `${to}\nবিষয়: অভিযোগের আপিল\n\n${facts} ${onGrs}, সমাধান পাইনি।\n\nআপিল হিসেবে নিষ্পত্তির অনুরোধ করছি।`
    default:
      return `${to}\nবিষয়: আপিলের পরও সমাধান না পাওয়া\n\n${facts} ${onGrs}। আপিলের পরও সমাধান পাইনি।\n\nঅভিযোগ ব্যবস্থাপনা সেলের হস্তক্ষেপ চাই।`
  }
}
