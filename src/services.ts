import { answers, call, call333, grsSteps, online, type Action, type Answer, type AnswerId } from './answers.ts'
import { grsForm, legalAid } from './ladder.ts'
import { sources, type Text } from './numbers.ts'

type Source = NonNullable<Answer['source']>
// A row with `to` opens that page. A row without an answer of its own uses the one with its id.
export type Row = { id: string; name: Text; to?: string; answer?: Answer; words?: RegExp }
export type Section = { id: string; name: Text; rows: Row[] }

const bnDigits = (text: string) => text.replace(/\d/g, (digit) => '০১২৩৪৫৬৭৮৯'[Number(digit)])
const dial = (number: string) => call([`${bnDigits(number)}-এ ফোন করুন`, `Call ${number}`], number)
const code = (number: string): Action => ({ label: [`${bnDigits(number)} ডায়াল করুন`, `Dial ${number}`], to: `tel:${encodeURIComponent(number)}` })
const sms = (label: Text, number: string, body: string): Action => ({ label, to: `sms:${number}?body=${encodeURIComponent(body)}` })
const page = (to: string, label: Text): Action => ({ to, label })
const apply = (url: string) => online(['অনলাইনে আবেদন করুন', 'Apply online'], url)

const from = (key: keyof typeof sources, checked: string): Source => [...sources[key], checked]
const portal = from('portal', '2026-07-28')
const birthOffice: Source = [['রেজিস্ট্রার জেনারেলের কার্যালয়', 'Office of the Registrar General'], 'https://orgbdr.gov.bd/pages/static-pages/69cf48059d736d71f1a34c8c', '2026-11-27']
const nid = (tab: string): Source => [['নির্বাচন কমিশন', 'Election Commission'], `https://services.nidw.gov.bd/nid-pub/faq?tab=${tab}`, '2026-11-27']
const tickets: Source = [['স্বাস্থ্য অধিদপ্তর', 'DGHS'], 'https://eappointment.dghs.gov.bd/', '2026-11-27']
const dengueTest: Source = [['বিডিনিউজ২৪', 'bdnews24'], 'https://bdnews24.com/health/6875f4d25cda', '2026-12-05']
const brta: Source = [['বিআরটিএ', 'BRTA'], 'https://brta.gov.bd/pages/office-citizen-charters/6922d8a2933eb65569df9729', '2026-11-27']
const landFees: Source = [['ভূমি মন্ত্রণালয়', 'Ministry of Land'], 'https://land.gov.bd/vumisheba-fee?lang=bn', '2026-11-27']
const powerNews: Source = [['বাংলা ট্রিবিউন', 'Bangla Tribune'], 'https://www.banglatribune.com/business/power-and-fuel/960633', '2026-08-03']

const allDay: Answer['facts'][number] = ['time', ['২৪ ঘণ্টা', '24 hours']]
const trouble: AnswerId[] = ['otherExtra', 'otherLate']

const line = (id: string, name: Text, number: string, source: Source, facts: Answer['facts'] = []): Row =>
  ({ id, name, answer: { title: name, facts, actions: [dial(number)], source, next: [] } })

