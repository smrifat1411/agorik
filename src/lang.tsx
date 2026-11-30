import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import bn from './locales/bn.json'
import en from './locales/en.json'

export type Lang = 'bn' | 'en'
const text: Record<Lang, typeof bn> = { bn, en }

const LangContext = createContext({ lang: 'bn' as Lang, t: bn, setLang: (_: Lang) => {} })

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

  return <LangContext value={{ lang, t: text[lang], setLang }}>{children}</LangContext>
}
