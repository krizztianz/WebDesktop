// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { defineComponent, inject, nextTick } from 'vue'
import { afterEach, expect, it, vi } from 'vitest'
import { DESKTOP_SESSION_RESET, useDesktopSession } from '~/composables/useDesktopSession'
import { STORAGE_KEYS } from '~/core/constants'
import { useSettingsStore } from '~/stores/settings'
import { useWindowsStore } from '~/stores/windows'

function mountSession() {
  const pinia = createPinia()
  let cancelForReset: (() => void) | undefined
  const Child = defineComponent({
    setup() {
      cancelForReset = inject(DESKTOP_SESSION_RESET)
      return () => null
    },
  })
  const Root = defineComponent({
    components: { Child },
    setup: () => useDesktopSession(),
    template: '<Child />',
  })

  const wrapper = mount(Root, { global: { plugins: [pinia] } })
  return {
    wrapper,
    cancelForReset: cancelForReset!,
    settings: useSettingsStore(pinia),
    windows: useWindowsStore(pinia),
  }
}

afterEach(() => {
  localStorage.clear()
  vi.useRealTimers()
})

it('keeps the last good snapshot on cyclic props and resumes saving after repair', async () => {
  vi.useFakeTimers()
  const prior = JSON.stringify({ version: 1, activeId: null, windows: [] })
  localStorage.setItem(STORAGE_KEYS.session, prior)
  const { windows, wrapper } = mountSession()
  try {
    const cycle: Record<string, unknown> = {}
    cycle.self = cycle
    const id = windows.open('notes', { cycle })!
    await nextTick()
    await vi.advanceTimersByTimeAsync(250)
    expect(localStorage.getItem(STORAGE_KEYS.session)).toBe(prior)

    windows.setProps(id, { cycle: null })
    await nextTick()
    wrapper.unmount() // Flushes the pending save immediately, before the debounce.
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.session)!).windows[0]).toMatchObject({
      appId: 'notes',
      props: { cycle: null },
    })
  } finally {
    if (wrapper.exists()) wrapper.unmount()
  }
})

it('does not resurrect the session on pagehide after opt-out or reset', async () => {
  vi.useFakeTimers()
  const { windows, settings, cancelForReset, wrapper } = mountSession()
  try {
    windows.open('notes')
    await nextTick()
    settings.restoreSession = false
    await nextTick()
    window.dispatchEvent(new Event('pagehide'))
    expect(localStorage.getItem(STORAGE_KEYS.session)).toBeNull()

    settings.restoreSession = true
    await nextTick()
    expect(localStorage.getItem(STORAGE_KEYS.session)).not.toBeNull()
    windows.open('files')
    await nextTick()
    cancelForReset()
    localStorage.removeItem(STORAGE_KEYS.session)
    window.dispatchEvent(new Event('pagehide'))
    await vi.advanceTimersByTimeAsync(300)
    expect(localStorage.getItem(STORAGE_KEYS.session)).toBeNull()
  } finally {
    wrapper.unmount()
  }
})

it('preserves windows for unavailable apps when saving the recovered session', async () => {
  vi.useFakeTimers()
  const unavailable = { appId: 'not-installed', id: 'retain-me', props: { tab: 'draft' } }
  localStorage.setItem(STORAGE_KEYS.session, JSON.stringify({
    version: 1,
    activeId: null,
    windows: [unavailable, null],
  }))
  const { windows, wrapper } = mountSession()
  try {
    expect(windows.windows.map((win) => win.appId)).toEqual(['welcome'])
    windows.open('notes')
    await nextTick()
    await vi.advanceTimersByTimeAsync(250)
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.session)!).windows)
      .toEqual([expect.objectContaining({ appId: 'welcome' }), expect.objectContaining({ appId: 'notes' }), unavailable])
  } finally {
    wrapper.unmount()
  }
})
