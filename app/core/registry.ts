import type { AsyncComponentLoader } from 'vue'
import { computed, defineAsyncComponent, shallowRef } from 'vue'
import type { DesktopAppDefinition } from './types'

/**
 * Application registry
 * --------------------
 * Built-in apps are discovered from `app/desktop/apps/<id>/app.ts` at build
 * time. New apps can also be registered at runtime through `registerApp()`.
 * The registry is deliberately framework-independent: it knows about app
 * metadata and lazy components, nothing about windows or Pinia.
 */

const discovered = import.meta.glob<{ default: DesktopAppDefinition }>(
  '../desktop/apps/*/app.ts',
  { eager: true },
)

const definitions = new Map<string, DesktopAppDefinition>()
const appList = shallowRef<DesktopAppDefinition[]>([])

function normalize(definition: DesktopAppDefinition): DesktopAppDefinition {
  const component =
    typeof definition.component === 'function'
      ? defineAsyncComponent(definition.component as AsyncComponentLoader)
      : definition.component

  return {
    ...definition,
    component,
    category: definition.category ?? 'utilities',
    showOnDesktop: definition.showOnDesktop ?? false,
    showInLauncher: definition.showInLauncher ?? true,
    singleton: definition.singleton ?? false,
    order: definition.order ?? 1000,
    resizable: definition.resizable ?? true,
    closable: definition.closable ?? true,
    minimizable: definition.minimizable ?? true,
    maximizable: definition.maximizable ?? true,
  }
}

function sortApps(apps: DesktopAppDefinition[]): DesktopAppDefinition[] {
  return [...apps].sort(
    (a, b) =>
      (a.order ?? 1000) - (b.order ?? 1000) || a.name.localeCompare(b.name),
  )
}

export function registerApp(
  definition: DesktopAppDefinition,
  options: { override?: boolean } = {},
): DesktopAppDefinition {
  if (definitions.has(definition.id) && !options.override) {
    throw new Error(
      `[webdesk] An application with id "${definition.id}" is already registered.`,
    )
  }

  const normalized = normalize(definition)
  definitions.set(definition.id, normalized)
  appList.value = sortApps([...definitions.values()])
  return normalized
}

export function getApp(id: string): DesktopAppDefinition | undefined {
  return definitions.get(id)
}

export function hasApp(id: string): boolean {
  return definitions.has(id)
}

/**
 * Reactive facade around the registry. `apps` is safe to use in templates and
 * computed properties; registration (including runtime registration) updates
 * every launcher immediately.
 */
export function useAppRegistry() {
  const apps = computed(() => appList.value)

  return {
    apps,
    getApp,
    hasApp,
    registerApp,
  }
}

/* -------------------------------------------------------------------------- */
/*  Bootstrap                                                                  */
/* -------------------------------------------------------------------------- */

for (const [path, module] of Object.entries(discovered)) {
  if (!module.default) {
    console.warn(`[webdesk] ${path} does not export a default app definition.`)
    continue
  }

  registerApp(module.default, { override: true })
}
