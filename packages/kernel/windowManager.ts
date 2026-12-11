import {
  MIN_WINDOW_HEIGHT,
  MIN_WINDOW_WIDTH,
  WINDOW_MARGIN,
  fitWindowRect,
  isFiniteRect,
} from './windowGeometry.ts'
import { isPlainRecord } from './validation.ts'
import type {
  DesktopWindow,
  PersistedSession,
  Rect,
  Size,
  WindowApplication,
  WindowCapabilities,
  WindowLayout,
  WindowManagerPorts,
  WindowManagerState,
  WindowManagerView,
  WindowState,
} from './windowTypes.ts'

const LAYOUTS: WindowLayout[] = [
  'floating',
  'maximized',
  'snapped-left',
  'snapped-right',
]

function isWindowLayout(value: unknown): value is WindowLayout {
  return LAYOUTS.some((layout) => layout === value)
}

export function isV1Session(value: unknown): value is {
  version: 1
  activeId?: unknown
  windows: unknown[]
} {
  return isPlainRecord(value) && value.version === 1 && Array.isArray(value.windows)
}

function minimumFor(app: WindowApplication | undefined): Size {
  return app?.minSize ?? { width: MIN_WINDOW_WIDTH, height: MIN_WINDOW_HEIGHT }
}

function finiteOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function recoverRect(value: unknown, fallback: Rect, workspace: Size, minimum: Size): Rect {
  if (!isPlainRecord(value)) return fallback
  return fitWindowRect({
    x: finiteOr(value.x, fallback.x),
    y: finiteOr(value.y, fallback.y),
    width: finiteOr(value.width, fallback.width),
    height: finiteOr(value.height, fallback.height),
  }, workspace, minimum)
}

function cloneWindows(windows: DesktopWindow[]): DesktopWindow[] {
  // Window props are intentionally required to be JSON-serialisable.
  // This also strips Vue proxies before writing to localStorage.
  return JSON.parse(JSON.stringify(windows)) as DesktopWindow[]
}

function resolveProps(app: WindowApplication | undefined, props: Record<string, unknown>) {
  if (!app?.parseProps) return props
  try {
    const result = app.parseProps(props)
    return isPlainRecord(result) ? result : null
  } catch {
    return null
  }
}

