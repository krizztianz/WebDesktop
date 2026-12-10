export { assertApplicationIdentity, createApplicationRegistry } from './applications.ts'
export type { ApplicationIdentity } from './applications.ts'
export { createCommandRegistry } from './commands.ts'
export type { DesktopAppIcon, DesktopCommand, RegisterOptions } from './commands.ts'
export { createEventDispatcher } from './events.ts'
export { createDesktopRuntime } from './runtime.ts'
export type { DesktopRuntimeEvents, DesktopRuntimePorts } from './runtime.ts'
export { createJsonStorage, createMemoryStorage } from './storage.ts'
export type { StorageAdapter } from './storage.ts'
export { isPlainRecord } from './validation.ts'
export { MIN_WINDOW_HEIGHT, MIN_WINDOW_WIDTH, WINDOW_MARGIN } from './windowGeometry.ts'
export { createWindowManager, isV1Session } from './windowManager.ts'
export type {
  DesktopWindow,
  PersistedSession,
  Rect,
  Size,
  WindowApplication,
  WindowCapabilities,
  WindowIdentity,
  WindowLayout,
  WindowManagerPorts,
  WindowManagerState,
  WindowManagerView,
  WindowState,
} from './windowTypes.ts'
export { resolveTheme } from './appearance.ts'
export type { AppearanceAdapter, ColorScheme, DesktopAppearance, ThemeMode } from './appearance.ts'
