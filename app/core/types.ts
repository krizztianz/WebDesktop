import type { Component, ComputedRef } from 'vue'
import type { DesktopAppIcon, ThemeMode, WindowApplication } from '@webdesk/kernel'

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
/*  Applications                                                               */
/* -------------------------------------------------------------------------- */

export type AppCategory =
  | 'system'
  | 'productivity'
  | 'utilities'
  | 'media'
  | 'development'

/**
 * Loader type used by lazy applications. The registry wraps loaders in
 * `defineAsyncComponent`, so an app is only downloaded when it is opened.
 */
export type DesktopAppComponent =
  | Component
  | (() => Promise<Component | { default: Component }>)

export interface DesktopAppDefinition extends WindowApplication {
  description?: string
  icon: DesktopAppIcon

  /** SFC component, or a loader such as `() => import('./MyApp.vue')`. */
  component: DesktopAppComponent
  /** Functions default to lazy loaders. Use `eager` for Vue functional components. */
  componentMode?: 'eager' | 'lazy'

  /** Show a shortcut on the desktop surface. */
  showOnDesktop?: boolean
  /** Hide the app from the start menu / command palette. */
  showInLauncher?: boolean

  category?: AppCategory
  keywords?: string[]

  /** Lower numbers appear first in launchers and on the desktop. */
  order?: number

  version?: string
  author?: string
}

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

/**
 * The API exposed to an application instance. It is provided by the window
 * frame and is always scoped to the window that hosts the app.
 */
export interface DesktopWindowContext {
  id: string
  appId: string
  title: ComputedRef<string>
  props: ComputedRef<Record<string, unknown>>
  setTitle(title: string): void
  setProps(patch: Record<string, unknown>): void
  close(): void
  focus(): void
  minimize(): void
  toggleMaximize(): void
}
