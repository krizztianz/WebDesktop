import { defineStore } from 'pinia'
import { computed, onScopeDispose, shallowRef } from 'vue'
import { defineDesktopPlugin, type DesktopAppDefinition, type DesktopPluginDefinition } from '@webdesk/sdk'
import { hasApp, registerApp, unregisterApp } from '~/core/registry'
import { useWindowsStore } from './windows'

interface Notification {
  id: number
  owner: symbol
  title: string
  message: string
}

interface Dialog {
  id: number
  owner: symbol
  title: string
  message: string
  kind: 'confirm' | 'prompt'
  initialValue: string
  resolve(value: string | boolean | null): void
}

function cleanMessage(message: string): string {
  if (typeof message !== 'string' || !message.trim() || message.length > 2000) {
    throw new Error('[webdesk] A message must contain between 1 and 2000 characters.')
  }
  return message.trim()
}

export const usePlatformStore = defineStore('platform', () => {
  const notices = shallowRef<Notification[]>([])
  const dialogs = shallowRef<Dialog[]>([])
  const notifications = computed(() => notices.value)
  const activeDialog = computed(() => dialogs.value[0])
  const plugins = new Map<string, () => void>()
  const windows = useWindowsStore()
  let nextId = 0

  function dismiss(id: number): void {
    notices.value = notices.value.filter(notice => notice.id !== id)
  }

  function notify(owner: symbol, title: string, message: string): () => void {
    const id = ++nextId
    notices.value = [...notices.value, { id, owner, title, message: cleanMessage(message) }].slice(-4)
    return () => dismiss(id)
  }

  function request(
    owner: symbol, title: string, message: string, kind: Dialog['kind'], initialValue = '',
  ): Promise<string | boolean | null> {
    const text = cleanMessage(message)
    return new Promise(resolve => {
      dialogs.value = [...dialogs.value, {
        id: ++nextId, owner, title, message: text, kind, initialValue, resolve,
      }]
    })
  }

  function settle(id: number, accepted: boolean, value = ''): void {
    const active = activeDialog.value
    if (!active || active.id !== id) return
    dialogs.value = dialogs.value.slice(1)
    active.resolve(active.kind === 'confirm' ? accepted : accepted ? value : null)
  }

  function release(owner: symbol): void {
    notices.value = notices.value.filter(notice => notice.owner !== owner)
    const removed = dialogs.value.filter(dialog => dialog.owner === owner)
    dialogs.value = dialogs.value.filter(dialog => dialog.owner !== owner)
    for (const dialog of removed) dialog.resolve(dialog.kind === 'confirm' ? false : null)
  }

  function installPlugin(manifest: DesktopPluginDefinition): () => void {
    const plugin = defineDesktopPlugin(manifest)
    const id = plugin.id
    if (plugins.has(id)) throw new Error(`[webdesk] Plugin "${id}" is already installed.`)
    const ids = new Set<string>()
    for (const app of plugin.apps ?? []) {
      if (ids.has(app.id) || hasApp(app.id)) throw new Error(`[webdesk] Plugin app "${app.id}" is already registered.`)
      ids.add(app.id)
    }
    const commands: (() => void)[] = []
    const apps: DesktopAppDefinition[] = []
    const dispose = () => {
      if (plugins.get(id) !== dispose) return
      for (const remove of commands) remove()
      for (const app of apps) {
        if (!unregisterApp(app)) continue
        for (const win of windows.windows.filter(win => win.appId === app.id)) windows.close(win.id)
      }
      plugins.delete(id)
    }
    plugins.set(id, dispose)
    try {
      for (const command of plugin.commands ?? []) commands.push(windows.registerCommand(command))
      for (const app of plugin.apps ?? []) apps.push(registerApp(app))
    } catch (error) {
      dispose()
      throw error
    }
    return dispose
  }

  onScopeDispose(() => {
    for (const dispose of [...plugins.values()]) dispose()
    for (const owner of new Set(dialogs.value.map(dialog => dialog.owner))) release(owner)
    notices.value = []
  })

  return { notifications, activeDialog, notify, dismiss, request, settle, release, installPlugin }
})
