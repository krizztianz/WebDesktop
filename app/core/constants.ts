import type { AccentPreset, WallpaperPreset } from './types'

export const DESK_VERSION = '0.1.0'
export const STORAGE_PREFIX = 'webdesk:v1:'
export const STORAGE_KEYS = {
  settings: `${STORAGE_PREFIX}settings`,
  session: `${STORAGE_PREFIX}session`,
  notes: `${STORAGE_PREFIX}notes`,
} as const

/** Kept in sync with `--taskbar-h` in the stylesheet. */
export const TASKBAR_HEIGHT = 60

export const MIN_WINDOW_WIDTH = 360
export const MIN_WINDOW_HEIGHT = 240
export const WINDOW_MARGIN = 12

export const ACCENTS: readonly AccentPreset[] = [
  { id: 'violet', label: 'Violet', color: '#8b7bff', ink: '#ffffff' },
  { id: 'blue', label: 'Ocean', color: '#4d9dff', ink: '#ffffff' },
  { id: 'teal', label: 'Mint', color: '#2dd4bf', ink: '#05201c' },
  { id: 'amber', label: 'Amber', color: '#f5b544', ink: '#231602' },
  { id: 'rose', label: 'Rose', color: '#fb7185', ink: '#ffffff' },
] as const

export const WALLPAPERS: readonly WallpaperPreset[] = [
  {
    id: 'aurora',
    label: 'Aurora',
    description: 'Violet light over a deep horizon',
  },
  {
    id: 'sunset',
    label: 'Ember',
    description: 'Warm dusk gradients',
  },
  {
    id: 'tide',
    label: 'Tide',
    description: 'Cool teal currents',
  },
  {
    id: 'graphite',
    label: 'Graphite',
    description: 'Quiet monochrome focus',
  },
] as const
