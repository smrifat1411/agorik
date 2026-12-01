import { useOnline } from './hooks'
import Icon from './Icon'
import { useLang } from './lang'

export default function TopBar({ title, back, danger }: { title?: string; back?: string; danger?: boolean }) {
  const { t } = useLang()
  const online = useOnline()
  const status = online ? t.online : t.offline

  return (
    <header className="flex h-14 shrink-0 items-center gap-1 pr-3 pl-1 pt-1">
      {back && (
        <a href={back} aria-label={t.back} className="flex size-11 shrink-0 items-center justify-center rounded-field">
          <Icon name="back" />
        </a>
      )}
      {title ? (
        <h1 className={`truncate font-heading text-18 font-bold ${back ? '' : 'pl-3'}`}>{title}</h1>
      ) : (
        <div className="flex items-center gap-2 pl-3">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
            <path d="M2 19c5 0 6-10 12-10s6 10 12 10" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="14" cy="9" r="3.6" className="fill-marigold" />
          </svg>
          <span className="font-heading text-22 font-bold">Agorik</span>
        </div>
      )}
      {danger && (
        <a href="#/emergency" className="ml-auto flex min-h-11 items-center">
          <span className="flex h-9 items-center gap-2 rounded-full bg-danger pr-4 pl-3 text-14 font-semibold text-white">
            <Icon name="emergencyOn" size={20} />
            {t.tabs.emergency}
          </span>
        </a>
      )}
      <span
        role="img"
        aria-label={status}
        title={status}
        className={`${danger ? '' : 'ml-auto'} flex size-11 shrink-0 items-center justify-center ${online ? 'text-ok' : 'text-ink-2'}`}
      >
        <Icon name={online ? 'tower' : 'towerOff'} />
      </span>
    </header>
  )
}
