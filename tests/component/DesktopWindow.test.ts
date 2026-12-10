// @vitest-environment jsdom
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import DesktopWindow from '~/components/desktop/DesktopWindow.vue'
import { useWindowContext } from '~/composables/useWindowContext'
import { registerApp } from '~/core/registry'
import { useWindowsStore } from '~/stores/windows'

it('contains a rejected loader and recovers when the app is replaced', async () => {
  const id = 'broken-loader'
  const definition = { id, name: 'Example app', icon: { name: 'sparkles' } }
  registerApp({
    ...definition,
    component: () => Promise.reject(new Error('Component unavailable')),
  })
  const pinia = createPinia()
  const windows = useWindowsStore(pinia)
  const windowId = windows.open(id)!
  const reportError = vi.fn()
  const window = mount(DesktopWindow, {
    props: { win: windows.findWindow(windowId)! },
    global: { plugins: [pinia], config: { errorHandler: reportError } },
  })

  try {
    await flushPromises()
    expect(window.get('[role="alert"]').text()).toContain('This application could not be loaded.')
    expect(reportError).not.toHaveBeenCalled()

    registerApp({
      ...definition,
      component: {
        setup() {
          const context = useWindowContext()
          return () => h('p', `Loaded in ${context.id}`)
        },
      },
    }, { override: true })
    await nextTick()
    expect(window.find('[role="alert"]').exists()).toBe(false)
    expect(window.text()).toContain(`Loaded in ${windowId}`)
  } finally {
    window.unmount()
  }
})
