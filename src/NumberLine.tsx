import Icon from './Icon'
import { useLang } from './lang'
import { sources, type Phone } from './numbers'

export const withDash = (number: string) =>
  /^0[19]\d{9}$/.test(number) ? `${number.slice(0, 5)}-${number.slice(5)}`
  : /^02\d{7,}$/.test(number) ? `02-${number.slice(2)}`
  : number

const buttons = {
  soft: 'bg-danger-soft text-danger',
  filled: 'bg-danger text-white',
  outlined: 'border border-danger bg-white text-danger',
  quiet: 'border border-line bg-white',
}

type Props = {
  phone: Phone
  look: keyof typeof buttons
  big?: boolean
  asking: boolean
  talkedAt?: number
  onCall: () => void
  onTalked: (reached: boolean) => void
}

export default function NumberLine({ phone, look, big, asking, talkedAt, onCall, onTalked }: Props) {
  const { t, format, say, digits, day, clock } = useLang()
  const name = say(phone.name)
  const number = digits(withDash(phone.number))
  const [source, url] = sources[phone.source]

  return (
    <div>
      <div className="flex items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-14 font-semibold">{name}</span>
          {phone.sub && <span className="text-12 text-ink-2">{say(phone.sub)}</span>}
          <span className="flex flex-wrap items-baseline gap-x-2">
            <span className={`font-heading font-bold ${big ? 'text-22' : 'text-18'}`}>{number}</span>
            {phone.free && <span className="text-12 font-bold text-ok">{t.emergency.free}</span>}
            <a href={phone.url ?? url} target="_blank" rel="noreferrer" className="py-1 text-12 text-ink-2">
              {say(source as [string, string])} · {day(phone.checked)}
            </a>
          </span>
        </div>
        <a
          href={`tel:${encodeURIComponent(phone.number)}`}
          aria-label={format(t.emergency.call, { name, number })}
          onClick={onCall}
          className={`flex size-12 shrink-0 items-center justify-center rounded-full ${buttons[look]}`}
        >
          <Icon name="call" />
        </a>
      </div>
      <div aria-live="polite">
        {asking && (
          <div role="group" aria-label={t.emergency.talked} className="mt-2 flex items-center gap-2 rounded-field bg-surface py-1 pr-1 pl-3 text-14 font-semibold">
            <span className="flex-1">{t.emergency.talked}</span>
            <button type="button" onClick={() => onTalked(true)} className="min-h-11 cursor-pointer rounded-field bg-white px-4">
              {t.emergency.yes}
            </button>
            <button type="button" onClick={() => onTalked(false)} className="min-h-11 cursor-pointer rounded-field bg-ink px-4 text-white">
              {t.emergency.notReached}
            </button>
          </div>
        )}
        {!asking && talkedAt !== undefined && (
          <p className="mt-2 flex items-center gap-2 text-12 text-ink-2">
            <Icon name="check" size={16} />
            {format(t.emergency.calledAt, { time: clock(talkedAt) })}
          </p>
        )}
      </div>
    </div>
  )
}
