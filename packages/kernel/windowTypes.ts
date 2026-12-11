import type { ApplicationIdentity } from './applications.ts'

export interface Size {
  width: number
  height: number
}

export interface Rect extends Size {
  x: number
  y: number
}

export interface WindowApplication extends ApplicationIdentity {
  defaultSize?: Size
  minSize?: Size
  defaultProps?: Record<string, unknown>
  parseProps?: (props: Readonly<Record<string, unknown>>) => Record<string, unknown> | null
  singleton?: boolean
  resizable?: boolean
  /** Controls shell UI; programmatic close is still available. */
  closable?: boolean
  minimizable?: boolean
  maximizable?: boolean
}

export type WindowLayout = 'floating' | 'maximized' | 'snapped-left' | 'snapped-right'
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
  /** Geometry used when returning to floating layout. */
  restoreRect: Rect | null
  state: WindowState
  /** Layout restored when activating a minimized window. */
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

export interface WindowManagerState {
  windows: DesktopWindow[]
  activeId: string | null
}

export interface WindowManagerView {
  readonly windows: readonly Readonly<DesktopWindow>[]
  readonly activeId: string | null
}

export interface WindowIdentity {
  readonly id: string
  readonly appId: string
}

export interface WindowManagerPorts {
  getApp(id: string): WindowApplication | undefined
  getWorkspace(): Size
  now?: () => number
  createWindowId?: () => string
  onUnknownApplication?: (id: string) => void
  onOpen?: (window: WindowIdentity) => void
  onClose?: (window: WindowIdentity) => void
}
