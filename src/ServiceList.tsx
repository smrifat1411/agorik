import { useState } from 'react'
import Icon from './Icon'
import { useLang } from './lang'
import { search } from './services'
import { button } from './ui'

const visible = 3

// `first` is the section a home tile or an answer came from: on top, with every row.
export default function ServiceList({ first, onAsk }: { first?: string; onAsk: (question: string) => void }) {
  const { t, say, format } = useLang()
  const words = t.list
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(first ? [first] : [])
  const typed = query.trim()
  const found = search(query)
  const sections = [...found.filter(({ id }) => id === first), ...found.filter(({ id }) => id !== first)]
  const toggle = (id: string) => setOpen(open.includes(id) ? open.filter((one) => one !== id) : [...open, id])

  return (
    <>
      <div className="sticky -top-4 z-10 -mx-4 -mt-4 bg-white px-4 pt-4 pb-2">
        <div className="flex h-12 items-center gap-2 rounded-full bg-surface pr-1 pl-4 focus-within:ring-1 focus-within:ring-ink">
          <span className="text-ink-2"><Icon name="search" size={20} /></span>
          <input
            name="service"
            aria-label={words.find}
            placeholder={words.placeholder}
            autoComplete="off"
            enterKeyHint="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="h-11 min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink-2"
          />
          {query && (
            <button type="button" aria-label={words.clear} onClick={() => setQuery('')} className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-2">
              <Icon name="close" size={20} />
            </button>
          )}
        </div>
      </div>

      {sections.map(({ id, name, rows }) => {
        const all = typed !== '' || open.includes(id)
        return (
          <section key={id} className="pt-4">
            <h2 className="font-heading text-18 font-bold">{say(name)}</h2>
            <ul>
              {(all ? rows : rows.slice(0, visible)).map((row) => (
                <li key={row.id} className="border-b border-line">
                  <a href={row.to ?? `#/answer/${id}`} onClick={() => onAsk(say(row.name))} className="flex min-h-12 items-center gap-3 py-2">
                    <span className="min-w-0 flex-1">{say(row.name)}</span>
                    <span className="text-ink-2"><Icon name="next" size={20} /></span>
                  </a>
                </li>
              ))}
            </ul>
            {!typed && rows.length > visible && (
              <button type="button" aria-expanded={all} onClick={() => toggle(id)} className="flex min-h-11 cursor-pointer items-center gap-1 text-14 font-semibold text-ink-2">
                {all ? words.less : format(words.more, { n: rows.length - visible })}
                <span className={all ? '-rotate-90' : 'rotate-90'}><Icon name="next" size={20} /></span>
              </button>
            )}
          </section>
        )
      })}

      <div role="status">
        {sections.length === 0 && (
          <div className="flex flex-col gap-4 pt-4">
            <p className="text-ink-2">{format(words.none, { name: typed })}</p>
            <a href="#/answer" onClick={() => onAsk(typed)} className={`${button} bg-ink text-white`}>{words.ask}</a>
          </div>
        )}
      </div>
    </>
  )
}
