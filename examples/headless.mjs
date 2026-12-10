import { createApplicationRegistry, createDesktopRuntime, createJsonStorage, createMemoryStorage } from '@webdesk/kernel'

const apps = createApplicationRegistry()
apps.register({ id: 'hello', name: 'Hello', singleton: true })

const ports = {
  getApp: apps.get,
  getWorkspace: () => ({ width: 800, height: 600 }),
  now: () => 1234,
}
const runtime = createDesktopRuntime(ports)
const storage = createJsonStorage(createMemoryStorage())
const unsubscribe = runtime.on('window:open', ({ appId, id }) => console.log(`Opened ${appId}: ${id}`))
const removeCommand = runtime.commands.register({
  id: 'demo:open-hello',
  label: 'Open Hello',
  group: 'Demo',
  run: () => runtime.windows.open('hello', { message: 'Hello from Node.js' }),
})

runtime.commands.run('demo:open-hello')
storage.write('session', runtime.windows.serialize())

const restored = createDesktopRuntime(ports)
restored.windows.hydrate(storage.read('session', null))
const active = restored.windows.findWindow(restored.windows.state.activeId ?? '')
console.log(`Restored ${active?.title}: ${active?.props.message}`)

removeCommand()
unsubscribe()
runtime.dispose()
restored.dispose()
