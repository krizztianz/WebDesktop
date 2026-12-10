import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import {
  TASKBAR_HEIGHT,
  MIN_WINDOW_HEIGHT,
  MIN_WINDOW_WIDTH,
  WINDOW_MARGIN,
} from '~/core/constants'
import { getApp } from '~/core/registry'
import type {
  DesktopAppDefinition,
  DesktopWindow,
  PersistedSession,
  Rect,
  WindowCapabilities,
  WindowLayout,
  WindowState,
} from '~/core/types'

const LAYOUTS: WindowLayout[] = [
  'floating',
  'maximized',
  'snapped-left',
  'snapped-right',
]

let idCounter = 0

function createWindowId(): string {
  idCounter += 1
  return `win-${Date.now().toString(36)}-${idCounter.toString(36)}`
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max))
}

function readWorkspace(): { width: number; height: number } {
  if (typeof window === 'undefined') {
    return { width: 1440, height: 840 }
  }

  return {
    width: window.innerWidth,
    height: Math.max(320, window.innerHeight - TASKBAR_HEIGHT),
  }
}

function cloneWindows(windows: DesktopWindow[]): DesktopWindow[] {
  // Window props are intentionally required to be JSON-serialisable.
  // This also strips Vue proxies before writing to localStorage.
  return JSON.parse(JSON.stringify(windows)) as DesktopWindow[]
}

