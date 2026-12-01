import { useEffect, useRef, useState } from 'react'
import Icon from './Icon'
import { useLang } from './lang'
import Modal from './Modal'

function play() {
  const audio = new AudioContext()
  const tone = audio.createOscillator()
  const sweep = audio.createOscillator()
  const depth = audio.createGain()
  tone.type = 'square'
  tone.frequency.value = 1200
  sweep.frequency.value = 2
  depth.gain.value = 500
  sweep.connect(depth).connect(tone.frequency)
  tone.connect(audio.destination)
  tone.start()
  sweep.start()

  // A held finger is not a tap yet, so some browsers allow sound only when it lifts.
  const resume = () => void audio.resume()
  addEventListener('pointerup', resume)
  return () => {
    removeEventListener('pointerup', resume)
    void audio.close()
  }
}

export default function Siren() {
  const { t } = useLang()
  const [holding, setHolding] = useState(false)
  const [on, setOn] = useState(false)
  const timer = useRef(0)

  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => (on ? play() : undefined), [on])

  function hold() {
    setHolding(true)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      setHolding(false)
      setOn(true)
    }, 700)
  }

  function letGo() {
    clearTimeout(timer.current)
    setHolding(false)
  }

  return (
    <>
      <button
        type="button"
        aria-label={t.help.sirenLabel}
        onPointerDown={hold}
        onPointerUp={letGo}
        onPointerLeave={letGo}
        onPointerCancel={letGo}
        onContextMenu={(event) => event.preventDefault()}
        // A keyboard or a screen reader cannot hold, so their press starts it.
        onClick={(event) => event.detail === 0 && setOn(true)}
        className="relative flex min-h-14 cursor-pointer touch-none items-center justify-center gap-2 overflow-hidden rounded-field border border-danger bg-white px-3 py-2 text-left text-danger select-none"
      >
        <Icon name="emergencyOn" />
        <span className="flex flex-col">
          <span className="text-14 font-bold">{t.help.siren}</span>
          <span className="text-12">{t.help.hold}</span>
        </span>
        <span className={`absolute bottom-0 left-0 h-1 bg-danger ${holding ? 'w-full transition-[width] duration-700 ease-linear' : 'w-0'}`} />
      </button>
      {on && (
        <Modal label={t.help.sirenOn} onClose={() => setOn(false)} className="m-auto h-dvh max-h-none animate-siren bg-danger text-white motion-reduce:animate-none">
          <div className="flex h-full flex-col items-center justify-center gap-12">
            <span className="scale-[4]"><Icon name="emergencyOn" size={28} /></span>
            <p role="status" className="font-heading text-28 font-bold">{t.help.sirenOn}</p>
            <button type="button" autoFocus onClick={() => setOn(false)} className="min-h-16 min-w-48 cursor-pointer rounded-full bg-white px-8 font-heading text-18 font-bold text-danger">
              {t.stop}
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
