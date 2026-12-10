// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { createPinia, disposePinia } from 'pinia'
import { defineComponent, h, nextTick } from 'vue'
import { expect, it, vi } from 'vitest'
import CommandPalette from '~/components/desktop/CommandPalette.vue'
import { useDesktop } from '~/composables/useDesktop'
import { useDesktopAppearance } from '~/composables/useDesktopAppearance'
import { useDesktopCommands } from '~/composables/useDesktopCommands'

it('integrates runtime commands and window events with the Nuxt shell adapters', async () => {
  const pinia = createPinia()
  const root = defineComponent({
    setup() {
      const { commands } = useDesktopCommands()
      return () => h(CommandPalette, { open: true, commands: commands.value })
    },
  })
  const wrapper = mount(root, { global: { plugins: [pinia], stubs: { teleport: true } } })
  try {
    const desktop = useDesktop()
    const opened = vi.fn()
    desktop.on('window:open', opened)
    const remove = desktop.registerCommand({
      id: 'test:open-note',
      label: 'Open a saved note',
      group: 'Tests',
      run: () => desktop.openApp('notes', { noteId: 'note-ideas' }),
    })
    await wrapper.get('[role="combobox"]').setValue('Open a saved note')
    await wrapper.get('[role="option"]').trigger('click')
    expect(opened).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ appId: 'notes' }))
    expect(desktop.windows.activeWindow?.props).toEqual({ noteId: 'note-ideas' })

    remove()
    await nextTick()
    expect(wrapper.find('[role="option"]').exists()).toBe(false)
  } finally {
    wrapper.unmount()
    disposePinia(pinia)
  }
})

it('uses a supplied appearance adapter and disconnects it on unmount', async () => {
  const pinia = createPinia()
  const apply = vi.fn()
  const unsubscribe = vi.fn()
  const root = defineComponent({
    setup() {
      useDesktopAppearance({
        apply,
        subscribeSystemTheme(listener) {
          listener('light')
          return unsubscribe
        },
      })
      return () => null
    },
  })
  const wrapper = mount(root, { global: { plugins: [pinia] } })
  try {
    const { settings } = useDesktop()
    settings.theme = 'system'
    await nextTick()
    expect(apply).toHaveBeenLastCalledWith(expect.objectContaining({ theme: 'light' }))
    settings.toggleTheme()
    await nextTick()
    expect(apply).toHaveBeenLastCalledWith(expect.objectContaining({ theme: 'dark' }))
  } finally {
    wrapper.unmount()
    disposePinia(pinia)
    localStorage.clear()
  }
  expect(unsubscribe).toHaveBeenCalledOnce()
})
