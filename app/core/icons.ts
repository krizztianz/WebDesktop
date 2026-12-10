import type { Component } from 'vue'
import { shallowReactive } from 'vue'
import {
  AppWindow,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Calculator,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Command,
  Copy,
  CornerDownLeft,
  Cpu,
  ExternalLink,
  FileCode2,
  FileImage,
  FileText,
  Folder,
  FolderOpen,
  Gauge,
  HardDrive,
  History,
  Home,
  Info,
  LayoutGrid,
  ListFilter,
  Minus,
  Monitor,
  Moon,
  NotebookPen,
  Palette,
  PanelTop,
  Plus,
  Power,
  RotateCcw,
  Search,
  Settings,
  Sparkles,
  Square,
  SquareTerminal,
  StickyNote,
  Sun,
  Trash2,
  Volume2,
  Wifi,
  X,
} from '@lucide/vue'

/**
 * A deliberately small, curated icon registry.
 *
 * Importing every Lucide icon would add hundreds of kilobytes to the bundle.
 * Applications pick a key from this registry, or register their own icon:
 *
 * ```ts
 * registerAppIcon('my-icon', MyIcon)
 * ```
 */
const icons = shallowReactive<Record<string, Component>>({
  sparkles: Sparkles,
  folder: Folder,
  'folder-open': FolderOpen,
  'sticky-note': StickyNote,
  'notebook-pen': NotebookPen,
  'square-terminal': SquareTerminal,
  settings: Settings,
  calculator: Calculator,
  search: Search,
  command: Command,
  palette: Palette,
  info: Info,
  plus: Plus,
  'layout-grid': LayoutGrid,
  x: X,
  monitor: Monitor,
  power: Power,
  check: Check,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  'chevron-down': ChevronDown,
  'chevron-up': ChevronUp,
  'arrow-right': ArrowRight,
  'arrow-up': ArrowUp,
  'arrow-down': ArrowDown,
  'external-link': ExternalLink,
  'file-text': FileText,
  'file-code': FileCode2,
  'file-image': FileImage,
  home: Home,
  'hard-drive': HardDrive,
  trash: Trash2,
  'list-filter': ListFilter,
  history: History,
  cpu: Cpu,
  gauge: Gauge,
  'rotate-ccw': RotateCcw,
  'panel-top': PanelTop,
  'app-window': AppWindow,
  minus: Minus,
  square: Square,
  copy: Copy,
  wifi: Wifi,
  volume: Volume2,
  moon: Moon,
  sun: Sun,
  'corner-down-left': CornerDownLeft,
})

const fallbackIcon = Sparkles

export function registerAppIcon(name: string, icon: Component): void {
  icons[name] = icon
}

export function resolveAppIcon(name?: string): Component {
  return (name && icons[name]) || fallbackIcon
}

export function getAppIconNames(): string[] {
  return Object.keys(icons).sort()
}
