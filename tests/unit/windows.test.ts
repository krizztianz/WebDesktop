import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { registerApp } from '~/core/registry'
import { useWindowsStore } from '~/stores/windows'

describe('window manager with the built-in registry', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.spyOn(Date, 'now').mockReturnValue(1_800_000_000_000)
  })

  it('returns null for unknown apps without changing active state', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const windows = useWindowsStore()
    expect(windows.open('missing-app')).toBeNull()
    expect(warn).toHaveBeenCalledOnce()
    expect(windows.windows).toEqual([])
    expect(windows.activeId).toBeNull()
  })

  it('opens independent windows and returns focus to the top visible window on close', () => {
    const windows = useWindowsStore()
    const first = windows.open('notes')!
    const second = windows.open('notes')!
    expect(first).not.toBe(second)
    expect(windows.activeId).toBe(second)

    windows.focus(first)
    expect(windows.findWindow(first)!.zIndex).toBeGreaterThan(windows.findWindow(second)!.zIndex)
    windows.close(first)
    expect(windows.activeId).toBe(second)
    expect(windows.findWindow(first)).toBeUndefined()
  })

  it('reactivates a minimized singleton and merges its deep-link props', () => {
    const windows = useWindowsStore()
    const id = windows.open('settings', { section: 'appearance', source: 'test' })!
    windows.minimize(id)
    windows.focus(id)
    expect(windows.activeId).toBeNull()
    expect(windows.open('settings', { section: 'desktop' })).toBe(id)
    expect(windows.windows).toHaveLength(1)
    expect(windows.activeWindow).toMatchObject({
      id,
      state: 'floating',
      props: { section: 'desktop', source: 'test' },
    })
    expect(windows.open('settings', {}, { singleton: false })).not.toBe(id)
  })

  it('restores floating geometry after maximize and detaches from a snapped layout', () => {
    const windows = useWindowsStore()
    const id = windows.open('notes')!
    const floating = { ...windows.findWindow(id)!.rect }
    windows.toggleMaximize(id)
    expect(windows.activeWindow).toMatchObject({ state: 'maximized', restoreRect: floating })
    windows.toggleMaximize(id)
    expect(windows.activeWindow).toMatchObject({ state: 'floating', rect: floating, restoreRect: null })

    windows.snap(id, 'left')
    expect(windows.activeWindow?.state).toBe('snapped-left')
    windows.snap(id, 'right')
    expect(windows.activeWindow?.state).toBe('snapped-right')
    windows.detach(id, 700, 200)
    expect(windows.activeWindow).toMatchObject({
      state: 'floating',
      restoreRect: null,
      rect: { x: 700 - floating.width / 2, y: 178, width: floating.width, height: floating.height },
    })
  })

  it('round trips a v1 session and restores a minimized window to its prior layout', () => {
    const windows = useWindowsStore()
    const notes = windows.open('notes', { noteId: 'note-ideas' }, { title: 'Ideas' })!
    windows.snap(notes, 'right')
    const settings = windows.open('settings')!
    windows.minimize(notes)
    const session = windows.serialize()

    const restored = useWindowsStore(createPinia())
    expect(restored.hydrate(session)).toBe(2)
    expect(restored.activeId).toBe(settings)
    expect(restored.findWindow(notes)).toMatchObject({
      title: 'Ideas',
      props: { noteId: 'note-ideas' },
      state: 'minimized',
      preMinimizeState: 'snapped-right',
    })
    restored.restore(notes)
    expect(restored.activeWindow).toMatchObject({
      id: notes,
      state: 'snapped-right',
      preMinimizeState: null,
    })
    expect(session.windows[0]?.state).toBe('minimized')
  })

  it('keeps launch order and clears active state when showing the desktop', () => {
    const windows = useWindowsStore()
    const first = windows.open('notes')!
    const second = windows.open('files')!
    windows.focus(first)
    windows.minimizeAll()
    expect(windows.visibleWindows).toHaveLength(0)
    expect(windows.activeId).toBeNull()
    expect(windows.taskbarWindows.map((win) => win.id)).toEqual([first, second])
    windows.activate(second)
    expect(windows.activeId).toBe(second)
    expect(windows.visibleWindows.map((win) => win.id)).toEqual([second])
  })

  it('recovers partial v1 records with unique IDs and a visible active window', () => {
    const windows = useWindowsStore()
    expect(windows.hydrate({
      version: 1,
      activeId: 'same',
      windows: [
        null,
        { id: 'same', appId: 'notes', state: 'minimized', zIndex: Number.MAX_VALUE },
        { id: 'same', appId: 'calculator', rect: { x: 0, y: 0, width: 360, height: 540 } },
        { appId: 'unknown' },
      ],
    })).toBe(2)
    expect(new Set(windows.windows.map((win) => win.id)).size).toBe(2)
    expect(windows.activeWindow).toMatchObject({
      appId: 'calculator',
      rect: { x: 0, y: 0, width: 360, height: 540 },
    })
    expect(windows.windows.every((win) => win.zIndex < 5000)).toBe(true)
  })

  it('ignores non-finite updates and honors resize and minimize capabilities', () => {
    registerApp({
      id: 'fixed-window-test',
      name: 'Fixed window',
      icon: { name: 'sparkles' },
      component: { render: () => null },
      resizable: false,
      minimizable: false,
      maximizable: false,
      closable: false,
    })
    const windows = useWindowsStore()
    const fixed = windows.open('fixed-window-test')!
    const original = { ...windows.findWindow(fixed)!.rect }
    windows.setRect(fixed, { ...original, x: Number.NaN })
    expect(windows.findWindow(fixed)?.rect).toEqual(original)
    windows.setRect(fixed, { x: 80, y: 50, width: 200, height: 120 })
    expect(windows.findWindow(fixed)?.rect).toEqual({ ...original, x: 80, y: 50 })
    windows.toggleMaximize(fixed)
    windows.snap(fixed, 'left')
    windows.open('notes')
    windows.arrangeWindows()
    expect(windows.findWindow(fixed)?.rect).toMatchObject({
      width: original.width, height: original.height,
    })
    windows.minimizeAll()
    expect(windows.visibleWindows.map((win) => win.id)).toEqual([fixed])
    expect(windows.activeId).toBe(fixed)
    windows.close(fixed)
    expect(windows.findWindow(fixed)).toBeUndefined()
  })

  it('fits windows and their restore geometry to a smaller workspace', () => {
    const windows = useWindowsStore()
    const id = windows.open('notes')!
    windows.toggleMaximize(id)
    vi.stubGlobal('window', { innerWidth: 180, innerHeight: 190 })
    try {
      windows.fitWorkspace()
      windows.toggleMaximize(id)
      windows.arrangeWindows()
      const rect = windows.findWindow(id)!.rect
      expect(rect.x).toBeGreaterThanOrEqual(0)
      expect(rect.y).toBeGreaterThanOrEqual(0)
      expect(rect.x + rect.width).toBeLessThanOrEqual(180)
      expect(rect.y + rect.height).toBeLessThanOrEqual(130)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('keeps distinct stack positions after repeated focus and cascade operations', () => {
    const windows = useWindowsStore()
    const hidden = windows.open('calculator')!
    const notes = windows.open('notes')!
    const files = windows.open('files')!
    windows.minimize(hidden)
    for (let i = 0; i < 5000; i++) windows.focus(i % 2 === 0 ? notes : files)

    windows.arrangeWindows()
    const stack = windows.windows.map((win) => win.zIndex)
    expect(new Set(stack).size).toBe(3)
    expect(Math.max(...stack)).toBeLessThan(5000)
    expect(windows.activeId).toBe(files)
    windows.close(files)
    expect(windows.activeId).toBe(notes)
  })
})
