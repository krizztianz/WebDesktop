import { resolveTheme } from '@webdesk/kernel'
import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { ACCENTS, STORAGE_KEYS, WALLPAPERS } from '~/core/constants'
import { isPlainRecord, readStorage, writeStorage } from '~/core/storage'
import type {
  AccentId,
  DesktopSettings,
  ThemeMode,
  WallpaperId,
} from '~/core/types'

const DEFAULTS: DesktopSettings = {
  theme: 'dark',
  accent: 'violet',
  wallpaper: 'aurora',
  animations: true,
  restoreSession: true,
  clock24h: true,
}

const THEMES: ThemeMode[] = ['dark', 'light', 'system']

function isTheme(value: unknown): value is ThemeMode {
  return THEMES.some((theme) => theme === value)
}

function isAccent(value: unknown): value is AccentId {
  return ACCENTS.some((accent) => accent.id === value)
}

function isWallpaper(value: unknown): value is WallpaperId {
  return WALLPAPERS.some((wallpaper) => wallpaper.id === value)
}

export const useSettingsStore = defineStore('settings', () => {
  const stored = readStorage<unknown>(STORAGE_KEYS.settings, null)
  const saved = isPlainRecord(stored) ? stored : {}

  const theme = ref<ThemeMode>(isTheme(saved.theme) ? saved.theme : DEFAULTS.theme)
  const accent = ref<AccentId>(
    isAccent(saved.accent) ? saved.accent : DEFAULTS.accent,
  )
  const wallpaper = ref<WallpaperId>(
    isWallpaper(saved.wallpaper) ? saved.wallpaper : DEFAULTS.wallpaper,
  )
  const animations = ref<boolean>(
    typeof saved.animations === 'boolean'
      ? saved.animations
      : DEFAULTS.animations,
  )
  const restoreSession = ref<boolean>(
    typeof saved.restoreSession === 'boolean'
      ? saved.restoreSession
      : DEFAULTS.restoreSession,
  )
  const clock24h = ref<boolean>(
    typeof saved.clock24h === 'boolean' ? saved.clock24h : DEFAULTS.clock24h,
  )
  const systemPrefersDark = ref(true)
  const resolvedTheme = computed(() =>
    resolveTheme(theme.value, systemPrefersDark.value ? 'dark' : 'light'),
  )

  function toggleTheme(): void {
    theme.value = resolvedTheme.value === 'light' ? 'dark' : 'light'
  }

  const accentPreset = computed(
    () => ACCENTS.find((item) => item.id === accent.value) ?? ACCENTS[0]!,
  )
  const wallpaperPreset = computed(
    () =>
      WALLPAPERS.find((item) => item.id === wallpaper.value) ?? WALLPAPERS[0]!,
  )

  watch(
    [theme, accent, wallpaper, animations, restoreSession, clock24h],
    () => {
      writeStorage(STORAGE_KEYS.settings, {
        theme: theme.value,
        accent: accent.value,
        wallpaper: wallpaper.value,
        animations: animations.value,
        restoreSession: restoreSession.value,
        clock24h: clock24h.value,
      } satisfies DesktopSettings)
    },
  )

  function reset(): void {
    theme.value = DEFAULTS.theme
    accent.value = DEFAULTS.accent
    wallpaper.value = DEFAULTS.wallpaper
    animations.value = DEFAULTS.animations
    restoreSession.value = DEFAULTS.restoreSession
    clock24h.value = DEFAULTS.clock24h
  }

  return {
    theme,
    accent,
    wallpaper,
    animations,
    restoreSession,
    clock24h,
    systemPrefersDark,
    resolvedTheme,
    accentPreset,
    wallpaperPreset,
    reset,
    toggleTheme,
  }
})
