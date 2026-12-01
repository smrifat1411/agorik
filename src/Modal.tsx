import { useEffect, useRef, type ReactNode } from 'react'
import Icon from './Icon'
import { useLang } from './lang'

type Props = { label: string; className: string; onClose: () => void; children: ReactNode }

export default function Modal({ label, className, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => event.target === event.currentTarget && onClose()}
      className={`w-full max-w-[480px] text-ink backdrop:bg-ink/45 ${className}`}
    >
      {children}
    </dialog>
  )
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const { t } = useLang()
  return (
    <Modal label={title} onClose={onClose} className="m-auto mb-0 animate-up rounded-t-sheet bg-white motion-reduce:animate-none">
      <div className="flex max-h-[82dvh] flex-col">
        <div className="flex items-center pt-2 pr-2 pl-4">
          <h2 className="flex-1 font-heading text-18 font-bold">{title}</h2>
          <button type="button" aria-label={t.close} onClick={onClose} className="flex size-11 cursor-pointer items-center justify-center rounded-full"><Icon name="close" /></button>
        </div>
        <div className="min-h-0 overflow-y-auto px-4 pb-4">{children}</div>
      </div>
    </Modal>
  )
}
