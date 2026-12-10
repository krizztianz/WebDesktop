import { createJsonStorage, type StorageAdapter } from '@webdesk/kernel'

export function createBrowserStorage(
  resolveStorage = () => typeof window === 'undefined' ? undefined : window.localStorage,
): StorageAdapter {
  return {
    getItem: (key) => resolveStorage()?.getItem(key) ?? null,
    setItem(key, value) { resolveStorage()?.setItem(key, value) },
    removeItem(key) { resolveStorage()?.removeItem(key) },
  }
}

export const desktopStorage = createJsonStorage(createBrowserStorage())
