import {
  createDesktopRuntime,
  type DesktopCommand,
  type RegisterOptions,
  type WindowManagerState,
} from '@webdesk/kernel'
import { defineStore } from 'pinia'
import { computed, onScopeDispose, reactive, shallowRef, toRefs } from 'vue'
import { readWorkspace } from '~/adapters/browserViewport'
import { getApp } from '~/core/registry'

export { isV1Session } from '@webdesk/kernel'

export const useWindowsStore = defineStore('windows', () => {
  const state = reactive<WindowManagerState>({ windows: [], activeId: null })
  const runtime = createDesktopRuntime({
    getApp,
    getWorkspace: readWorkspace,
    onUnknownApplication: (id) => console.warn(`[webdesk] Cannot open unknown app "${id}".`),
    onListenerError: () => console.warn('[webdesk] A desktop listener failed.'),
  }, state)
  const { state: _state, ...windowActions } = runtime.windows

  const activeWindow = computed(() => windowActions.findWindow(state.activeId ?? '') ?? null)
  const visibleWindows = computed(() => state.windows.filter((win) => win.state !== 'minimized'))
  const taskbarWindows = computed(() => [...state.windows].sort((a, b) => a.createdAt - b.createdAt))
  const hasVisibleWindows = computed(() => visibleWindows.value.length > 0)

  const contributions = shallowRef(runtime.commands.list())
  const unsubscribe = runtime.commands.subscribe(() => {
    contributions.value = runtime.commands.list()
  })

  function registerCommand(command: DesktopCommand, options?: RegisterOptions) {
    if (typeof command?.id === 'string'
      && (command.id.startsWith('app:') || command.id.startsWith('action:'))) {
      throw new Error('[webdesk] Command namespaces "app:" and "action:" are reserved by the shell.')
    }
    return runtime.commands.register(command, options)
  }

  onScopeDispose(() => {
    unsubscribe()
    runtime.dispose()
  })

  return {
    ...toRefs(state),
    ...windowActions,
    activeWindow,
    visibleWindows,
    taskbarWindows,
    hasVisibleWindows,
    commandContributions: computed(() => contributions.value),
    registerCommand,
    onDesktopEvent: runtime.on,
  }
})
