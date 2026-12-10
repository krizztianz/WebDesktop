import type { DesktopAppDefinition } from './types'

/**
 * Identity helper for application manifests.
 *
 * Keeping this in its own module (instead of importing from the registry)
 * avoids a circular import between the registry and each app manifest.
 */
export function defineDesktopApp(
  definition: DesktopAppDefinition,
): DesktopAppDefinition {
  if (!definition.id || !definition.name) {
    throw new Error(
      '[webdesk] An application definition needs at least an `id` and a `name`.',
    )
  }

  if (!/^[a-z0-9][a-z0-9-]*$/.test(definition.id)) {
    throw new Error(
      `[webdesk] Invalid app id "${definition.id}". Use lowercase letters, numbers and dashes.`,
    )
  }

  return definition
}
