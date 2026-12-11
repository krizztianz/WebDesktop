export { defineDesktopApp, defineDesktopPlugin } from './define.ts'
export { SDK_API_VERSION } from './manifests.ts'
export type {
  AppCategory, AppPermission, AppReference, DesktopAppComponent, DesktopAppDefinition, DesktopPluginDefinition,
} from './manifests.ts'
export { WebDeskSdkError, useWebDesk } from './context.ts'
export type { DesktopWindowContext, JsonValue, OpenOptions, WebDeskAppContext, WindowVisibility } from './context.ts'
export { createDragChannel } from './drag.ts'
export type { DragTransfer } from './drag.ts'
export { validateVirtualPath } from './filesystem.ts'
export type { VirtualEntry, VirtualFileErrorCode, VirtualFileSystem } from './filesystem.ts'
