import { computed, onBeforeUnmount, onMounted, ref, watchEffect } from 'vue'
import { useSettingsStore } from '~/stores/settings'

/**
 * Resolves the effective colour scheme and mirrors appearance settings onto
 * the document root. CSS owns all theming; this composable only writes data
 * attributes and the accent custom properties.
 */
export function useDesktopAppearance() {
  const settings = useSettingsStore()
  const systemPrefersDark = ref(true)

  let media: MediaQueryList | null = null
  const onMediaChange = (event: MediaQueryListEvent) => {
    systemPrefersDark.value = event.matches
  }

  onMounted(() => {
    media = window.matchMedia('(prefers-color-scheme: dark)')
    systemPrefersDark.value = media.matches
    media.addEventListener('change', onMediaChange)
  })

  onBeforeUnmount(() => {
    media?.removeEventListener('change', onMediaChange)
  })

  const resolvedTheme = computed<'dark' | 'light'>(() => {
    if (settings.theme === 'system') {
      return systemPrefersDark.value ? 'dark' : 'light'
    }
    return settings.theme
  })

  watchEffect(() => {
    if (typeof document === 'undefined') return

    const root = document.documentElement
    const accent = settings.accentPreset

    root.dataset.theme = resolvedTheme.value
    root.dataset.wallpaper = settings.wallpaper
    root.dataset.motion = settings.animations ? 'on' : 'off'
    root.style.colorScheme = resolvedTheme.value
    root.style.setProperty('--accent', accent.color)
    root.style.setProperty('--on-accent', accent.ink)
  })

  return {
    resolvedTheme,
    systemPrefersDark,
  }
}
