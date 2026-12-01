import { useEffect, useState, useSyncExternalStore } from 'react'

function onHash(change: () => void) {
  addEventListener('hashchange', change)
  return () => removeEventListener('hashchange', change)
}

export function usePath() {
  return useSyncExternalStore(onHash, () => location.hash.slice(2))
}

function onConnection(change: () => void) {
  addEventListener('online', change)
  addEventListener('offline', change)
  return () => {
    removeEventListener('online', change)
    removeEventListener('offline', change)
  }
}

export function useOnline() {
  return useSyncExternalStore(onConnection, () => navigator.onLine)
}

export function useCopy() {
  const [last, setLast] = useState<{ key: number; ok: boolean }>()
  async function copy(text: string, key = 0) {
    try {
      await navigator.clipboard.writeText(text)
      setLast({ key, ok: true })
    } catch {
      setLast({ key, ok: false })
    }
  }
  return { copy, last }
}

// Sample speech for the mockup.
export function useSpeech(said: string, onText: (text: string) => void) {
  const online = useOnline()
  const [listening, setListening] = useState(false)
  const [offlineNote, setOfflineNote] = useState(false)

  useEffect(() => {
    if (!listening) return
    if (!online) return setListening(false)
    const timer = setTimeout(() => {
      setListening(false)
      onText(said)
    }, 2400)
    return () => clearTimeout(timer)
  }, [listening, online, said])

  useEffect(() => {
    if (!offlineNote) return
    const timer = setTimeout(() => setOfflineNote(false), 3000)
    return () => clearTimeout(timer)
  }, [offlineNote])

  function toggle() {
    if (!online) return setOfflineNote(true)
    if (!listening) onText('')
    setListening(!listening)
  }

  return { listening, offlineNote, toggle, stop: () => setListening(false) }
}
