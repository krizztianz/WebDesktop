import {
  createApplicationRegistry,
  createDesktopRuntime,
  createJsonStorage,
  createMemoryStorage,
  type WindowApplication,
} from '@webdesk/kernel'
import { expect, it, vi } from 'vitest'

it('validates the merged props of a typed app before creating or reactivating a window', () => {
  const runtime = createDesktopRuntime({
    getApp: () => ({
      id: 'typed', name: 'Typed', singleton: true, defaultProps: { count: 1 },
      parseProps: (props: Record<string, unknown>) =>
        typeof props.count === 'number' ? { count: props.count } : null,
    }),
    getWorkspace: () => ({ width: 800, height: 600 }),
  })
  const { windows } = runtime
  expect(windows.open('typed', { count: 'invalid' })).toBeNull()
  expect(windows.state.windows).toHaveLength(0)
  const id = windows.open('typed')!
  windows.minimize(id)
  expect(windows.open('typed', { count: null })).toBeNull()
  windows.setProps(id, { count: false })
  expect(windows.findWindow(id)).toMatchObject({ state: 'minimized', props: { count: 1 } })
  expect(windows.open('typed', { count: 4 })).toBe(id)
  expect(windows.findWindow(id)).toMatchObject({ state: 'floating', props: { count: 4 } })
  const snapshot = windows.serialize()
  snapshot.windows[0]!.props.count = 'corrupted'
  expect(windows.hydrate(snapshot)).toBe(1)
  expect(windows.findWindow(id)?.props).toEqual({ count: 1 })
})

function makeRuntime(name: string, onListenerError?: (error: unknown) => void) {
  const apps = createApplicationRegistry<WindowApplication>()
  apps.register({ id: 'example', name, singleton: true })
  return createDesktopRuntime({
    getApp: apps.get,
    getWorkspace: () => ({ width: 800, height: 600 }),
    now: () => 1000,
    createWindowId: () => 'deterministic-id',
    onListenerError,
  })
}

it('isolates headless instances and round trips a v1 snapshot without a DOM', () => {
  expect(typeof window).toBe('undefined')
  const first = makeRuntime('First')
  const second = makeRuntime('Second')
  const open = vi.fn()
  first.on('window:open', open)
  const id = first.windows.open('example', { route: 'draft' })
  expect(first.windows.open('example')).toBe(id)
  expect(open).toHaveBeenCalledExactlyOnceWith({ id, appId: 'example' })
  expect(first.windows.open('example', {}, { singleton: false })).not.toBe(id)
  expect(second.windows.state.windows).toEqual([])

  const storage = createJsonStorage(createMemoryStorage())
  storage.write('session', first.windows.serialize())
  expect(second.windows.hydrate(storage.read('session', null))).toBe(2)
  expect(second.windows.findWindow(id!)).toMatchObject({
    title: 'First',
    props: { route: 'draft' },
    createdAt: 1000,
  })
  first.windows.closeAll()
  expect(second.windows.state.windows).toHaveLength(2)
})

it('publishes lifecycle events after mutation and disposes subscriptions', () => {
  const onError = vi.fn()
  const runtime = makeRuntime('Example', onError)
  const id = runtime.windows.open('example')!
  const closed = vi.fn(() => runtime.windows.findWindow(id))
  runtime.on('window:close', () => { throw new Error('Broken listener') })
  const unsubscribe = runtime.on('window:close', closed)
  runtime.windows.closeAll()
  expect(onError).toHaveBeenCalledOnce()
  expect(closed).toHaveBeenCalledExactlyOnceWith({ id, appId: 'example' })
  expect(closed).toHaveReturnedWith(undefined)

  unsubscribe()
  runtime.windows.close(runtime.windows.open('example')!)
  expect(closed).toHaveBeenCalledOnce()
  runtime.dispose()
  runtime.windows.close(runtime.windows.open('example')!)
  expect(onError).toHaveBeenCalledTimes(2)
})

it('isolates command contributions and retains the new command when a stale disposer runs', () => {
  const runtime = makeRuntime('Example')
  const other = makeRuntime('Other')
  const changes = vi.fn()
  runtime.commands.subscribe(changes)
  const command = { id: 'example:open', label: 'Open', group: 'Example', run: vi.fn() }
  const removeOld = runtime.commands.register(command)
  expect(() => runtime.commands.register(command)).toThrow('already registered')
  expect(other.commands.list()).toEqual([])
  const winner = { ...command, label: 'Open Example' }
  const removeCurrent = runtime.commands.register(winner, { override: true })
  removeOld()
  expect(runtime.commands.list()).toEqual([winner])
  expect(runtime.commands.run(command.id)).toBe(true)
  expect(command.run).toHaveBeenCalledOnce()
  removeCurrent()
  expect(runtime.commands.list()).toEqual([])
  expect(runtime.commands.run(command.id)).toBe(false)
  expect(changes).toHaveBeenCalledTimes(3)
})

it('leaves other memory adapters untouched and handles malformed or blocked storage', () => {
  const adapter = createMemoryStorage()
  const storage = createJsonStorage(adapter)
  const independent = createJsonStorage(createMemoryStorage())
  adapter.setItem('settings', 'broken JSON')
  expect(storage.read('settings', {})).toEqual({})
  storage.write('settings', { theme: 'dark' })
  expect(independent.read('settings', null)).toBeNull()
  storage.remove('settings')
  expect(adapter.getItem('settings')).toBeNull()

  const blocked = () => { throw new Error('Storage blocked') }
  const unavailable = createJsonStorage({ getItem: blocked, setItem: blocked, removeItem: blocked })
  expect(unavailable.read('settings', 'fallback')).toBe('fallback')
  expect(() => unavailable.write('settings', {})).not.toThrow()
  expect(() => unavailable.remove('settings')).not.toThrow()
})
