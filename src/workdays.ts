// Government holidays to the end of 2027: prothomalo.com, 5 Nov 2026. Fridays and Saturdays are off anyway.
const fixed = ['2026-12-16', '2027-02-21', '2027-04-14', '2027-05-20', '2027-08-05', '2027-08-25', '2027-10-10', '2027-11-07', '2027-12-16']
const byMoon = [
  '2027-01-24', '2027-03-07', '2027-03-08', '2027-03-09', '2027-03-10', '2027-03-11', '2027-05-16', '2027-05-17', '2027-05-18', '2027-05-19',
  '2027-06-16', '2027-08-15',
]
const listEnds = '2027-12-31'

const noon = (at: number) => {
  const date = new Date(at)
  date.setHours(12, 0, 0, 0)
  return date
}

export function lastDay(from: number, workdays: number) {
  const date = noon(from)
  let about = false
  for (let left = workdays; left > 0; ) {
    date.setDate(date.getDate() + 1)
    const iso = date.toISOString().slice(0, 10)
    if (byMoon.includes(iso) || iso > listEnds) about = true
    if (date.getDay() < 5 && !fixed.includes(iso) && !byMoon.includes(iso)) left--
  }
  return { at: date.getTime(), about }
}

// How many of the counted days have passed, the last day included.
export function daysUsed(from: number, now: number) {
  const date = noon(from)
  const end = noon(now)
  let used = 0
  while (date < end) {
    date.setDate(date.getDate() + 1)
    const iso = date.toISOString().slice(0, 10)
    if (date.getDay() < 5 && !fixed.includes(iso) && !byMoon.includes(iso)) used++
  }
  return used
}

// The first day is day 1.
export const dayCount = (from: number, now: number) => Math.round((noon(now).getTime() - noon(from).getTime()) / 864e5) + 1
