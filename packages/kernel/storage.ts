export interface StorageAdapter {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export function createMemoryStorage(): StorageAdapter {
  const entries = new Map<string, string>()
  return {
    getItem: (key) => entries.get(key) ?? null,
    setItem(key, value) { entries.set(key, value) },
    removeItem(key) { entries.delete(key) },
  }
}

export function createJsonStorage(adapter: StorageAdapter) {
  function read<T>(key: string, fallback: T): T {
    try {
      const raw = adapter.getItem(key)
      return raw === null ? fallback : JSON.parse(raw) as T
    } catch {
      return fallback
    }
  }

  function write<T>(key: string, value: T): void {
    try {
      const raw = JSON.stringify(value)
      if (raw !== undefined) adapter.setItem(key, raw)
    } catch {
      // Storage can be unavailable or full; the host keeps running in memory.
    }
  }

  function remove(key: string): void {
    try {
      adapter.removeItem(key)
    } catch {
      // Removal is best effort when storage is unavailable.
    }
  }

  return { read, write, remove }
}
