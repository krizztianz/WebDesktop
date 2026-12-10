import { isPlainRecord, isV1Session } from '@webdesk/kernel'
import { onBeforeUnmount, onMounted, provide, ref, watch, type InjectionKey } from 'vue'
import { desktopStorage } from '~/adapters/browserStorage'
import { STORAGE_KEYS } from '~/core/constants'
import { hasApp } from '~/core/registry'
import { useSettingsStore } from '~/stores/settings'
import { useWindowsStore } from '~/stores/windows'

export const DESKTOP_SESSION_RESET: InjectionKey<() => void> = Symbol('webdesk:session-reset')

/**
 * Boots the window session and persists layout changes with a short debounce.
 * Keeping this in a composable means a host (or future test harness) can opt
 * out of persistence entirely.
 */
export function useDesktopSession(storage = desktopStorage) {
  const windows = useWindowsStore()
  const settings = useSettingsStore()

  const booted = ref(false)
  let saveTimer: ReturnType<typeof setTimeout> | null = null
  let unsupportedSession = false
  let resetting = false
  let unavailableWindows: Record<string, unknown>[] = []

  function cancelPendingSave(): void {
    if (saveTimer !== null) clearTimeout(saveTimer)
    saveTimer = null
  }

  function persistNow(): void {
    cancelPendingSave()
    if (!settings.restoreSession || unsupportedSession || resetting) return

    try {
      const session = windows.serialize()
      storage.write(STORAGE_KEYS.session, {
        ...session,
        windows: [...session.windows, ...unavailableWindows],
      })
    } catch {
      // A non-serializable app prop must not replace the last saved session.
    }
  }

  function schedulePersist(): void {
    if (!settings.restoreSession || unsupportedSession || resetting) return
    cancelPendingSave()
    saveTimer = setTimeout(persistNow, 250)
  }

  function flushPendingSave(): void {
    if (saveTimer !== null) persistNow()
  }

  provide(DESKTOP_SESSION_RESET, () => {
    resetting = true
    cancelPendingSave()
    storage.remove(STORAGE_KEYS.session)
  })

  onMounted(() => {
    const saved = storage.read<unknown>(STORAGE_KEYS.session, null)
    unsupportedSession = isPlainRecord(saved) && 'version' in saved && saved.version !== 1
    let showWelcome = true
    if (settings.restoreSession && isV1Session(saved)) {
      unavailableWindows = saved.windows.filter(isPlainRecord).filter(
        (win) => typeof win.appId === 'string' && !hasApp(win.appId),
      )
      showWelcome = windows.hydrate(saved) === 0 && saved.windows.length > 0
    }
    if (showWelcome) windows.open('welcome', {}, { singleton: true })

    booted.value = true
    window.addEventListener('pagehide', flushPendingSave)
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
        cancelPendingSave()
        unsupportedSession = false
        unavailableWindows = []
        storage.remove(STORAGE_KEYS.session)
      }
    },
  )

  onBeforeUnmount(() => {
    window.removeEventListener('pagehide', flushPendingSave)
    flushPendingSave()
  })

  return { booted }
}