export function createWindowManager(
  ports: WindowManagerPorts,
  state: WindowManagerState = { windows: [], activeId: null },
) {
  const { getApp, now = Date.now } = ports
  const view: WindowManagerView = state
  let zCounter = 10
  let idCounter = 0

  function getWorkspace(): Size {
    const { width, height } = ports.getWorkspace()
    return {
      width: Math.max(1, Math.floor(finiteOr(width, 1))),
      height: Math.max(1, Math.floor(finiteOr(height, 1))),
    }
  }

  function nextWindowId(isTaken: (id: string) => boolean): string {
    const preferred = ports.createWindowId?.()
    if (preferred && !/\s/.test(preferred) && !isTaken(preferred)) return preferred
    let id: string
    do {
      id = `win-${now().toString(36)}-${(++idCounter).toString(36)}`
    } while (isTaken(id))
    return id
  }

  function findWindow(id: string): DesktopWindow | undefined {
    return state.windows.find((win) => win.id === id)
  }

  function topVisibleId(): string | null {
    let top: DesktopWindow | undefined
    for (const win of state.windows) {
      if (win.state !== 'minimized' && (!top || win.zIndex >= top.zIndex)) top = win
    }
    return top?.id ?? null
  }

  function normalizeStack(): void {
    const ordered = [...state.windows].sort((a, b) => a.zIndex - b.zIndex)
    ordered.forEach((win, index) => {
      win.zIndex = 11 + index
    })
    zCounter = 10 + ordered.length
  }

  function nextZ(): number {
    if (zCounter >= 5000) normalizeStack()

    zCounter += 1
    return zCounter
  }

  function capabilitiesFor(app: WindowApplication): WindowCapabilities {
    return {
      resizable: app.resizable ?? true,
      closable: app.closable ?? true,
      minimizable: app.minimizable ?? true,
      maximizable: app.maximizable ?? true,
    }
  }

  function defaultRect(app: WindowApplication, workspace: Size, index = state.windows.length): Rect {
    const minimum = minimumFor(app)
    const size = app.defaultSize ?? { width: 760, height: 500 }
    const { width, height } = fitWindowRect({ x: 0, y: 0, ...size }, workspace, minimum, WINDOW_MARGIN)
    const cascade = (index % 7) * 26
    return fitWindowRect({
      x: (workspace.width - width) / 2 + cascade,
      y: (workspace.height - height) / 2.3 + cascade,
      width,
      height,
    }, workspace, minimum, WINDOW_MARGIN)
  }

  function fitWorkspace(): void {
    const workspace = getWorkspace()
    for (const win of state.windows) {
      const minimum = minimumFor(getApp(win.appId))
      win.rect = fitWindowRect(win.rect, workspace, minimum)
      if (win.restoreRect) {
        win.restoreRect = fitWindowRect(win.restoreRect, workspace, minimum)
      }
    }
  }

  function focus(id: string): void {
    const win = findWindow(id)
    if (!win || win.state === 'minimized') return

    win.zIndex = nextZ()
    state.activeId = id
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
      ports.onUnknownApplication?.(appId)
      return null
    }

    const singleton = options.singleton ?? app.singleton ?? false
    const incoming = isPlainRecord(props) ? props : {}
    if (singleton) {
      const existing = state.windows.find((win) => win.appId === appId)
      if (existing) {
        // Merge props so singleton apps can be deep-linked into a new view
        // (for example, a file opening a specific note).
        const next = resolveProps(app, { ...existing.props, ...incoming })
        if (!next) return null
        existing.props = next
        activate(existing.id)
        return existing.id
      }
    }

    const initialProps = resolveProps(app, { ...app.defaultProps, ...incoming })
    if (!initialProps) return null
    const id = nextWindowId((candidate) => !!findWindow(candidate))
    const win: DesktopWindow = {
      id,
      appId,
      title: options.title ?? app.name,
      props: initialProps,
      rect: defaultRect(app, getWorkspace()),
      restoreRect: null,
      state: 'floating',
      preMinimizeState: null,
      zIndex: nextZ(),
      createdAt: now(),
      capabilities: capabilitiesFor(app),
    }

    state.windows.push(win)
    state.activeId = id
    ports.onOpen?.({ id, appId })
    return id
  }

  function close(id: string): void {
    const index = state.windows.findIndex((win) => win.id === id)
    if (index === -1) return

    const [removed] = state.windows.splice(index, 1)
    if (!removed) return

    if (state.activeId === id) {
      state.activeId = topVisibleId()
    }
    ports.onClose?.({ id, appId: removed.appId })
  }

  function minimize(id: string): void {
    const win = findWindow(id)
    if (!win || !win.capabilities.minimizable) return
    if (win.state === 'minimized') return

    win.preMinimizeState = win.state
    win.state = 'minimized'

    if (state.activeId === id) {
      state.activeId = topVisibleId()
    }
  }

  function restore(id: string): void {
    const win = findWindow(id)
    if (!win || win.state !== 'minimized') return

    activate(id)
  }

  function toggleMaximize(id: string): void {
    const win = findWindow(id)
    if (!win || !win.capabilities.maximizable) return
    if (win.state === 'minimized') return

    if (win.state === 'maximized') {
      win.state = 'floating'
      if (win.restoreRect) {
        win.rect = fitWindowRect(win.restoreRect, getWorkspace(), minimumFor(getApp(win.appId)))
      }
      win.restoreRect = null
    } else {
      win.restoreRect ??= { ...win.rect }
      win.state = 'maximized'
    }

    focus(id)
  }

  function snap(id: string, side: 'left' | 'right'): void {
    if (side !== 'left' && side !== 'right') return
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
    if (!Number.isFinite(pointerX) || !Number.isFinite(pointerY)) return
    const win = findWindow(id)
    if (!win || win.state === 'floating' || win.state === 'minimized') return

    const workspace = getWorkspace()
    const minimum = minimumFor(getApp(win.appId))
    const base = fitWindowRect(win.restoreRect ?? win.rect, workspace, minimum)

    win.rect = fitWindowRect({
      ...base,
      x: pointerX - base.width / 2,
      y: pointerY - 22,
    }, workspace, minimum)
    win.state = 'floating'
    win.restoreRect = null
    focus(id)
  }

  function setRect(id: string, rect: Rect): void {
    const win = findWindow(id)
    if (!win || win.state !== 'floating' || !isFiniteRect(rect)) return
    const next = win.capabilities.resizable
      ? rect
      : { ...win.rect, x: rect.x, y: rect.y }
    win.rect = fitWindowRect(next, getWorkspace(), minimumFor(getApp(win.appId)))
  }

  function setTitle(id: string, title: string): void {
    const win = findWindow(id)
    if (win) win.title = title
  }

  function setProps(id: string, patch: Record<string, unknown>): void {
    const win = findWindow(id)
    if (!win || !isPlainRecord(patch)) return
    const next = resolveProps(getApp(win.appId), { ...win.props, ...patch })
    if (next) win.props = next
  }

  function minimizeAll(): void {
    for (const win of state.windows) {
      if (win.state === 'minimized' || !win.capabilities.minimizable) continue
      win.preMinimizeState = win.state
      win.state = 'minimized'
    }
    state.activeId = topVisibleId()
  }

  function closeAll(): void {
    const closed = state.windows
    state.windows = []
    state.activeId = null
    for (const win of closed) ports.onClose?.({ id: win.id, appId: win.appId })
  }

  /** Cascade visible windows into a tidy stack. */
  function arrangeWindows(): void {
    const visible = state.windows
      .filter((win) => win.state !== 'minimized')
      .sort((a, b) => a.zIndex - b.zIndex)

    if (visible.length === 0) return

    const workspace = getWorkspace()
    const maxOffset = Math.max(0, Math.min(visible.length - 1, 6)) * 30

    visible.forEach((win, index) => {
      const offset = Math.min(index, 6) * 30
      const minimum = minimumFor(getApp(win.appId))
      const base = win.restoreRect ?? win.rect
      const size = win.capabilities.resizable ? { width: 820, height: 540 } : base
      const { width, height } = fitWindowRect({
        x: 0, y: 0, width: size.width, height: size.height,
      }, workspace, minimum, WINDOW_MARGIN)
      win.state = 'floating'
      win.restoreRect = null
      win.rect = fitWindowRect({
        x: (workspace.width - width) / 2 - maxOffset / 2 + offset,
        y: (workspace.height - height) / 2.6 - maxOffset / 2 + offset,
        width,
        height,
      }, workspace, minimum, WINDOW_MARGIN)
      win.zIndex = nextZ()
    })

    state.activeId = visible.at(-1)?.id ?? null
  }

  function hydrate(session: unknown): number {
    if (!isV1Session(session)) return 0

    const restored: DesktopWindow[] = []
    const used = new Set<string>()
    const reserved = new Set<string>()
    for (const raw of session.windows) {
      if (isPlainRecord(raw) && typeof raw.id === 'string') reserved.add(raw.id)
    }
    const workspace = getWorkspace()

    for (const raw of session.windows) {
      if (!isPlainRecord(raw) || typeof raw.appId !== 'string') continue
      const app = getApp(raw.appId)
      if (!app) continue

      const savedProps = isPlainRecord(raw.props) ? raw.props : { ...app.defaultProps }
      const props = resolveProps(app, savedProps) ?? resolveProps(app, { ...app.defaultProps })
      if (!props) continue
      let id = typeof raw.id === 'string' ? raw.id : ''
      if (!id || /\s/.test(id) || used.has(id)) {
        id = nextWindowId((candidate) => reserved.has(candidate) || used.has(candidate))
      }
      used.add(id)

      const capabilities = capabilitiesFor(app)
      let state: WindowState = isWindowLayout(raw.state) ? raw.state : 'floating'
      const prior = isWindowLayout(raw.preMinimizeState) ? raw.preMinimizeState : 'floating'
      if (raw.state === 'minimized') state = capabilities.minimizable ? 'minimized' : prior
      if (!capabilities.maximizable && state !== 'minimized') state = 'floating'
      const previousLayout = capabilities.maximizable ? prior : 'floating'
      const minimum = minimumFor(app)
      const fallback = defaultRect(app, workspace, restored.length)
      const rect = recoverRect(raw.rect, fallback, workspace, minimum)
      const restoreRect = isPlainRecord(raw.restoreRect)
        ? recoverRect(raw.restoreRect, rect, workspace, minimum)
        : null
      const hasLayout = state === 'minimized' ? previousLayout !== 'floating' : state !== 'floating'

      restored.push({
        id,
        appId: raw.appId,
        title: typeof raw.title === 'string' ? raw.title : app.name,
        props,
        rect: state === 'floating' ? restoreRect ?? rect : rect,
        restoreRect: hasLayout ? restoreRect ?? { ...rect } : null,
        state,
        preMinimizeState: state === 'minimized' ? previousLayout : null,
        zIndex: finiteOr(raw.zIndex, 10),
        createdAt: finiteOr(raw.createdAt, now()),
        capabilities,
      })
    }

    state.windows = restored
    normalizeStack()

    const savedActive = session.activeId
    const active = typeof savedActive === 'string' ? findWindow(savedActive) : undefined
    if (active && active.state !== 'minimized') focus(active.id)
    else state.activeId = topVisibleId()

    return restored.length
  }

  function serialize(): PersistedSession {
    return {
      version: 1,
      activeId: state.activeId,
      windows: cloneWindows(state.windows),
    }
  }

  return {
    state: view,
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
    fitWorkspace,
    setTitle,
    setProps,
    minimizeAll,
    closeAll,
    arrangeWindows,
    hydrate,
    serialize,
  }
}
