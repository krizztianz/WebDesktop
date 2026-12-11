import type { Component } from 'vue'
import type { DesktopAppIcon, DesktopCommand, WindowApplication } from '@webdesk/kernel'

export const SDK_API_VERSION = 1
export const APP_PERMISSIONS = ['clipboard:read', 'clipboard:write'] as const
export type AppPermission = typeof APP_PERMISSIONS[number]
export type AppCategory = 'system' | 'productivity' | 'utilities' | 'media' | 'development'
export type DesktopAppComponent = Component | (() => Promise<Component | { default: Component }>)

export interface DesktopAppDefinition extends WindowApplication {
  sdkVersion?: typeof SDK_API_VERSION
  description?: string
  icon: DesktopAppIcon
  component: DesktopAppComponent
  /** Legacy functions are inferred as loaders; specify eager for a functional component. */
  componentMode?: 'eager' | 'lazy'
  showOnDesktop?: boolean
  showInLauncher?: boolean
  category?: AppCategory
  keywords?: string[]
  version?: string
  author?: string
  permissions?: readonly AppPermission[]
}

export type AppReference<Props extends Record<string, unknown>> = {
  readonly id: string
  parseProps: (props: Readonly<Record<string, unknown>>) => Props | null
}

export interface DesktopPluginDefinition {
  id: string
  sdkVersion: typeof SDK_API_VERSION
  apps?: readonly DesktopAppDefinition[]
  commands?: readonly DesktopCommand[]
}
