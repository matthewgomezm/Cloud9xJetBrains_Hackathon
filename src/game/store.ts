import type { Store } from '../core/scores'

/** The browser's storage, or a temporary stand-in if the browser blocks it (scores then last until reload). */
export const store: Store = openStore()

function openStore(): Store {
  try {
    return window.localStorage
  } catch {
    const data = new Map<string, string>()
    return {
      getItem: (key) => data.get(key) ?? null,
      setItem: (key, value) => void data.set(key, value),
      removeItem: (key) => void data.delete(key),
    }
  }
}
