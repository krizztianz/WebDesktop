import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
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
})
