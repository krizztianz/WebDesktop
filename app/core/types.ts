import type { Component, ComputedRef } from 'vue'

/* -------------------------------------------------------------------------- */
/*  Geometry                                                                   */
/* -------------------------------------------------------------------------- */

export interface Size {
  width: number
  height: number
}

export interface Rect extends Size {
  x: number
  y: number
}

/* -------------------------------------------------------------------------- */
/*  Applications                                                               */
/* -------------------------------------------------------------------------- */

export type AppCategory =
  | 'system'
  | 'productivity'
  | 'utilities'
  | 'media'
  | 'development'

export interface DesktopAppIcon {
  /** A key registered in the icon registry (see `core/icons.ts`). */
  name: string
  /** Optional accent colour for the app tile. Falls back to the theme accent. */
  accent?: string
}

/**
 * Loader type used by lazy applications. The registry wraps loaders in
 * `defineAsyncComponent`, so an app is only downloaded when it is opened.
 */
export type DesktopAppComponent =
  | Component
  | (() => Promise<Component | { default: Component }>)

export interface DesktopAppDefinition {
  /** Stable, unique identifier. Used as the persisted key for windows. */
  id: string
  name: string
  description?: string
  icon: DesktopAppIcon

  /** SFC component, or a loader such as `() => import('./MyApp.vue')`. */
  component: DesktopAppComponent
  /** Functions default to lazy loaders. Use `eager` for Vue functional components. */
  componentMode?: 'eager' | 'lazy'

  defaultSize?: Size
  minSize?: Size

  /** Only one window of this app may exist at a time. */
  singleton?: boolean
  /** Show a shortcut on the desktop surface. */
  showOnDesktop?: boolean
  /** Hide the app from the start menu / command palette. */
  showInLauncher?: boolean

  category?: AppCategory
  keywords?: string[]
  defaultProps?: Record<string, unknown>

  /** Window controls. All default to `true`; `closable` only controls shell UI. */
  resizable?: boolean
  closable?: boolean
  minimizable?: boolean
  maximizable?: boolean

  /** Lower numbers appear first in launchers and on the desktop. */
  order?: number

  version?: string
  author?: string
}

/* -------------------------------------------------------------------------- */
/*  Windows                                                                    */
/* -------------------------------------------------------------------------- */

export type WindowLayout =
  | 'floating'
  | 'maximized'
  | 'snapped-left'
  | 'snapped-right'

export type WindowState = WindowLayout | 'minimized'

export interface WindowCapabilities {
  resizable: boolean
  closable: boolean
  minimizable: boolean
  maximizable: boolean
}

export interface DesktopWindow {
  id: string
  appId: string
  title: string
  props: Record<string, unknown>
  rect: Rect
  /** Rect to restore to when leaving a maximized / snapped layout. */
  restoreRect: Rect | null
  state: WindowState
  /** Layout to return to after un-minimizing. */
  preMinimizeState: WindowLayout | null
  zIndex: number
  createdAt: number
  capabilities: WindowCapabilities
}

export interface PersistedSession {
  version: 1
  activeId: string | null
  windows: DesktopWindow[]
}

/* -------------------------------------------------------------------------- */
/*  Settings                                                                   */
/* -------------------------------------------------------------------------- */

export type ThemeMode = 'dark' | 'light' | 'system'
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

export interface DesktopCommand {
  id: string
  label: string
  group: string
  description?: string
  icon?: DesktopAppIcon
  keywords?: string[]
  shortcut?: string
  run: () => void
}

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
