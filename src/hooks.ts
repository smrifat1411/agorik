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
  // The last words it heard, so the screen can ask for a look before sending.
  const [heard, setHeard] = useState('')

  useEffect(() => {
    if (!listening) return
    if (!online) return setListening(false)
    const words = said.split(' ')
    let n = 0
    const timer = setInterval(() => {
      n += 1
      const text = words.slice(0, n).join(' ')
      onText(text)
      setHeard(text)
      if (n === words.length) setListening(false)
    }, Math.min(420, 4000 / words.length))
    return () => clearInterval(timer)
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

  return { listening, offlineNote, heard, toggle, stop: () => setListening(false) }
}
