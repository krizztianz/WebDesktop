import { inject, provide, type InjectionKey } from 'vue'
import type { DesktopWindowContext } from '~/core/types'

export const WINDOW_CONTEXT_KEY: InjectionKey<DesktopWindowContext> = Symbol(
  'webdesk:window-context',
)

export function provideWindowContext(context: DesktopWindowContext): void {
  provide(WINDOW_CONTEXT_KEY, context)
}

/**
 * Access the window hosting the current app component.
 *
 * ```ts
 * const win = useWindowContext()
 * win.setTitle('My document')
 * ```
 */
export function useWindowContext(): DesktopWindowContext {
  const context = inject(WINDOW_CONTEXT_KEY)

  if (!context) {
    throw new Error(
      '[webdesk] useWindowContext() must be called inside a desktop window.',
    )
  }

  return context
}
