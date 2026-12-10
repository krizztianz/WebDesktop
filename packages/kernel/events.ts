export function createEventDispatcher<Events extends object>(
  onListenerError?: (error: unknown) => void,
) {
  const listeners: { [Name in keyof Events]?: Set<(payload: Events[Name]) => void> } =
    Object.create(null)

  function on<Name extends keyof Events>(name: Name, listener: (payload: Events[Name]) => void) {
    const handlers = listeners[name] ?? (listeners[name] = new Set())
    const subscription = (payload: Events[Name]) => listener(payload)
    handlers.add(subscription)
    return () => { handlers.delete(subscription) }
  }

  function emit<Name extends keyof Events>(name: Name, payload: Events[Name]): void {
    const handlers = listeners[name]
    if (!handlers) return
    for (const listener of [...handlers]) {
      try {
        listener(payload)
      } catch (error) {
        try {
          onListenerError?.(error)
        } catch {
          // A diagnostics hook must not interrupt delivery to other listeners.
        }
      }
    }
  }

  function clear(): void {
    for (const name of Reflect.ownKeys(listeners)) {
      const event = name as keyof Events
      listeners[event]?.clear()
      delete listeners[event]
    }
  }

  return { on, emit, clear }
}
