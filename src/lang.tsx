import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import bn from './locales/bn.json'
import en from './locales/en.json'

export type Lang = 'bn' | 'en'
const text: Record<Lang, typeof bn> = { bn, en }

type Values = Record<string, string | number>

const formatIn = (lang: Lang) => (message: string, values: Values) =>
  message.replace(/\{(\w+)\}/g, (_, key: string) => {
    const value = values[key]
    return typeof value === 'number' ? new Intl.NumberFormat(lang).format(value) : value
  })

const LangContext = createContext({ lang: 'bn' as Lang, t: bn, format: formatIn('bn'), setLang: (_: Lang) => {} })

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

  return <LangContext value={{ lang, t: text[lang], format: formatIn(lang), setLang }}>{children}</LangContext>
}
