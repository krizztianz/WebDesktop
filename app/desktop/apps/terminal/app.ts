import { defineDesktopApp } from '~/core/define'

export default defineDesktopApp({
  id: 'terminal',
  name: 'Terminal',
  description: 'Drive the desktop from a small, extensible command line.',
  icon: { name: 'square-terminal', accent: '#2dd4bf' },
  component: () => import('./TerminalApp.vue'),
  defaultSize: { width: 720, height: 440 },
  minSize: { width: 440, height: 280 },
  showOnDesktop: true,
  category: 'development',
  keywords: ['shell', 'console', 'command', 'cli'],
  order: 30,
})
