import { createCommandRegistry } from './commands.ts'
import { createEventDispatcher } from './events.ts'
import { createWindowManager } from './windowManager.ts'
import type { WindowIdentity, WindowManagerPorts, WindowManagerState } from './windowTypes.ts'

export interface DesktopRuntimeEvents {
  'window:open': WindowIdentity
  'window:close': WindowIdentity
}

export interface DesktopRuntimePorts extends Omit<WindowManagerPorts, 'onOpen' | 'onClose'> {
  onListenerError?: (error: unknown) => void
}

export function createDesktopRuntime(ports: DesktopRuntimePorts, state?: WindowManagerState) {
  const events = createEventDispatcher<DesktopRuntimeEvents>(ports.onListenerError)
  const commands = createCommandRegistry(ports.onListenerError)
  const windows = createWindowManager({
    ...ports,
    onOpen: (window) => events.emit('window:open', window),
    onClose: (window) => events.emit('window:close', window),
  }, state)

  return {
    windows,
    commands,
    on: events.on,
    dispose() {
      commands.dispose()
      events.clear()
    },
  }
}
