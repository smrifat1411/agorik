const list = [
  // Danger first: only three rows are shown.
  { id: 'fire', to: '#/emergency/fire', words: ['আগুন', 'fire', 'agun'] },
  { id: 'heldAmbulance', to: '#/emergency/ill', words: ['অ্যাম্বু', 'এম্বু', 'আটক', 'ambulance'] },
  { id: 'earthquake', to: '#/emergency', words: ['ভূমিকম্প', 'কম্প', 'earthquake'] },
  { id: 'lostChild', to: '#/emergency/child', words: ['হারি', 'বাচ্চা', 'শিশু', 'baccha', 'lost', 'child'] },
  { id: 'mutation', to: '#/answer', words: ['নাম', 'জমি', 'খতিয়ান', 'namjari', 'jomi', 'land', 'mutation'] },
  { id: 'rail', to: '#/emergency/hazard', words: ['রেল', 'rail', 'track'] },
  { id: 'extraMoney', to: '#/answer', words: ['ঘুষ', 'টাকা', 'চাই', 'খরচ', 'ghush', 'bribe', 'money'] },
  { id: 'birth', to: '#/services/identity', words: ['জন্ম', 'নিবন্ধন', 'jonmo', 'birth'] },
  { id: 'passport', to: '#/answer', words: ['পাস', 'passport'] },
  { id: 'pin', to: '#/answer', words: ['পিন', 'বিকাশ', 'pin', 'bkash'] },
  { id: 'bill', to: '#/services/utilities', words: ['বিদ্যু', 'বিল', 'current', 'bill', 'electric'] },
  { id: 'oldAge', to: '#/services/allowances', words: ['ভাতা', 'বয়স্ক', 'vata', 'allowance'] },
  { id: 'dengue', to: '#/services/health', words: ['ডেঙ্গু', 'জ্বর', 'dengue', 'fever'] },
] as const

// Keyboards write য়, ড় and ঢ় in two ways; NFC makes them one.
const plain = (text: string) => text.trim().toLowerCase().normalize('NFC')

// Keyword list for the mockup.
export function suggest(text: string) {
  const query = plain(text)
  if (query.length < 2) return []
  return list
    .filter(({ words }) => words.map(plain).some((word) => query.includes(word) || word.startsWith(query)))
    .slice(0, 3)
}
