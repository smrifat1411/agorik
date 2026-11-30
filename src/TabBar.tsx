import Icon from './Icon'
import { useLang } from './lang'

export const tabs = ['emergency', 'cases', 'home', 'board', 'more'] as const
export type Tab = (typeof tabs)[number]

export default function TabBar({ active }: { active: Tab }) {
  const { t } = useLang()

  return (
    <nav aria-label={t.mainMenu} className="shrink-0 border-t border-line bg-white px-0.5 pb-[env(safe-area-inset-bottom)]">
      <div className="flex h-[75px] items-center">
        {tabs.map((tab) => {
          const on = tab === active
          const red = tab === 'emergency'
          const color = red ? 'text-danger' : on ? 'text-ink' : 'text-ink-2'
          const pill = on ? (red ? 'bg-danger-soft' : 'bg-track') : ''
          return (
            <a
              key={tab}
              href={tab === 'home' ? '#/' : `#/${tab}`}
              aria-current={on ? 'page' : undefined}
              className={`flex min-h-16 flex-auto flex-col items-center justify-center gap-1 ${color}`}
            >
              <span className={`flex h-[30px] w-14 items-center justify-center rounded-full transition-colors ${pill}`}>
                <Icon name={on ? `${tab}On` : tab} />
              </span>
              <span className={`text-12 whitespace-nowrap ${on || red ? 'font-bold' : ''}`}>{t.tabs[tab]}</span>
            </a>
          )
        })}
      </div>
    </nav>
  )
}
