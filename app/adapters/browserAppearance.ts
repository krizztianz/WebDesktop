import type { AppearanceAdapter, ColorScheme } from '@webdesk/kernel'

export function createBrowserAppearance(
  getRoot = () => typeof document === 'undefined' ? undefined : document.documentElement,
): AppearanceAdapter {
  return {
    apply({ theme, wallpaper, animations, accent }) {
      const root = getRoot()
      if (!root) return
      root.dataset.theme = theme
      root.dataset.wallpaper = wallpaper
      root.dataset.motion = animations ? 'on' : 'off'
      root.style.colorScheme = theme
      root.style.setProperty('--accent', accent.color)
      root.style.setProperty('--on-accent', accent.ink)
    },
    subscribeSystemTheme(listener) {
      const media = typeof window === 'undefined'
        ? undefined
        : window.matchMedia?.('(prefers-color-scheme: dark)')
      const currentScheme = (): ColorScheme => media?.matches === false ? 'light' : 'dark'
      listener(currentScheme())
      const onChange = () => listener(currentScheme())
      media?.addEventListener('change', onChange)
      return () => media?.removeEventListener('change', onChange)
    },
  }
}
