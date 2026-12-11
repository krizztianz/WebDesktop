import { assertApplicationIdentity, isPlainRecord } from '@webdesk/kernel'
import type { Component } from 'vue'
import { APP_PERMISSIONS, SDK_API_VERSION } from './manifests.ts'
import type { AppCategory, DesktopAppDefinition, DesktopPluginDefinition } from './manifests.ts'

const CATEGORIES: readonly AppCategory[] = ['system', 'productivity', 'utilities', 'media', 'development']
const FLAGS = ['singleton', 'showOnDesktop', 'showInLauncher', 'resizable', 'closable', 'minimizable', 'maximizable'] as const

export function isRenderableComponent(value: unknown): value is Component {
  if (typeof value === 'function') return true
  return isPlainRecord(value) && (
    typeof value.setup === 'function'
    || typeof value.render === 'function'
    || typeof value.template === 'string'
    || Array.isArray(value.mixins)
    || typeof value.extends === 'function'
    || isPlainRecord(value.extends)
  )
}

function isPositiveSize(value: unknown): boolean {
  return isPlainRecord(value)
    && typeof value.width === 'number' && Number.isFinite(value.width) && value.width >= 1
    && typeof value.height === 'number' && Number.isFinite(value.height) && value.height >= 1
}

/**
 * Identity helper for application manifests.
 *
 * Keeping this in its own module (instead of importing from the registry)
 * avoids a circular import between the registry and each app manifest.
 */
export function defineDesktopApp<Definition extends DesktopAppDefinition>(definition: Definition): Definition {
  assertApplicationIdentity(definition)

  function invalid(field: keyof DesktopAppDefinition): never {
    throw new Error(`[webdesk] Invalid "${field}" in application "${definition.id}".`)
  }

  const { icon, component, componentMode } = definition
  if (!isPlainRecord(icon) || typeof icon.name !== 'string' || !icon.name.trim()
    || (icon.accent !== undefined && typeof icon.accent !== 'string')) invalid('icon')
  if (componentMode !== undefined && componentMode !== 'eager' && componentMode !== 'lazy') {
    invalid('componentMode')
  }
  if (componentMode === 'lazy' ? typeof component !== 'function' : !isRenderableComponent(component)) {
    invalid('component')
  }

  for (const key of ['defaultSize', 'minSize'] as const) {
    if (definition[key] !== undefined && !isPositiveSize(definition[key])) invalid(key)
  }
  for (const key of ['description', 'version', 'author'] as const) {
    if (definition[key] !== undefined && typeof definition[key] !== 'string') invalid(key)
  }
  for (const key of FLAGS) {
    if (definition[key] !== undefined && typeof definition[key] !== 'boolean') invalid(key)
  }
  if (definition.category !== undefined && !CATEGORIES.includes(definition.category)) invalid('category')
  if (definition.keywords !== undefined && (!Array.isArray(definition.keywords)
    || !Array.from(definition.keywords).every((word) => typeof word === 'string'))) invalid('keywords')
  if (definition.defaultProps !== undefined && !isPlainRecord(definition.defaultProps)) invalid('defaultProps')
  if (definition.sdkVersion !== undefined && definition.sdkVersion !== SDK_API_VERSION) invalid('sdkVersion')
  if (definition.parseProps !== undefined && typeof definition.parseProps !== 'function') invalid('parseProps')
  const permissions = definition.permissions
  if (permissions !== undefined && (!Array.isArray(permissions)
    || !Array.from(permissions).every(permission => APP_PERMISSIONS.includes(permission)))) invalid('permissions')

  return definition
}

export function defineDesktopPlugin<Definition extends DesktopPluginDefinition>(plugin: Definition): Definition {
  if (!isPlainRecord(plugin) || typeof plugin.id !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(plugin.id)
    || plugin.sdkVersion !== SDK_API_VERSION
    || (plugin.apps !== undefined && !Array.isArray(plugin.apps))
    || (plugin.commands !== undefined && !Array.isArray(plugin.commands))) {
    throw new Error('[webdesk] Invalid SDK v1 plugin manifest.')
  }
  for (const app of plugin.apps ?? []) defineDesktopApp(app)
  return plugin
}
