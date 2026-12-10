import { computed, defineAsyncComponent, shallowReactive } from 'vue'
import { defineDesktopApp, isRenderableComponent } from './define'
import type { DesktopAppDefinition } from './types'

/**
 * Application registry
 * --------------------
 * Built-in apps are discovered from `app/desktop/apps/<id>/app.ts` at build
 * time. New apps can also be registered at runtime through `registerApp()`.
 * The registry adapts Vue components and does not depend on windows or Pinia.
 */

const discovered = import.meta.glob<{ default: DesktopAppDefinition }>(
  '../desktop/apps/*/app.ts',
  { eager: true },
)

const definitions = shallowReactive(new Map<string, DesktopAppDefinition>())
const apps = computed(() =>
  [...definitions.values()].sort(
    (a, b) =>
      (a.order ?? 1000) - (b.order ?? 1000) || a.name.localeCompare(b.name),
  ),
)

function normalize(definition: DesktopAppDefinition): DesktopAppDefinition {
  const { component, componentMode } = definition
  const isLazy = typeof component === 'function' && componentMode !== 'eager'

  return {
    ...definition,
    component: isLazy
      ? defineAsyncComponent(async () => {
          // Legacy function definitions are loaders unless marked eager.
          const load = component as () => Promise<unknown>
          const result = await load()
          const resolved = result && typeof result === 'object' && 'default' in result
            ? result.default
            : result
          if (!isRenderableComponent(resolved)) {
            throw new Error(`[webdesk] Invalid lazy component for "${definition.id}".`)
          }
          return resolved
        })
      : component,
    componentMode: 'eager',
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

export function registerApp(
  definition: DesktopAppDefinition,
  options: { override?: boolean } = {},
): DesktopAppDefinition {
  defineDesktopApp(definition)
  if (definitions.has(definition.id) && !options.override) {
    throw new Error(
      `[webdesk] An application with id "${definition.id}" is already registered.`,
    )
  }

  const normalized = normalize(definition)
  definitions.set(definition.id, normalized)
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

  try {
    registerApp(module.default)
  } catch (error) {
    console.warn(`[webdesk] Skipping application manifest ${path}.`, error)
  }
}
