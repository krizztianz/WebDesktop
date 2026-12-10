export type ColorScheme = 'dark' | 'light'
export type ThemeMode = ColorScheme | 'system'

export interface DesktopAppearance {
  theme: ColorScheme
  wallpaper: string
  animations: boolean
  accent: { color: string; ink: string }
}

export interface AppearanceAdapter {
  apply(appearance: DesktopAppearance): void
  /** Reports the current scheme on subscription, then publishes changes. */
  subscribeSystemTheme(listener: (scheme: ColorScheme) => void): () => void
}

export function resolveTheme(mode: ThemeMode, system: ColorScheme): ColorScheme {
  return mode === 'system' ? system : mode
}
