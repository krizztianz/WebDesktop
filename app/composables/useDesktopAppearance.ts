import type { AppearanceAdapter } from '@webdesk/kernel'
import { storeToRefs } from 'pinia'
import { onBeforeUnmount, onMounted, watchEffect } from 'vue'
import { createBrowserAppearance } from '~/adapters/browserAppearance'
import { useSettingsStore } from '~/stores/settings'

/**
 * Connects one shell's appearance settings to its renderer.
 */
export function useDesktopAppearance(adapter: AppearanceAdapter = createBrowserAppearance()) {
  const settings = useSettingsStore()
  const { resolvedTheme, systemPrefersDark } = storeToRefs(settings)
  let unsubscribe: (() => void) | undefined

  onMounted(() => {
    unsubscribe = adapter.subscribeSystemTheme((scheme) => {
      systemPrefersDark.value = scheme === 'dark'
    })
  })
  onBeforeUnmount(() => {
    unsubscribe?.()
  })
  watchEffect(() => {
    adapter.apply({
      theme: resolvedTheme.value,
      wallpaper: settings.wallpaper,
      animations: settings.animations,
      accent: settings.accentPreset,
    })
  })

  return {
    resolvedTheme,
    systemPrefersDark,
  }
}
