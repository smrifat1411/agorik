import { useState, type FormEvent } from 'react'
import { useOnline, useSpeech } from './hooks'
import Icon from './Icon'
import { useLang } from './lang'

export default function Composer({ hint, example, onSend }: { hint: string; example: string; onSend: (text: string) => void }) {
  const { t } = useLang()
  const online = useOnline()
  const [text, setText] = useState('')
  const speech = useSpeech(example, setText)

  function send(event: FormEvent) {
    event.preventDefault()
    if (!text.trim()) return
    onSend(text.trim())
    setText('')
  }

  return (
    <form onSubmit={send} className="relative flex shrink-0 items-center gap-2 border-t border-line px-3 py-2">
      <input
        name="message"
        autoComplete="off"
        enterKeyHint="send"
        aria-label={hint}
        placeholder={speech.listening ? t.home.listening : hint}
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="h-12 min-w-0 flex-1 rounded-full bg-surface px-4 outline-none placeholder:text-ink-2 focus:ring-1 focus:ring-ink"
      />
      {text.trim() ? (
        <button aria-label={t.case.send} className="flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-full bg-ink text-white"><Icon name="send" /></button>
      ) : (
        <button
          type="button"
          aria-label={!online ? t.home.micOffline : speech.listening ? t.home.micStop : t.home.mic}
          aria-pressed={speech.listening}
          onClick={speech.toggle}
          className={`flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-full ${online ? 'bg-marigold' : 'bg-surface text-ink-2'} ${speech.listening ? 'animate-listen motion-reduce:animate-none motion-reduce:ring-4 motion-reduce:ring-marigold-soft' : ''}`}
        >
          <Icon name={online ? 'mic' : 'micOff'} />
        </button>
      )}
      <div role="status" className="absolute right-3 bottom-17 z-10">
        {speech.offlineNote && <p className="rounded-field bg-ink px-4 py-3 text-14 text-white shadow-lg">{t.home.micNote}</p>}
      </div>
    </form>
  )
}
