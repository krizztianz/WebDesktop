import { defineDesktopApp } from '~/core/define'

export default defineDesktopApp({
  id: 'settings',
  name: 'Settings',
  description: 'Theme, wallpaper, motion and session preferences.',
  icon: { name: 'settings', accent: '#7c8aa5' },
  component: () => import('./SettingsApp.vue'),
  defaultSize: { width: 780, height: 580 },
  minSize: { width: 560, height: 440 },
  singleton: true,
  showOnDesktop: true,
  category: 'system',
  keywords: ['preferences', 'appearance', 'theme', 'wallpaper', 'desktop'],
  order: 40,
})
