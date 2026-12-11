import { defineDesktopApp, type WebDeskAppContext } from '@webdesk/sdk'

const manifest = defineDesktopApp({
  id: 'typed-example',
  name: 'Typed Example',
  icon: { name: 'sparkles' },
  component: { render: () => null },
  parseProps: props => typeof props.count === 'number' ? { count: props.count } : null,
})

export function checkTypedLaunch(sdk: WebDeskAppContext): void {
  sdk.openApp(manifest, { count: 1 })
  // @ts-expect-error The runtime manifest's parser defines the accepted props type.
  sdk.openApp(manifest, { count: 'invalid' })
  // @ts-expect-error A typed launch must supply the required count.
  sdk.openApp(manifest, {})
  sdk.openApp('dynamic-app', { loadedAtRuntime: true })
}