// Rows with a channel seen on a page we can link. Closed seasons and unconfirmed numbers stay out.
export const sections: Section[] = [
  {
    id: 'health',
    name: ['স্বাস্থ্য', 'Health'],
    rows: [
      {
        id: 'fever',
        name: ['জ্বর বা ডেঙ্গু', 'Fever or dengue'],
        words: /ডেঙ্গু|জ্বর|dengue|fever/,
        answer: {
          title: ['জ্বর বা ডেঙ্গুর ভয় হলে', 'Fever, or you fear dengue'],
          plain: ['সরকারি হাসপাতালে ডেঙ্গুর NS1 পরীক্ষা বিনামূল্যে, ৩১ ডিসেম্বর পর্যন্ত', 'The NS1 dengue test is free at government hospitals, until 31 December'],
          facts: [
            ['where', ['যেকোনো সরকারি হাসপাতাল', 'Any government hospital']],
            ['cost', ['NS1 পরীক্ষা বিনামূল্যে', 'NS1 test: free'], ['৩১ ডিসেম্বর ২০২৬ পর্যন্ত', 'Until 31 Dec 2026']],
          ],
          actions: [call(['ডাক্তারকে ফোন করুন, ১৬২৬৩', 'Call a doctor, 16263'], '16263'), page('#/emergency/ill', ['অবস্থা খারাপ? কাছের হাসপাতাল', 'Getting worse? Nearest hospital'])],
          source: dengueTest,
          next: ['eticket'],
        },
      },
      {
        id: 'eticket',
        name: ['সরকারি হাসপাতালের টিকিট', 'Government hospital ticket'],
        words: /হাসপাতাল.*টিকিট|টিকিট.*হাসপাতাল|বহির্বিভাগ|hospital ticket/,
        answer: {
          title: ['ঘরে বসে হাসপাতালের টিকিট', 'A hospital ticket from home'],
          plain: ['বহির্বিভাগে ডাক্তার দেখানোর টিকিট', 'The ticket to see an outpatient doctor'],
          facts: [
            ['where', ['২৪টি সরকারি হাসপাতাল', '24 government hospitals']],
            ['need', ['মোবাইল নম্বর', 'A mobile number']],
            ['cost', ['হাসপাতালের নিজের ফি', 'The hospital’s own fee'], ['বিকাশ, নগদ, রকেট বা কার্ডে', 'By bKash, Nagad, Rocket or card']],
          ],
          quote: ['টাকা কেটেছে, টিকিট আসেনি? আবার টাকা দেবেন না, ১৬২৬৩-তে জানান।', 'Paid but no ticket? Do not pay again; tell 16263.'],
          actions: [online(['অনলাইনে টিকিট নিন', 'Get the ticket online'], 'https://eappointment.dghs.gov.bd/quick/login'), dial('16263')],
          source: tickets,
          next: trouble,
        },
      },
      { id: 'hospitals', name: ['হাসপাতাল ও অ্যাম্বুলেন্সের নম্বর', 'Hospital and ambulance numbers'], to: '#/emergency/ill' },
    ],
  },
  {
    id: 'identity',
    name: ['পরিচয় ও কাগজপত্র', 'Identity and documents'],
    rows: [
      {
        id: 'birth',
        name: ['জন্ম নিবন্ধন', 'Birth registration'],
        words: /জন্ম|jonmo|birth/,
        answer: {
          title: ['জন্ম নিবন্ধন করতে', 'Registering a birth'],
          facts: [
            ['cost', ['৪৫ দিনের মধ্যে ফ্রি', 'Free within 45 days'], ['৫ বছর পর্যন্ত ২৫ টাকা, তার পরে ৫০ টাকা', 'Tk 25 up to 5 years, Tk 50 after that']],
            ['where', ['আগে অনলাইনে আবেদন', 'First apply online'], ['তারপর ইউনিয়ন পরিষদ, পৌরসভা বা সিটি কর্পোরেশনে', 'Then your union council, municipality or city corporation']],
            ['time', ['১৫ দিনের মধ্যে কাগজ জমা দিন', 'Hand in the papers within 15 days'], ['অনলাইনে আবেদনের পর', 'After applying online']],
          ],
          actions: [apply('https://bdris.gov.bd/br/application'), dial('16152')],
          source: birthOffice,
          next: trouble,
        },
      },
      {
        id: 'death',
        name: ['মৃত্যু নিবন্ধন', 'Death registration'],
        words: /মৃত্যু|death/,
        answer: {
          title: ['মৃত্যু নিবন্ধন করতে', 'Registering a death'],
          facts: [
            ['cost', ['৪৫ দিনের মধ্যে ফ্রি', 'Free within 45 days'], ['৫ বছর পর্যন্ত ২৫ টাকা, তার পরে ৫০ টাকা', 'Tk 25 up to 5 years, Tk 50 after that']],
            ['where', ['নিবন্ধকের অফিসে গিয়ে', 'At the registrar’s office'], ['অনলাইনে নিজে করা যায় না', 'You cannot do it online yourself']],
          ],
          actions: [dial('16152')],
          source: birthOffice,
          next: trouble,
        },
      },
      { id: 'passport', name: ['ই-পাসপোর্ট', 'E-passport'] },
      {
        id: 'birthFix',
        name: ['জন্ম বা মৃত্যু নিবন্ধন সংশোধন', 'Birth or death record correction'],
        answer: {
          title: ['জন্ম বা মৃত্যু নিবন্ধন সংশোধন', 'Correcting a birth or death record'],
          facts: [['cost', ['জন্মতারিখ ১০০ টাকা, অন্য কিছু ৫০', 'Tk 100 for a birth date, Tk 50 for the rest'], ['সনদের কপি ৫০ টাকা', 'A copy of the certificate, Tk 50']]],
          actions: [dial('16152'), online(['অনলাইনে আবেদন করুন', 'Apply online'], 'https://bdris.gov.bd')],
          source: birthOffice,
          next: trouble,
        },
      },
      {
        id: 'nidFix',
        name: ['এনআইডি সংশোধন', 'NID correction'],
        words: /এনআইডি|আইডি কার্ড|ভোটার আইডি|\bnid\b/,
        answer: {
          title: ['এনআইডির ভুল ঠিক করতে', 'Correcting your NID'],
          facts: [
            ['time', ['৪৫ দিন', '45 days'], ['নির্বাচন কমিশনের নির্দেশ', 'By Election Commission order']],
            ['need', ['এনআইডি ওয়েবসাইটে নিজের অ্যাকাউন্ট', 'Your account on the NID site'], ['মোবাইলে মুখ মিলিয়ে খুলতে হয়', 'It is opened with a face check on a phone']],
          ],
          actions: [apply('https://services.nidw.gov.bd/nid-pub'), dial('105')],
          source: nid('faq-correction'),
          next: trouble,
        },
      },
      {
        id: 'nidLost',
        name: ['হারানো বা নষ্ট এনআইডি', 'Lost or damaged NID'],
        answer: {
          title: ['এনআইডি হারালে বা নষ্ট হলে', 'If your NID is lost or damaged'],
          facts: [['then', ['অনলাইনে “পুনর্মুদ্রণ” বেছে আবেদন করুন', 'Apply online and choose “reprint”']]],
          actions: [apply('https://services.nidw.gov.bd/nid-pub'), dial('105')],
          source: nid('faq-lost'),
          next: trouble,
        },
      },
      {
        id: 'clearance',
        name: ['পুলিশ ক্লিয়ারেন্স', 'Police clearance'],
        words: /ক্লিয়ারেন্স|clearance/,
        answer: {
          title: ['পুলিশ ক্লিয়ারেন্স নিতে', 'Getting a police clearance'],
          plain: ['আপনার নামে মামলা নেই, পুলিশের সেই সনদ', 'The police certificate that you have no case'],
          facts: [
            ['cost', ['১,৫০০ টাকা', 'Tk 1,500']],
            ['need', ['অন্তত ৩ মাস মেয়াদের পাসপোর্ট', 'A passport valid for at least 3 months']],
          ],
          actions: [
            apply('https://pcc.police.gov.bd/ords/r/pcc/pcc/home'),
            call(['হেল্পডেস্কে ফোন করুন', 'Call the helpdesk'], '01320001824'),
            sms(['কতদূর হলো, SMS-এ জানুন', 'Check the status by SMS'], '26969', 'PCC S '),
          ],
          source: [['পুলিশ ক্লিয়ারেন্স', 'Police clearance'], 'https://pcc.police.gov.bd/ords/r/pcc/pcc/home', '2026-11-27'],
          next: trouble,
        },
      },
    ],
  },
  {
    id: 'education',
    name: ['ভর্তি, পরীক্ষা ও ফল', 'Admission, exams and results'],
    rows: [
      ...([
        ['ssc', 'এসএসসি', 'SSC', 'SSC DHA 113456 2026', '2026-08-09', 'https://en.prothomalo.com/youth/education/ppduejtsq7'],
        ['hsc', 'এইচএসসি', 'HSC', 'HSC DHA 123456 2026', '2026-10-31', 'https://en.prothomalo.com/youth/education/ztrzx92oij'],
      ] as const).map(([id, bn, en, example, checked, url]): Row => ({
        id,
        name: [`${bn}র ফল`, `${en} result`],
        words: id === 'ssc' ? /এসএসসি|\bssc\b/ : /এইচএসসি|\bhsc\b/,
        answer: {
          title: [`${bn}র ফল, ইন্টারনেট ছাড়া`, `${en} result without internet`],
          facts: [
            ['need', ['বোর্ডের তিন অক্ষর, রোল, সাল', 'Board letters, roll, year'], [`যেমন: ${example}`, `For example: ${example}`]],
            ['cost', ['SMS-এর টাকা কাটবে', 'The SMS is charged']],
          ],
          actions: [sms(['১৬১৪০-এ SMS লিখুন', 'Write the SMS to 16140'], '16140', `${en} `)],
          source: [['প্রথম আলো', 'Prothom Alo'], url, checked],
          next: ['rescrutiny'],
        },
      })),
      {
        id: 'rescrutiny',
        name: ['বোর্ডের খাতা আবার দেখানো', 'Re-checking a board exam result'],
        words: /পুনর্নিরীক্ষণ|খাতা|rescrutiny|re-check/,
        answer: {
          title: ['ফল নিয়ে সন্দেহ হলে', 'If you doubt the result'],
          plain: ['অফিসে এটাকে পুনর্নিরীক্ষণ বলে', 'The board calls it re-scrutiny'],
          facts: [
            ['cost', ['প্রতি পত্রে ১৫০ টাকা', 'Tk 150 for each paper']],
            ['time', ['ফলের পর এক সপ্তাহ', 'One week after the result'], ['২০২৬ সালের এইচএসসিতে ছিল ১ থেকে ৭ নভেম্বর', 'For HSC 2026 it was 1 to 7 November']],
          ],
          actions: [apply('https://rescrutiny.eduboardresults.gov.bd')],
          source: [['বাংলা ট্রিবিউন', 'Bangla Tribune'], 'https://www.banglatribune.com/educations/978096/', '2026-11-01'],
          next: trouble,
        },
      },
      {
        id: 'school',
        name: ['সরকারি স্কুলে ভর্তি', 'Government school admission'],
        words: /স্কুল|school/,
        answer: {
          title: ['সরকারি মাধ্যমিক স্কুলে ভর্তি', 'Government secondary school admission'],
          facts: [
            ['cost', ['গত বছর ছিল ১০০ টাকা', 'It was Tk 100 last year']],
            ['time', ['বছরে একবার', 'Once a year'], ['গত বছর ২১ নভেম্বর থেকে ৫ ডিসেম্বর', 'Last year 21 November to 5 December']],
          ],
          actions: [apply('https://gsa.teletalk.com.bd')],
          source: [['প্রথম আলো', 'Prothom Alo'], 'https://www.prothomalo.com/education/admission/1a1mzhbb5k', '2025-11-15'],
          next: trouble,
        },
      },
    ],
  },
  {
    id: 'utilities',
    name: ['বিদ্যুৎ, গ্যাস ও পানি', 'Power, gas and water'],
    rows: [
      {
        id: 'bill',
        name: ['বিদ্যুৎ বিল বেশি এসেছে', 'Electricity bill too high'],
        words: /বিদ্যুৎ|কারেন্ট|current|electric/,
        answer: {
          title: ['বিল বেশি এলে বা বিদ্যুৎ না থাকলে', 'Bill too high, or no power'],
          facts: [
            ['need', ['বিলে লেখা গ্রাহক নম্বর', 'The customer number on the bill']],
            ['get', ['অভিযোগ নম্বর, চেয়ে লিখে রাখুন', 'A complaint number; ask and keep it']],
          ],
          actions: [dial('16999'), online(['অনলাইনে অভিযোগ করুন', 'Complain online'], grsForm)],
          steps: [{ name: ['আগে ১৬৯৯৯-এ ফোন', 'First, call 16999'], note: ['যেকোনো এলাকার বিদ্যুৎ', 'Electricity in any area'] }, ...grsSteps],
          source: powerNews,
          next: ['billCheck', 'otherExtra'],
        },
      },
      {
        id: 'billCheck',
        name: ['ইন্টারনেট ছাড়া বিদ্যুৎ বিল দেখা', 'See a power bill without internet'],
        words: /বিল|\bbill\b/,
        answer: {
          title: ['ইন্টারনেট ছাড়া বিদ্যুৎ বিল দেখা', 'See a power bill without internet'],
          facts: [
            ['need', ['বিকাশ, গ্রাহক নম্বর আর বিলের মাস', 'bKash, customer number and bill month']],
            ['then', ['পে বিল, ইলেকট্রিসিটি, পল্লী বিদ্যুৎ, চেক বিল', 'Pay bill, electricity, Palli Bidyut, check bill'], ['মাস লিখুন এভাবে: 112026', 'Write the month like this: 112026']],
          ],
          actions: [code('*247#')],
          source: [['প্রথম আলো', 'Prothom Alo'], 'https://www.prothomalo.com/lifestyle/m4sr7scdz4', '2026-08-03'],
          next: ['bill'],
        },
      },
      {
        id: 'gas',
        name: ['গ্যাস লিক বা গন্ধ (তিতাস)', 'Gas leak or smell (Titas)'],
        words: /গ্যাস|\bgas\b/,
        answer: {
          title: ['গ্যাস লিক হলে', 'If gas is leaking'],
          facts: [],
          actions: [dial('16496'), page('#/emergency/fire', ['আগুন লেগেছে? কাছের ফায়ার স্টেশন', 'Fire? Nearest fire station'])],
          source: [['তিতাস গ্যাস', 'Titas Gas'], 'https://titasgas.gov.bd/', '2026-12-01'],
          next: [],
        },
      },
      {
        ...line('water', ['ঢাকা ওয়াসার পানি', 'Dhaka WASA water'], '16162', [['ঢাকা ওয়াসা', 'Dhaka WASA'], 'https://dsip.dwasa.org.bd/faqs/', '2026-12-01'], [allDay]),
        words: /ওয়াসা|পানি|wasa|water/,
      },
      line('breb', ['পল্লী বিদ্যুতে অভিযোগ', 'Palli Bidyut complaint'], '16899', powerNews),
      line('bpdb', ['বিদ্যুৎ উন্নয়ন বোর্ডে অভিযোগ', 'BPDB complaint'], '16200', powerNews),
      line('dpdc', ['ডিপিডিসিতে অভিযোগ', 'DPDC complaint'], '16116', powerNews),
      line('desco', ['ডেসকোতে অভিযোগ', 'DESCO complaint'], '16120', powerNews),
      line('nesco', ['নেসকোতে অভিযোগ', 'NESCO complaint'], '16603', powerNews),
      line('wzpdcl', ['ওজোপাডিকোতে অভিযোগ', 'WZPDCL complaint'], '16117', powerNews),
    ],
  },
  {
    id: 'allowances',
    name: ['ভাতা ও সরকারি সাহায্য', 'Allowances and government help'],
    rows: [
      {
        id: 'allowance',
        name: ['বয়স্ক, বিধবা ও প্রতিবন্ধী ভাতা', 'Old age, widow and disability allowance'],
        words: /ভাতা|vata|allowance/,
        answer: {
          title: ['ভাতার আবেদন করতে', 'Applying for an allowance'],
          plain: ['বয়স্ক, বিধবা ও প্রতিবন্ধী ভাতা', 'Old age, widow and disability allowance'],
          facts: [
            ['time', ['বছরে একবার', 'Once a year'], ['২০২৬ সালে ছিল ১ থেকে ৩১ আগস্ট', 'In 2026 it was 1 to 31 August']],
            ['need', ['ব্যাংক বা মোবাইল ব্যাংকিং হিসাব', 'A bank or mobile banking account'], ['আর নিজের এনআইডিতে তোলা সিম', 'And a SIM on your own NID']],
          ],
          actions: [call333, online(['আবেদনের পাতা দেখুন', 'See the application page'], 'https://dss.bhata.gov.bd/online-application')],
          source: [['ঢাকা টাইমস', 'Dhaka Times'], 'https://www.dhakatimes24.com/2026/08/03/409843', '2026-08-03'],
          next: ['noAllowance', 'otherExtra'],
        },
      },
      {
        id: 'noAllowance',
        name: ['ভাতার টাকা আসেনি', 'Allowance money did not come'],
        answer: {
          title: ['ভাতার টাকা না এলে', 'If the allowance did not come'],
          facts: [['need', ['নিজের এনআইডিতে তোলা সিম', 'A SIM on your own NID'], ['ভাতার টাকা সেই সিমেই আসার নিয়ম', 'By rule the allowance goes to that SIM']]],
          actions: [call333, { ...code('*16001#'), label: ['সিম কার নামে, দেখুন (*১৬০০১#)', 'See whose SIM it is (*16001#)'] }, online(['অনলাইনে অভিযোগ করুন', 'Complain online'], grsForm)],
          steps: grsSteps,
          source: [['প্রথম আলো', 'Prothom Alo'], 'https://en.prothomalo.com/bangladesh/46vd5n0avr', '2025-08-20'],
          next: ['otherExtra'],
        },
      },
      { id: 'relief', name: ['দুর্যোগ বা আগুনে ক্ষতির সাহায্য', 'Relief after a disaster or fire'] },
      { id: 'accident', name: ['সড়ক দুর্ঘটনার ক্ষতিপূরণ', 'Road accident compensation'] },
      line('fighters', ['মুক্তিযোদ্ধা তথ্য', 'Freedom fighters’ information'], '16171', portal),
      line('staff', ['সরকারি কর্মচারী কল্যাণ', 'Government employees’ welfare'], '16109', portal),
    ],
  },
  {
    id: 'land',
    name: ['জমি', 'Land'],
    rows: [
      { id: 'land', name: ['নামজারি', 'Land mutation'] },
      {
        id: 'khatian',
        name: ['খতিয়ানের কপি', 'Copy of a khatian'],
        words: /খতিয়ান|পর্চা|khatian|porcha/,
        answer: {
          title: ['খতিয়ানের কপি নিতে', 'Getting a copy of a khatian'],
          plain: ['জমি কার নামে, সেই সরকারি কাগজ', 'The official paper that says whose land it is'],
          facts: [['cost', ['অনলাইন কপি ১০০ টাকা', 'Online copy, Tk 100'], ['ডাকে সার্টিফায়েড কপি ১৪০ টাকা', 'Certified copy by post, Tk 140']], allDay],
          actions: [dial('16122')],
          source: landFees,
          next: ['landExtra', 'landLate'],
        },
      },
      {
        id: 'map',
        name: ['মৌজা ম্যাপ', 'Mouza map'],
        answer: {
          title: ['মৌজা ম্যাপ নিতে', 'Getting a mouza map'],
          plain: ['এলাকার জমির নকশা', 'The map of the land in your area'],
          facts: [['cost', ['ডাকে ৬৩০ টাকা', 'Tk 630 by post']], allDay],
          actions: [dial('16122')],
          source: landFees,
          next: ['landExtra', 'landLate'],
        },
      },
      {
        id: 'landTax',
        name: ['জমির খাজনা', 'Land tax'],
        words: /খাজনা|ভূমি উন্নয়ন কর|land tax/,
        answer: {
          title: ['জমির খাজনা দিতে', 'Paying land tax'],
          plain: ['অফিসে এটাকে ভূমি উন্নয়ন কর বলে', 'The office calls it land development tax'],
          facts: [['need', ['মোবাইল, এনআইডি নম্বর, জন্মতারিখ', 'Mobile, NID number, date of birth'], ['আর আগের দাখিলা বা খতিয়ান', 'And an earlier receipt or khatian']]],
          actions: [online(['অনলাইনে খাজনা দিন', 'Pay online'], 'https://ldtax.gov.bd'), dial('16122')],
          source: [['ভূমি মন্ত্রণালয়', 'Ministry of Land'], 'https://ldtax.gov.bd/', '2026-11-27'],
          next: ['landExtra'],
        },
      },
    ],
  },
  {
    id: 'law',
    name: ['অভিযোগ, আইন ও অধিকার', 'Complaints, law and rights'],
    rows: [
      { id: 'otherExtra', name: ['ঘুষ বা বাড়তি টাকা চাইলে', 'Asked for a bribe or extra money'] },
      { id: 'otherLate', name: ['অফিস ঘোরালে', 'Sent back and forth by an office'] },
      {
        id: 'legalAid',
        name: ['বিনা খরচে আইনি পরামর্শ', 'Free legal advice'],
        words: /উকিল|আইনি|মামলা|lawyer|legal/,
        answer: {
          title: ['বিনা খরচে আইনি পরামর্শ', 'Free legal advice'],
          plain: ['সরকারি আইনি সহায়তা', 'The government’s legal aid'],
          facts: [['cost', ['ফোনও ফ্রি', 'The call is free too']]],
          actions: [dial(legalAid)],
          source: portal,
          next: [],
        },
      },
      {
        id: 'gdOther',
        name: ['থানায় জিডি', 'A GD at the police station'],
        words: /জিডি|\bgd\b/,
        answer: {
          title: ['থানায় জিডি করতে', 'Filing a GD'],
          plain: ['জিডি মানে থানায় লিখে জানানো', 'A GD is a written report at the police station'],
          facts: [['where', ['কাছের থানায়, ২৪ ঘণ্টা', 'At the nearest station, 24 hours']], ['get', ['জিডি নম্বর, এটা রেখে দিন', 'A GD number; keep it']]],
          actions: [online(['অনলাইনে জিডি করুন', 'File the GD online'], 'https://gd.police.gov.bd/'), page('#/emergency/all', ['কাছের থানার নম্বর', 'Nearest police station'])],
          source: from('gd', '2026-11-29'),
          next: trouble,
        },
      },
      {
        id: 'shop',
        name: ['দোকানে ঠকলে', 'Cheated by a shop'],
        words: /দোকান|ভোক্তা|ঠক|ভেজাল|মেয়াদ|নকল|shop|consumer|cheat/,
        answer: {
          title: ['দোকানে ঠকলে', 'If a shop cheated you'],
          plain: ['বেশি দাম, ওজনে কম, ভেজাল বা মেয়াদ শেষ', 'Overpriced, short weight, adulterated or expired'],
          facts: [
            ['time', ['৩০ দিনের মধ্যে লিখে জানান', 'Complain in writing within 30 days']],
            ['papers', ['কেনার রসিদ', 'The receipt']],
            ['get', ['জরিমানা হলে তার ২৫%', '25% of the fine, if there is one'], ['ভোক্তা অধিকার আইন ২০০৯, ৭৬ ধারা', 'Consumer Rights Act 2009, section 76']],
          ],
          actions: [dial('16121')],
          source: [['ডেইলি স্টার', 'The Daily Star'], 'https://bangla.thedailystar.net/life-living/news-720126', '2026-12-01'],
          next: [],
        },
      },
      {
        id: 'childMarriage',
        name: ['বাল্যবিবাহ ঠেকাতে', 'Stopping a child marriage'],
        words: /বাল্য ?বিবাহ|বাল্য ?বিয়ে|child marriage/,
        answer: {
          title: ['বাল্যবিবাহ ঠেকাতে', 'Stopping a child marriage'],
          facts: [['where', ['ইউএনও বা থানার ওসিকে জানান', 'Tell the UNO or the thana’s OC'], ['মুখে বললেও তাঁদের ঠেকাতে হয়, আইনের ৪ ধারা', 'Even told by word they must stop it, section 4 of the law']]],
          actions: [call(['১০৯-এ ফোন করুন (ফ্রি)', 'Call 109 (free)'], '109'), call(['১০৯৮-এ ফোন করুন (ফ্রি)', 'Call 1098 (free)'], '1098'), page('#/emergency/all', ['কাছের থানার নম্বর', 'Nearest police station'])],
          source: [['বাল্যবিবাহ নিরোধ আইন ২০১৭', 'Child Marriage Restraint Act 2017'], 'http://bdlaws.minlaw.gov.bd/act-print-1207.html', '2026-11-29'],
          next: [],
        },
      },
      {
        ...line('cyber', ['অনলাইনে নারীকে হয়রানি', 'Online harassment of women'], '01320000888', from('cyberWomen', '2026-11-29')),
        words: /সাইবার|অনলাইনে হয়রানি|ফেসবুক|cyber/,
      },
      { id: 'violence', name: ['নারী ও শিশু নির্যাতন', 'Violence against women and children'], to: '#/emergency/violence' },
      line('info', ['সরকারি যেকোনো তথ্য', 'Any government information'], '333', portal),
    ],
  },
  {
    id: 'money',
    name: ['টাকা-পয়সা ও ব্যাংক', 'Money and banks'],
    rows: [
      { id: 'scam', name: ['ফোনে পিন বা ওটিপি চাইলে', 'A caller asks for your PIN or OTP'] },
      { id: 'gone', name: ['টাকা চলে গেলে', 'Your money is gone'], to: '#/emergency/money' },
      { id: 'atm', name: ['এটিএমে টাকা কেটেছে, হাতে আসেনি', 'The ATM took the money but gave none'] },
      {
        id: 'bank',
        name: ['ব্যাংকের বিরুদ্ধে অভিযোগ', 'A complaint against a bank'],
        words: /ব্যাংক|\bbank\b/,
        answer: {
          title: ['ব্যাংকের সেবা নিয়ে অভিযোগ', 'A complaint about a bank'],
          facts: [
            ['where', ['আগে নিজের শাখায় লিখে দিন', 'First in writing at your branch'], ['কাজ না হলে বাংলাদেশ ব্যাংকে', 'If that fails, Bangladesh Bank']],
            ['time', ['ব্যাংক ১০ দিনে জানাবে', 'The bank answers in 10 days'], ['সর্বোচ্চ ৪৫ দিন', '45 at most']],
            ['get', ['জমা দেওয়ার রসিদ, চেয়ে নিন', 'A receipt; ask for it']],
          ],
          actions: [page('#/cases/bank', ['একজনের আবেদন কতদূর, দেখুন', 'See how one request went']), call(['বাংলাদেশ ব্যাংক, ১৬২৩৬', 'Bangladesh Bank, 16236'], '16236')],
          source: from('bangladeshBank', '2026-11-29'),
          next: [],
        },
      },
    ],
  },
  {
    id: 'transport',
    name: ['যাতায়াত ও গাড়ি', 'Travel and vehicles'],
    rows: [
      {
        id: 'licence',
        name: ['ড্রাইভিং লাইসেন্স', 'Driving licence'],
        words: /ড্রাইভিং|লাইসেন্স|driving|licen[cs]e/,
        answer: {
          title: ['ড্রাইভিং লাইসেন্স করতে', 'Getting a driving licence'],
          facts: [
            ['cost', ['লার্নার ৫১৮ টাকা', 'Learner, Tk 518'], ['পরে অপেশাদার ৪,৬২৮, পেশাদার ২,৮৩৮', 'Then 4,628 non-professional, 2,838 professional']],
            ['time', ['ই-লাইসেন্স ১ কর্মদিবসে', 'E-licence in 1 working day'], ['কার্ড ডাকে, ফি দেওয়ার ১৫ থেকে ২০ কর্মদিবসে', 'Card by post, 15 to 20 working days after the fee']],
            ['need', ['নিজের এনআইডিতে তোলা মোবাইল নম্বর', 'A mobile number on your own NID'], ['সাইট খোলা সকাল ৮টা থেকে রাত ১০টা', 'The site is open 8 AM to 10 PM']],
          ],
          actions: [apply('https://bsp.brta.gov.bd'), dial('16107')],
          source: brta,
          next: trouble,
        },
      },
      {
        id: 'plate',
        name: ['গাড়ির নিবন্ধন ও নম্বর প্লেট', 'Vehicle registration and plate'],
        words: /নম্বর প্লেট|গাড়ির নিবন্ধন|number plate/,
        answer: {
          title: ['গাড়ির নিবন্ধন ও নম্বর প্লেট', 'Vehicle registration and plate'],
          facts: [['need', ['যে মোবাইল নম্বর বিআরটিএতে দেওয়া', 'The mobile number BRTA has']]],
          actions: [apply('https://bsp.brta.gov.bd'), dial('16107'), sms(['প্লেট কতদূর, SMS-এ জানুন', 'Check the plate by SMS'], '26969', 'NP')],
          source: brta,
          next: trouble,
        },
      },
      line('rail', ['ট্রেনের তথ্য', 'Train information'], '131', [['বাংলাদেশ রেলওয়ে', 'Bangladesh Railway'], 'https://railway.gov.bd/', '2026-11-26']),
      line('launch', ['লঞ্চ ও নৌপথের যাত্রী সহায়তা', 'Launch and waterway passenger help'], '16113', portal),
    ],
  },
  {
    id: 'jobs',
    name: ['সরকারি চাকরি', 'Government jobs'],
    rows: [
      {
        id: 'job',
        name: ['সরকারি চাকরির আবেদন', 'Government job application'],
        words: /চাকরি|\bjobs?\b/,
        answer: {
          title: ['সরকারি চাকরির আবেদন', 'Government job application'],
          facts: [['cost', ['বিজ্ঞপ্তিতে লেখা ফি', 'The fee in the notice'], ['টেলিটক সিমে SMS দিয়ে', 'By SMS from a Teletalk SIM']]],
          actions: [online(['খোলা বিজ্ঞপ্তি দেখুন', 'See open notices'], 'https://alljobs.teletalk.com.bd/en'), dial('0150012121')],
          source: [['টেলিটক', 'Teletalk'], 'https://alljobs.teletalk.com.bd/en/', '2026-11-28'],
          next: ['otherExtra'],
        },
      },
    ],
  },
  {
    id: 'telecom',
    name: ['মোবাইল ও সিম', 'Mobile and SIM'],
    rows: [
      {
        id: 'sims',
        name: ['নিজের এনআইডিতে কয়টি সিম', 'How many SIMs are on your NID'],
        words: /সিম|\bsims?\b/,
        answer: {
          title: ['নিজের এনআইডিতে কয়টি সিম', 'How many SIMs are on your NID'],
          facts: [['need', ['এনআইডির শেষ ৪ সংখ্যা', 'The last 4 digits of your NID']], ['get', ['সিমের সংখ্যা, SMS-এ', 'The number of SIMs, by SMS'], ['একজনের নামে ১০টির বেশি রাখা যায় না', 'One person may keep 10 at most']]],
          actions: [code('*16001#')],
          source: [['টিবিএস', 'TBS'], 'https://www.tbsnews.net/node/1259591', '2025-10-13'],
          next: [],
        },
      },
      {
        id: 'handset',
        name: ['ফোনসেট বৈধ কি না', 'Is the handset legal'],
        words: /বৈধ|আইএমইআই|imei|handset/,
        answer: {
          title: ['ফোনসেট বৈধ কি না', 'Is the handset legal'],
          facts: [['need', ['১৫ সংখ্যার আইএমইআই', 'The 15-digit IMEI'], ['দেখতে *#06# ডায়াল করুন', 'Dial *#06# to see it']]],
          actions: [sms(['১৬০০২-তে SMS লিখুন', 'Write the SMS to 16002'], '16002', 'KYD ')],
          source: [['ইত্তেফাক', 'Ittefaq'], 'https://en.ittefaq.com.bd/14024/users-urged-to-verify-handset-legality-before-dec', '2025-10-30'],
          next: [],
        },
      },
      line('operator', ['মোবাইল অপারেটরের বিরুদ্ধে অভিযোগ', 'A complaint against a mobile operator'], '100', portal, [allDay]),
    ],
  },
  {
    id: 'abroad',
    name: ['বিদেশ ও হজ', 'Abroad and Hajj'],
    rows: [
      line('migrant', ['প্রবাসী ও পরিবারের সহায়তা', 'Help for migrants and their families'], '16135', portal, [allDay]),
      line('hajj', ['হজের তথ্য', 'Hajj information'], '16136', [['হজ পোর্টাল', 'Hajj portal'], 'https://www.hajj.gov.bd/', '2026-11-28']),
    ],
  },
  {
    id: 'farming',
    name: ['কৃষি ও পশু', 'Farming and livestock'],
    rows: [
      {
        ...line('krishi', ['ফসলের পরামর্শ', 'Advice on crops'], '16123', [['বিএসএস', 'BSS'], 'https://www.bssnews.net/special-stories/401845', '2026-07-02'], [['time', ['সকাল ৯টা থেকে বিকাল ৪টা', '9 AM to 4 PM'], ['শনিবারও', 'Saturday too']]]),
        words: /ফসল|কৃষি|ধান|crop|farm/,
      },
      {
        ...line('vet', ['গরু-ছাগল অসুস্থ হলে', 'A sick cow or goat'], '16358', [['বিএসএস', 'BSS'], 'https://www.bssnews.net/news/309311', '2025-09-07'], [['where', ['ডাক্তার বাড়িতে আসেন', 'The vet comes to you'], ['৩৬০ উপজেলায়', 'In 360 upazilas']]]),
        words: /গরু|ছাগল|পশু|cow|goat|\bvet\b/,
      },
    ],
  },
  {
    id: 'tax',
    name: ['কর ও ব্যবসা', 'Tax and business'],
    rows: [
      line('incomeTax', ['আয়কর রিটার্নের সাহায্য', 'Income tax return help'], '09643717171', [['এনবিআর', 'NBR'], 'https://nbr.gov.bd/eservices/callcenter/ban', '2026-11-28']),
      line('egp', ['সরকারি টেন্ডার (ই-জিপি)', 'Government tenders (e-GP)'], '16575', portal),
    ],
  },
  {
    id: 'emergency',
    name: ['বিপদ ও দুর্যোগ', 'Danger and disaster'],
    rows: [
      { id: 'danger', name: ['বিপদের সব নম্বর', 'All emergency numbers'], to: '#/emergency' },
      {
        ...line('weather', ['ঝড়, বন্যা ও আবহাওয়ার খবর', 'Storm, flood and weather news'], '1090', portal, [['then', ['১ চাপলে সাগরের, ২ চাপলে নদীবন্দরের খবর', 'Press 1 for the sea, 2 for river ports']]]),
        words: /আবহাওয়া|ঝড়|সংকেত|weather|storm/,
      },
    ],
  },
]

