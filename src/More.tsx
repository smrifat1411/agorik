import { useLang, type Lang } from './lang'

const languages: [Lang, string][] = [
  ['bn', 'বাংলা'],
  ['en', 'English'],
]

export default function More() {
  const { lang, t, setLang } = useLang()

  return (
    <div className="flex items-center gap-3">
      <span id="language" className="flex-1 font-semibold">{t.language}</span>
      <div role="group" aria-labelledby="language" className="flex rounded-field bg-surface p-1">
        {languages.map(([code, name]) => (
          <button
            key={code}
            type="button"
            lang={code}
            aria-pressed={lang === code}
            onClick={() => setLang(code)}
            className={`min-h-11 cursor-pointer rounded-tag px-4 text-14 font-semibold ${lang === code ? 'bg-white text-ink' : 'text-ink-2'}`}
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  )
}
