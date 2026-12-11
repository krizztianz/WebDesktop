import { WebDeskSdkError } from '@webdesk/sdk'
import { provideWebDeskApp } from '@webdesk/sdk/host'
import type { AppPermission, AppReference, DesktopAppDefinition, JsonValue, OpenOptions, WindowVisibility } from '@webdesk/sdk'
import { computed, onBeforeUnmount } from 'vue'
import { desktopStorage } from '~/adapters/browserStorage'
import { STORAGE_PREFIX } from '~/core/constants'
import { usePlatformStore } from '~/stores/platform'
import { useWindowsStore } from '~/stores/windows'
import { useWindowContext } from './useWindowContext'

export function provideAppSdk(app: DesktopAppDefinition): void {
  const win = useWindowContext()
  const platform = usePlatformStore()
  const windows = useWindowsStore()
  const owner = Symbol(win.id)
  const permissions = new Set(app.permissions)
  const cleanups = new Set<() => void>()
  let closed = false

  function assertOpen(): void {
    if (closed) throw new WebDeskSdkError('closed', 'This app instance has been disposed.')
  }

  function own(cleanup: () => void): () => void {
    assertOpen()
    const dispose = () => {
      if (cleanups.delete(dispose)) cleanup()
    }
    cleanups.add(dispose)
    return dispose
  }

  function dispose(): void {
    if (closed) return
    closed = true
    stopWatchingClose()
    platform.release(owner)
    for (const cleanup of [...cleanups].reverse()) {
      try {
        cleanup()
      } catch {
        console.warn('[webdesk] An app cleanup callback failed.')
      }
    }
  }

  const stopWatchingClose = windows.onDesktopEvent('window:close', ({ id }) => {
    if (id === win.id) dispose()
  })
  onBeforeUnmount(dispose)

  function settingKey(key: string): string {
    assertOpen()
    if (!/^[a-z0-9][a-z0-9.-]{0,79}$/.test(key)) throw new Error('[webdesk] Invalid app setting key.')
    return `${STORAGE_PREFIX}app:${app.id}:${key}`
  }

  async function withClipboard<Result>(permission: AppPermission, run: (clipboard: Clipboard) => Promise<Result>) {
    assertOpen()
    if (!permissions.has(permission)) throw new WebDeskSdkError('permission-denied', `Missing ${permission}.`)
    const clipboard = globalThis.navigator?.clipboard
    if (!clipboard) throw new WebDeskSdkError('unavailable', 'The browser clipboard is unavailable.')
    try {
      return await run(clipboard)
    } catch (error) {
      if (error instanceof DOMException && (error.name === 'NotAllowedError' || error.name === 'SecurityError')) {
        throw new WebDeskSdkError('permission-denied', 'The browser denied clipboard access.')
      }
      throw new WebDeskSdkError('unavailable', 'The browser clipboard operation failed.')
    }
  }

  function openApp(target: string | AppReference<Record<string, unknown>>, props?: Record<string, unknown>, options?: OpenOptions) {
    assertOpen()
    return windows.open(typeof target === 'string' ? target : target.id, props, options)
  }

  provideWebDeskApp({
    window: win,
    visibility: computed<WindowVisibility>(() =>
      windows.findWindow(win.id)?.state === 'minimized' ? 'minimized'
        : windows.activeId === win.id ? 'active' : 'inactive',
    ),
    onDispose: own,
    openApp,
    registerCommand(command) {
      assertOpen()
      if (typeof command?.id !== 'string' || !command.id.trim()) {
        throw new Error('[webdesk] A command requires a non-empty local ID.')
      }
      return own(windows.registerCommand({ ...command, id: `instance:${app.id}:${win.id}:${command.id}` }))
    },
    notify(message) {
      assertOpen()
      return platform.notify(owner, win.title.value, message)
    },
    dialogs: {
      async confirm(message) {
        assertOpen()
        return await platform.request(owner, win.title.value, message, 'confirm') === true
      },
      async prompt(message, initialValue) {
        assertOpen()
        const result = await platform.request(owner, win.title.value, message, 'prompt', initialValue)
        return typeof result === 'string' ? result : null
      },
    },
    settings: {
      read: key => desktopStorage.read<unknown>(settingKey(key), undefined),
      write: (key, value: JsonValue) => desktopStorage.write(settingKey(key), value),
      remove: key => desktopStorage.remove(settingKey(key)),
    },
    permissions: { has: permission => permissions.has(permission) },
    clipboard: {
      readText: () => withClipboard('clipboard:read', clipboard => clipboard.readText()),
      writeText: text => withClipboard('clipboard:write', clipboard => clipboard.writeText(text)),
    },
  })
}
