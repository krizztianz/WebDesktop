import { createEventDispatcher } from './events.ts'
import { isPlainRecord } from './validation.ts'

export interface DesktopAppIcon {
  /** Icon registry key interpreted by the renderer. */
  name: string
  accent?: string
}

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

export interface RegisterOptions {
  override?: boolean
}

export function createCommandRegistry(onListenerError?: (error: unknown) => void) {
  const entries = new Map<string, Readonly<DesktopCommand>>()
  const changes = createEventDispatcher<{ change: undefined }>(onListenerError)

  function register(command: DesktopCommand, { override = false }: RegisterOptions = {}) {
    if (!isPlainRecord(command)) {
      throw new Error('[webdesk] A command must be a plain object.')
    }
    const { id, label, group, run } = command
    if (typeof id !== 'string' || !id.trim() || typeof label !== 'string' || !label.trim()
      || typeof group !== 'string' || !group.trim() || typeof run !== 'function') {
      throw new Error('[webdesk] A command requires a non-empty id, label and group, and a run function.')
    }
    if (entries.has(id) && !override) {
      throw new Error(`[webdesk] A command with id "${id}" is already registered.`)
    }
    const entry = Object.freeze({ ...command })
    entries.set(id, entry)
    changes.emit('change', undefined)

    return () => {
      if (entries.get(id) !== entry) return
      entries.delete(id)
      changes.emit('change', undefined)
    }
  }

  return {
    register,
    list: () => [...entries.values()],
    run(id: string): boolean {
      const command = entries.get(id)
      if (!command) return false
      command.run()
      return true
    },
    subscribe: (listener: () => void) => changes.on('change', listener),
    dispose() {
      entries.clear()
      changes.clear()
    },
  }
}