export const rows = sections.flatMap(({ rows }) => rows)
export const answerOf = (id: string): Answer => answers[id as AnswerId] ?? rows.find((row) => row.id === id)!.answer

// Keyboards write য়, ড় and ঢ় in two ways, and a number may be typed in either digits.
const plain = (text: string) => text.trim().toLowerCase().normalize('NFC').replace(/[০-৯]/g, (digit) => String('০১২৩৪৫৬৭৮৯'.indexOf(digit)))
const wordsOf = ({ id, name, to }: Row) =>
  plain([...name, ...(to ? [] : answerOf(id).actions.map((action) => action.to).filter((to) => !to.startsWith('http') && !to.startsWith('#')))].join(' '))

export function search(query: string): Section[] {
  const parts = plain(query).split(/\s+/).filter(Boolean)
  return sections
    .map((section) => ({ ...section, rows: section.rows.filter((row) => parts.every((part) => `${wordsOf(row)} ${plain(section.name.join(' '))}`.includes(part))) }))
    .filter(({ rows }) => rows.length > 0)
}

// A row opens by its name, a sentence by the words in it.
export const rowNamed = (question: string) => rows.find(({ name, to }) => !to && name.some((one) => plain(one) === plain(question)))
export const listed = (question: string) =>
  rows.filter(({ words }) => words && new RegExp(words.source.normalize('NFC')).test(plain(question))).map(({ id }) => id).slice(0, 3)
