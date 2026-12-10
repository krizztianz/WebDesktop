import { defineDesktopApp } from '~/core/define'

export default defineDesktopApp({
  id: 'files',
  name: 'Files',
  description: 'Browse the demo workspace and launch apps from it.',
  icon: { name: 'folder', accent: '#f0b429' },
  component: () => import('./FilesApp.vue'),
  defaultSize: { width: 880, height: 560 },
  minSize: { width: 560, height: 360 },
  showOnDesktop: true,
  category: 'system',
  keywords: ['explorer', 'finder', 'folder', 'documents', 'workspace'],
  order: 10,
})