export const useWindowsStore = defineStore('windows', () => {
  const windows = ref<DesktopWindow[]>([])
  const activeId = ref<string | null>(null)

  let zCounter = 10

  const activeWindow = computed<DesktopWindow | null>(
    () => windows.value.find((win) => win.id === activeId.value) ?? null,
  )

  const visibleWindows = computed(() =>
    windows.value.filter((win) => win.state !== 'minimized'),
  )

  /** Windows in launch order, used by the taskbar. */
  const taskbarWindows = computed(() =>
    [...windows.value].sort((a, b) => a.createdAt - b.createdAt),
  )

  const hasVisibleWindows = computed(() => visibleWindows.value.length > 0)

  function findWindow(id: string): DesktopWindow | undefined {
    return windows.value.find((win) => win.id === id)
  }

  function topVisibleId(excludeId?: string): string | null {
    const candidate = [...windows.value]
      .filter((win) => win.state !== 'minimized' && win.id !== excludeId)
      .sort((a, b) => a.zIndex - b.zIndex)
      .at(-1)

    return candidate?.id ?? null
  }

  function nextZ(): number {
    // Normalise the z-index space before it can collide with shell overlays.
    if (zCounter >= 5000) {
      const ordered = [...windows.value].sort((a, b) => a.zIndex - b.zIndex)
      ordered.forEach((win, index) => {
        win.zIndex = 10 + index
      })
      zCounter = 10 + ordered.length
    }

    zCounter += 1
    return zCounter
  }

  function capabilitiesFor(app: DesktopAppDefinition): WindowCapabilities {
    return {
      resizable: app.resizable ?? true,
      closable: app.closable ?? true,
      minimizable: app.minimizable ?? true,
      maximizable: app.maximizable ?? true,
    }
  }

  function defaultRect(app: DesktopAppDefinition): Rect {
    const workspace = readWorkspace()
    const maxWidth = Math.max(280, workspace.width - WINDOW_MARGIN * 2)
    const maxHeight = Math.max(220, workspace.height - WINDOW_MARGIN * 2)
    const minWidth = Math.min(
      app.minSize?.width ?? MIN_WINDOW_WIDTH,
      maxWidth,
    )
    const minHeight = Math.min(
      app.minSize?.height ?? MIN_WINDOW_HEIGHT,
      maxHeight,
    )

    const width = clamp(app.defaultSize?.width ?? 760, minWidth, maxWidth)
    const height = clamp(app.defaultSize?.height ?? 500, minHeight, maxHeight)

    const cascade = (windows.value.length % 7) * 26
    const x = clamp(
      Math.round((workspace.width - width) / 2) + cascade,
      WINDOW_MARGIN,
      Math.max(WINDOW_MARGIN, workspace.width - width - WINDOW_MARGIN),
    )
    const y = clamp(
      Math.round((workspace.height - height) / 2.3) + cascade,
      WINDOW_MARGIN,
      Math.max(WINDOW_MARGIN, workspace.height - height - WINDOW_MARGIN),
    )

    return { x, y, width, height }
  }

  function fitRect(rect: Rect): Rect {
    const workspace = readWorkspace()
    const maxWidth = Math.max(280, workspace.width - WINDOW_MARGIN * 2)
    const maxHeight = Math.max(220, workspace.height - WINDOW_MARGIN * 2)

    const width = clamp(Number(rect.width) || 760, 240, maxWidth)
    const height = clamp(Number(rect.height) || 500, 160, maxHeight)
    const x = clamp(
      Number(rect.x) || WINDOW_MARGIN,
      WINDOW_MARGIN,
      Math.max(WINDOW_MARGIN, workspace.width - width - WINDOW_MARGIN),
    )
    const y = clamp(
      Number(rect.y) || WINDOW_MARGIN,
      WINDOW_MARGIN,
      Math.max(WINDOW_MARGIN, workspace.height - height - WINDOW_MARGIN),
    )

    return { x, y, width, height }
  }

  function focus(id: string): void {
    const win = findWindow(id)
    if (!win || win.state === 'minimized') return

    win.zIndex = nextZ()
    activeId.value = id
  }

  function activate(id: string): void {
    const win = findWindow(id)
    if (!win) return

    if (win.state === 'minimized') {
      win.state = win.preMinimizeState ?? 'floating'
      win.preMinimizeState = null
    }

    focus(id)
  }

  function open(
    appId: string,
    props: Record<string, unknown> = {},
    options: { title?: string; singleton?: boolean } = {},
  ): string | null {
    const app = getApp(appId)
    if (!app) {
      console.warn(`[webdesk] Cannot open unknown app "${appId}".`)
      return null
    }

    const singleton = options.singleton ?? app.singleton ?? false
    if (singleton) {
      const existing = windows.value.find((win) => win.appId === appId)
      if (existing) {
        // Merge props so singleton apps can be deep-linked into a new view
        // (for example, a file opening a specific note).
        existing.props = { ...existing.props, ...props }
        activate(existing.id)
        return existing.id
      }
    }

    const id = createWindowId()
    const win: DesktopWindow = {
      id,
      appId,
      title: options.title ?? app.name,
      props: { ...app.defaultProps, ...props },
      rect: defaultRect(app),
      restoreRect: null,
      state: 'floating',
      preMinimizeState: null,
      zIndex: nextZ(),
      createdAt: Date.now(),
      capabilities: capabilitiesFor(app),
    }

    windows.value.push(win)
    activeId.value = id
    return id
  }

  function close(id: string): void {
    const index = windows.value.findIndex((win) => win.id === id)
    if (index === -1) return

    const [removed] = windows.value.splice(index, 1)
    if (!removed) return

    if (activeId.value === id) {
      activeId.value = topVisibleId()
    }
  }

  function minimize(id: string): void {
    const win = findWindow(id)
    if (!win || !win.capabilities.minimizable) return
    if (win.state === 'minimized') return

    win.preMinimizeState = win.state
    win.state = 'minimized'

    if (activeId.value === id) {
      activeId.value = topVisibleId()
    }
  }

  function restore(id: string): void {
    const win = findWindow(id)
    if (!win || win.state !== 'minimized') return

    win.state = win.preMinimizeState ?? 'floating'
    win.preMinimizeState = null
    focus(id)
  }

  function toggleMaximize(id: string): void {
    const win = findWindow(id)
    if (!win || !win.capabilities.maximizable) return
    if (win.state === 'minimized') return

    if (win.state === 'maximized') {
      win.state = 'floating'
      if (win.restoreRect) {
        win.rect = fitRect(win.restoreRect)
      }
      win.restoreRect = null
    } else {
      win.restoreRect = { ...win.rect }
      win.state = 'maximized'
    }

    focus(id)
  }

  function snap(id: string, side: 'left' | 'right'): void {
    const win = findWindow(id)
    if (!win || !win.capabilities.maximizable) return
    if (win.state === 'minimized') return

    if (!win.restoreRect) {
      win.restoreRect = { ...win.rect }
    }

    win.state = side === 'left' ? 'snapped-left' : 'snapped-right'
    focus(id)
  }

  /**
   * Pull a maximized or snapped window back into floating mode, positioning
   * it under the pointer. Called when the user starts dragging its title bar.
   */
  function detach(id: string, pointerX: number, pointerY: number): void {
    const win = findWindow(id)
    if (!win || win.state === 'floating' || win.state === 'minimized') return

    const app = getApp(win.appId)
    const fallback = app ? defaultRect(app) : win.rect
    const base = win.restoreRect ?? fallback
    const workspace = readWorkspace()

    const width = Math.min(
      Math.max(base.width, 320),
      Math.max(320, workspace.width - WINDOW_MARGIN * 2),
    )
    const height = Math.min(
      Math.max(base.height, 220),
      Math.max(220, workspace.height - WINDOW_MARGIN * 2),
    )
    const x = clamp(
      Math.round(pointerX - width / 2),
      WINDOW_MARGIN,
      Math.max(WINDOW_MARGIN, workspace.width - width - WINDOW_MARGIN),
    )
    const y = clamp(
      Math.round(pointerY - 22),
      WINDOW_MARGIN,
      Math.max(WINDOW_MARGIN, workspace.height - height - WINDOW_MARGIN),
    )

    win.rect = { x, y, width, height }
    win.state = 'floating'
    win.restoreRect = null
    focus(id)
  }

  function setRect(id: string, rect: Rect): void {
    const win = findWindow(id)
    if (!win) return

    win.rect = {
      x: Math.round(rect.x),
      y: Math.round(rect.y),
      width: Math.max(200, Math.round(rect.width)),
      height: Math.max(120, Math.round(rect.height)),
    }
  }

  function setTitle(id: string, title: string): void {
    const win = findWindow(id)
    if (win) win.title = title
  }

  function setProps(id: string, patch: Record<string, unknown>): void {
    const win = findWindow(id)
    if (win) win.props = { ...win.props, ...patch }
  }

  function minimizeAll(): void {
    for (const win of windows.value) {
      if (win.state === 'minimized') continue
      win.preMinimizeState = win.state
      win.state = 'minimized'
    }
    activeId.value = null
  }

  function closeAll(): void {
    windows.value = []
    activeId.value = null
  }

  /** Cascade visible windows into a tidy stack. */
  function arrangeWindows(): void {
    const visible = windows.value
      .filter((win) => win.state !== 'minimized')
      .sort((a, b) => a.zIndex - b.zIndex)

    if (visible.length === 0) return

    const workspace = readWorkspace()
    const width = Math.min(820, workspace.width - WINDOW_MARGIN * 2)
    const height = Math.min(540, workspace.height - WINDOW_MARGIN * 2)
    const maxOffset = Math.max(0, Math.min(visible.length - 1, 6)) * 30

    zCounter = 10
    visible.forEach((win, index) => {
      const offset = Math.min(index, 6) * 30
      win.state = 'floating'
      win.restoreRect = null
      win.rect = {
        x: Math.max(
          WINDOW_MARGIN,
          Math.round(
            (workspace.width - width) / 2 - maxOffset / 2 + offset,
          ),
        ),
        y: Math.max(
          WINDOW_MARGIN,
          Math.round(
            (workspace.height - height) / 2.6 - maxOffset / 2 + offset,
          ),
        ),
        width,
        height,
      }
      win.zIndex = nextZ()
    })

    activeId.value = visible.at(-1)?.id ?? null
  }

  function hydrate(session: PersistedSession): number {
    if (!session || session.version !== 1 || !Array.isArray(session.windows)) {
      return 0
    }

    const restored: DesktopWindow[] = []

    for (const raw of session.windows) {
      const app = getApp(raw.appId)
      if (!app) continue

      const state: WindowState =
        raw.state === 'minimized' || LAYOUTS.includes(raw.state as WindowLayout)
          ? raw.state
          : 'floating'
      const preMinimizeState: WindowLayout | null =
        state === 'minimized' &&
        LAYOUTS.includes(raw.preMinimizeState as WindowLayout)
          ? (raw.preMinimizeState as WindowLayout)
          : null

      restored.push({
        id: raw.id || createWindowId(),
        appId: raw.appId,
        title: raw.title || app.name,
        props: raw.props ?? {},
        rect: fitRect(raw.rect),
        restoreRect: raw.restoreRect ? fitRect(raw.restoreRect) : null,
        state,
        preMinimizeState,
        zIndex: Number(raw.zIndex) || 10,
        createdAt: Number(raw.createdAt) || Date.now(),
        capabilities: capabilitiesFor(app),
      })
    }

    windows.value = restored
    zCounter = Math.max(10, ...restored.map((win) => win.zIndex))

    const savedActive = session.activeId
    activeId.value =
      savedActive && restored.some((win) => win.id === savedActive)
        ? savedActive
        : topVisibleId()

    return restored.length
  }

  function serialize(): PersistedSession {
    return {
      version: 1,
      activeId: activeId.value,
      windows: cloneWindows(windows.value),
    }
  }

  return {
    windows,
    activeId,
    activeWindow,
    visibleWindows,
    taskbarWindows,
    hasVisibleWindows,
    findWindow,
    open,
    close,
    focus,
    activate,
    minimize,
    restore,
    toggleMaximize,
    snap,
    detach,
    setRect,
    setTitle,
    setProps,
    minimizeAll,
    closeAll,
    arrangeWindows,
    hydrate,
    serialize,
  }
})
