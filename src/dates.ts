export type Lang = 'bn' | 'en'

export const datesIn = (lang: Lang) => {
  const locale = lang === 'bn' ? 'bn' : 'en-GB'
  const digit = new Intl.NumberFormat(locale)
  const hours = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', hour12: true, dayPeriod: lang === 'bn' ? 'short' : undefined })
  const long = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' })

  const day = (at: number | string) => {
    const found = new Date(typeof at === 'string' ? `${at}T12:00` : at)
    return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: found.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }).format(found)
  }

  function time(at: number) {
    const found = new Date(at)
    const part = (type: string) => hours.formatToParts(found).find((piece) => piece.type === type)?.value
    // Bangla says the part of the day first, and রাত where CLDR has রাত্রি.
    return lang === 'bn' ? `${part('dayPeriod')?.replace('রাত্রি', 'রাত')} ${part('hour')}:${part('minute')}` : hours.format(found)
  }

  const relative = new Intl.RelativeTimeFormat(locale, { numeric: 'always' })
  // How long ago, in the largest unit that fits.
  function ago(at: number) {
    const seconds = Math.max(0, Math.round((Date.now() - at) / 1000))
    if (seconds < 60) return lang === 'bn' ? 'এখন' : 'now'
    const [n, unit] = seconds < 3600 ? [seconds / 60, 'minute' as const] : seconds < 86400 ? [seconds / 3600, 'hour' as const] : [seconds / 86400, 'day' as const]
    return relative.format(-Math.floor(n), unit).replace('ঘন্টা', 'ঘণ্টা')
  }

  return {
    day,
    time,
    ago,
    date: (at: number) => long.format(at),
    digits: (text: string) => text.replace(/\d/g, (found) => digit.format(Number(found))),
    clock: (at: number) => (new Date(at).toDateString() === new Date().toDateString() ? time(at) : `${day(at)}, ${time(at)}`),
  }
}
