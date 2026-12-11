import type { RegisterOptions } from './commands.ts'
import { isPlainRecord } from './validation.ts'

export interface ApplicationIdentity {
  id: string
  name: string
  order?: number
}

export function assertApplicationIdentity(value: unknown): asserts value is ApplicationIdentity {
  if (!isPlainRecord(value) || typeof value.id !== 'string' || !value.id
    || typeof value.name !== 'string' || !value.name.trim()) {
    throw new Error('[webdesk] An application definition needs a non-empty `id` and `name`.')
  }
  if (!/^[a-z0-9][a-z0-9-]*$/.test(value.id)) {
    throw new Error(`[webdesk] Invalid app id "${value.id}". Use lowercase letters, numbers and dashes.`)
  }
  if (value.order !== undefined && !Number.isFinite(value.order)) {
    throw new Error(`[webdesk] Invalid "order" in application "${value.id}".`)
  }
}

export function createApplicationRegistry<App extends ApplicationIdentity>(
  definitions = new Map<string, App>(),
) {
  return {
    register(app: App, { override = false }: RegisterOptions = {}): App {
      assertApplicationIdentity(app)
      if (definitions.has(app.id) && !override) {
        throw new Error(`[webdesk] An application with id "${app.id}" is already registered.`)
      }
      definitions.set(app.id, app)
      return app
    },
    get: (id: string) => definitions.get(id),
    has: (id: string) => definitions.has(id),
    unregister(app: App) {
      if (definitions.get(app.id) !== app) return false
      return definitions.delete(app.id)
    },
    list: () => [...definitions.values()].sort(
      (a, b) => (a.order ?? 1000) - (b.order ?? 1000) || a.name.localeCompare(b.name),
    ),
  }
}
