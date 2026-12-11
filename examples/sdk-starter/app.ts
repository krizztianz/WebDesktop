import { defineDesktopApp, SDK_API_VERSION } from '@webdesk/sdk'

export default defineDesktopApp({
  id: 'sdk-starter',
  name: 'SDK Starter',
  sdkVersion: SDK_API_VERSION,
  icon: { name: 'sparkles' },
  showOnDesktop: true,
  component: () => import('./StarterApp.vue'),
  defaultProps: { greeting: 'Hello, WebDesk' },
  parseProps: (props: Readonly<Record<string, unknown>>) =>
    typeof props.greeting === 'string' ? { greeting: props.greeting } : null,
})
