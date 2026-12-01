import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { datesIn, type Lang } from './dates'
import bn from './locales/bn.json'
import en from './locales/en.json'
import type { Text } from './numbers'

export type { Lang }
export type Words = typeof bn
const text: Record<Lang, Words> = { bn, en }

type Values = Record<string, string | number>

const formatIn = (lang: Lang) => (message: string, values: Values) =>
  message.replace(/\{(\w+)\}/g, (_, key: string) => {
    const value = values[key]
    return typeof value === 'number' ? new Intl.NumberFormat(lang).format(value) : value
  })

const valuesFor = (lang: Lang) => ({
  lang,
  t: text[lang],
  format: formatIn(lang),
  say: (both: Text) => both[lang === 'bn' ? 0 : 1],
  ...datesIn(lang),
})

const LangContext = createContext({ ...valuesFor('bn'), setLang: (_: Lang) => {} })

export const useLang = () => useContext(LangContext)

function savedLang(): Lang {
  try {
    return localStorage.getItem('lang') === 'en' ? 'en' : 'bn'
  } catch {
    return 'bn'
  }
}

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState(savedLang)

  useEffect(() => {
    document.documentElement.lang = lang
    try {
      localStorage.setItem('lang', lang)
    } catch {}
  }, [lang])

  return <LangContext value={{ ...valuesFor(lang), setLang }}>{children}</LangContext>
}
