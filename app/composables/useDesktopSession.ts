import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { STORAGE_KEYS } from '~/core/constants'
import { readStorage, removeStorage, writeStorage } from '~/core/storage'
import type { PersistedSession } from '~/core/types'
import { useSettingsStore } from '~/stores/settings'
import { useWindowsStore } from '~/stores/windows'

/**
 * Boots the window session and persists layout changes with a short debounce.
 * Keeping this in a composable means a host (or future test harness) can opt
 * out of persistence entirely.
 */
export function useDesktopSession() {
  const windows = useWindowsStore()
  const settings = useSettingsStore()

  const booted = ref(false)
  let saveTimer: ReturnType<typeof setTimeout> | null = null

  function persistNow(): void {
    if (!settings.restoreSession) return
    writeStorage(STORAGE_KEYS.session, windows.serialize())
  }

  function schedulePersist(): void {
    if (!booted.value) return
    if (saveTimer) clearTimeout(saveTimer)
    saveTimer = setTimeout(persistNow, 250)
  }

  onMounted(() => {
    if (settings.restoreSession) {
      const saved = readStorage<PersistedSession | null>(
        STORAGE_KEYS.session,
        null,
      )

      if (saved) {
        const restored = windows.hydrate(saved)
        // A session that existed but lost all of its apps should not leave the
        // user staring at an empty desktop without guidance.
        if (restored === 0 && saved.windows.length > 0) {
          windows.open('welcome', {}, { singleton: true })
        }
      } else {
        windows.open('welcome', {}, { singleton: true })
      }
    } else {
      windows.open('welcome', {}, { singleton: true })
    }

    booted.value = true
    watch(
      [() => windows.windows, () => windows.activeId],
      schedulePersist,
      { deep: true },
    )
  })

  watch(
    () => settings.restoreSession,
    (enabled) => {
      if (!booted.value) return

      if (enabled) {
        persistNow()
      } else {
        removeStorage(STORAGE_KEYS.session)
      }
    },
  )

  onBeforeUnmount(() => {
    if (saveTimer) clearTimeout(saveTimer)
  })

  return { booted }
}
