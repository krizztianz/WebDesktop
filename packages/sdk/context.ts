import { inject, provide, type ComputedRef, type InjectionKey } from 'vue'
import type { DesktopCommand } from '@webdesk/kernel'
import type { AppPermission, AppReference } from './manifests.ts'

export type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue }
export type WindowVisibility = 'active' | 'inactive' | 'minimized'
export interface OpenOptions { title?: string; singleton?: boolean }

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

export class WebDeskSdkError extends Error {
  readonly code: 'permission-denied' | 'unavailable' | 'closed'

  constructor(code: WebDeskSdkError['code'], message: string) {
    super(message)
    this.code = code
    this.name = 'WebDeskSdkError'
  }
}

export interface WebDeskAppContext {
  readonly window: DesktopWindowContext
  readonly visibility: ComputedRef<WindowVisibility>
  onDispose(cleanup: () => void): () => void
  openApp<Props extends Record<string, unknown>>(app: AppReference<Props>, props: NoInfer<Props>, options?: OpenOptions): string | null
  openApp(id: string, props?: Record<string, unknown>, options?: OpenOptions): string | null
  registerCommand(command: DesktopCommand): () => void
  notify(message: string): () => void
  dialogs: {
    confirm(message: string): Promise<boolean>
    prompt(message: string, initialValue?: string): Promise<string | null>
  }
  settings: {
    read(key: string): unknown
    write(key: string, value: JsonValue): void
    remove(key: string): void
  }
  permissions: { has(permission: AppPermission): boolean }
  clipboard: {
    readText(): Promise<string>
    writeText(text: string): Promise<void>
  }
}

const appContextKey: InjectionKey<WebDeskAppContext> = Symbol('webdesk:sdk-v1')

export function provideWebDeskApp(context: WebDeskAppContext): void {
  // Imported by the renderer adapter; applications use the scoped getter below.
  provide(appContextKey, context)
}

export function useWebDesk(): WebDeskAppContext {
  const context = inject(appContextKey)
  if (!context) throw new Error('[webdesk] useWebDesk must be called inside a hosted WebDesk application.')
  return context
}
