import { useSyncExternalStore } from 'react'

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
