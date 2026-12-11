import type { ThemeMode } from '@webdesk/kernel'

export type { AppCategory, DesktopAppComponent, DesktopAppDefinition, DesktopWindowContext } from '@webdesk/sdk'

export type {
  DesktopAppIcon,
  DesktopCommand,
  DesktopWindow,
  PersistedSession,
  Rect,
  Size,
  ThemeMode,
  WindowCapabilities,
  WindowLayout,
  WindowState,
} from '@webdesk/kernel'

/* -------------------------------------------------------------------------- */
/*  Settings                                                                   */
/* -------------------------------------------------------------------------- */

export type AccentId = 'violet' | 'blue' | 'teal' | 'amber' | 'rose'
export type WallpaperId = 'aurora' | 'sunset' | 'tide' | 'graphite'

export interface DesktopSettings {
  theme: ThemeMode
  accent: AccentId
  wallpaper: WallpaperId
  animations: boolean
  restoreSession: boolean
  clock24h: boolean
}

export interface AccentPreset {
  id: AccentId
  label: string
  color: string
  /** Text colour placed on top of the accent colour. */
  ink: string
}

export interface WallpaperPreset {
  id: WallpaperId
  label: string
  description: string
}

/* -------------------------------------------------------------------------- */
/*  Shell / UI contracts                                                       */
/* -------------------------------------------------------------------------- */

export interface DesktopMenuItem {
  id: string
  label: string
  icon?: string
  shortcut?: string
  danger?: boolean
  disabled?: boolean
  /** Render a separator above this item. */
  separatorBefore?: boolean
}
