// @vitest-environment jsdom
import { DOMWrapper, flushPromises, mount } from '@vue/test-utils'
import { defineDesktopApp, defineDesktopPlugin, useWebDesk, type WebDeskAppContext } from '@webdesk/sdk'
import { createPinia, disposePinia } from 'pinia'
import { defineComponent, h, nextTick } from 'vue'
import { expect, it, vi } from 'vitest'
import WindowLayer from '~/components/desktop/WindowLayer.vue'
import DesktopServices from '~/components/desktop/DesktopServices.vue'
import { getApp } from '~/core/registry'
import { usePlatformStore } from '~/stores/platform'
import { useWindowsStore } from '~/stores/windows'
import starter from '../../examples/sdk-starter/app'

it('scopes SDK services to each app instance and releases resources on close', async () => {
  const pinia = createPinia()
  const windows = useWindowsStore(pinia)
  const platform = usePlatformStore(pinia)
  const contexts: WebDeskAppContext[] = []
  const cleanup = vi.fn()
  const component = defineComponent({
    setup() {
      const sdk = useWebDesk()
      contexts.push(sdk)
      sdk.onDispose(cleanup)
      sdk.registerCommand({ id: 'greet', label: 'Greeting', group: 'Test', run: () => sdk.notify('Hello') })
      return () => h('p', `Instance ${sdk.window.id}`)
    },
  })
  const app = defineDesktopApp({ id: 'scoped-test', name: 'Scoped', icon: { name: 'sparkles' }, component })
  const uninstall = platform.installPlugin(defineDesktopPlugin({ id: 'scope-test', sdkVersion: 1, apps: [app] }))
  const wrapper = mount(WindowLayer, { global: { plugins: [pinia] } })
  try {
    const first = windows.open(app.id)!
    const second = windows.open(app.id)!
    await nextTick()
    const [one, two] = contexts
    expect(one?.window.id).toBe(first)
    expect(two?.window.id).toBe(second)
    expect(windows.commandContributions).toHaveLength(2)
    expect(one!.visibility.value).toBe('inactive')
    expect(two!.visibility.value).toBe('active')
    windows.minimize(second)
    expect(two!.visibility.value).toBe('minimized')
    expect(cleanup).not.toHaveBeenCalled()
    await expect(one!.clipboard.writeText('blocked by declaration')).rejects.toMatchObject({ code: 'permission-denied' })

    one!.settings.write('greeting', 'Shared across this app')
    expect(two!.settings.read('greeting')).toBe('Shared across this app')
    expect(() => one!.settings.read('../outside')).toThrow('Invalid app setting key')
    one!.notify('Only one instance')
    expect(platform.notifications.map(notice => notice.message)).toEqual(['Only one instance'])
    const confirm = two!.dialogs.confirm('Continue?')
    const prompt = one!.dialogs.prompt('Name?')
    const firstDialog = platform.activeDialog!
    platform.settle(firstDialog.id, true)
    await expect(confirm).resolves.toBe(true)
    platform.settle(firstDialog.id, true, 'stale response')
    expect(platform.activeDialog?.kind).toBe('prompt')

    windows.close(first)
    await expect(prompt).resolves.toBeNull()
    expect(cleanup).toHaveBeenCalledOnce()
    expect(platform.notifications).toHaveLength(0)
    expect(windows.commandContributions).toHaveLength(1)
    expect(() => one!.notify('Closed window')).toThrow('disposed')
    expect(two!.settings.read('greeting')).toBe('Shared across this app')
  } finally {
    uninstall()
    wrapper.unmount()
    disposePinia(pinia)
    localStorage.clear()
  }
})

it('hosts the starter app and rolls back trusted plugins without leaking contributions', async () => {
  const pinia = createPinia()
  const windows = useWindowsStore(pinia)
  const platform = usePlatformStore(pinia)
  const command = { id: 'sample:show', label: 'Sample', group: 'Test', run: vi.fn() }
  const wrapper = mount(WindowLayer, { global: { plugins: [pinia] } })
  try {
    expect(() => platform.installPlugin({
      id: 'starter-plugin', sdkVersion: 1, apps: [starter], commands: [command, command],
    })).toThrow('already registered')
    expect(getApp(starter.id)).toBeUndefined()
    expect(windows.commandContributions).toHaveLength(0)
    const uninstall = platform.installPlugin({
      id: 'starter-plugin', sdkVersion: 1, apps: [starter], commands: [command],
    })
    expect(() => platform.installPlugin({ id: 'starter-plugin', sdkVersion: 1 })).toThrow('already installed')
    const id = windows.open(starter.id)!
    expect(windows.findWindow(id)?.props).toEqual({ greeting: 'Hello, WebDesk' })
    await nextTick()
    await vi.dynamicImportSettled()
    await flushPromises()
    expect(wrapper.text()).toContain('Hello, WebDesk')
    await wrapper.get('button.ui-button').trigger('click')
    platform.settle(platform.activeDialog!.id, true, 'Updated greeting')
    await flushPromises()
    expect(wrapper.text()).toContain('Updated greeting')
    uninstall()
    uninstall()
    expect(windows.findWindow(id)).toBeUndefined()
    expect(getApp(starter.id)).toBeUndefined()
    expect(windows.commandContributions).toHaveLength(0)
  } finally {
    wrapper.unmount()
    disposePinia(pinia)
    localStorage.clear()
  }
})

it('renders a queued prompt and notice in the desktop services layer', async () => {
  const dialogPrototype = HTMLDialogElement.prototype
  const methods = {
    showModal: { configurable: true, value(this: HTMLDialogElement) { this.open = true } },
    close: { configurable: true, value(this: HTMLDialogElement) { this.open = false } },
  }
  const originals = Object.getOwnPropertyDescriptors(dialogPrototype)
  Object.defineProperties(dialogPrototype, methods)
  const pinia = createPinia()
  const platform = usePlatformStore(pinia)
  const wrapper = mount(DesktopServices, { global: { plugins: [pinia] } })
  const dom = new DOMWrapper(document.body)
  try {
    const owner = Symbol()
    platform.notify(owner, 'Test App', 'Saved.')
    const result = platform.request(owner, 'Test App', 'Enter your name', 'prompt', 'Default')
    await nextTick()
    expect(dom.get('dialog').element.open).toBe(true)
    const input = dom.get('input')
    expect(input.element.value).toBe('Default')
    await input.setValue('WebDesk')
    await dom.get('form').trigger('submit')
    await expect(result).resolves.toBe('WebDesk')
    expect(dom.get('dialog').element.open).toBe(false)
    await dom.get('[aria-label="Dismiss notification"]').trigger('click')
    expect(dom.text()).not.toContain('Saved.')
  } finally {
    wrapper.unmount()
    disposePinia(pinia)
    for (const key of Object.keys(methods)) {
      const original = originals[key]
      if (original) Object.defineProperty(dialogPrototype, key, original)
      else Reflect.deleteProperty(dialogPrototype, key)
    }
  }
})
