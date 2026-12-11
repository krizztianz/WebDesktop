import { defineDesktopApp } from '~/core/define'

export default defineDesktopApp({
  id: 'welcome',
  name: 'Welcome',
  description: 'A short tour of WebDesk and its architecture.',
  icon: { name: 'sparkles', accent: '#8b7bff' },
  component: () => import('./WelcomeApp.vue'),
  defaultSize: { width: 840, height: 580 },
  minSize: { width: 540, height: 400 },
  singleton: true,
  showOnDesktop: true,
  category: 'system',
  permissions: ['clipboard:write'],
  keywords: ['about', 'intro', 'help', 'docs', 'tour'],
  order: 0,
})
