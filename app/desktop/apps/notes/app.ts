import { defineDesktopApp } from '~/core/define'

export default defineDesktopApp({
  id: 'notes',
  name: 'Notes',
  description: 'Capture ideas with a persistent, multi-window notebook.',
  icon: { name: 'sticky-note', accent: '#f2c14e' },
  component: () => import('./NotesApp.vue'),
  defaultSize: { width: 860, height: 560 },
  minSize: { width: 560, height: 380 },
  showOnDesktop: true,
  category: 'productivity',
  keywords: ['write', 'notebook', 'text', 'scratchpad', 'markdown'],
  order: 20,
})
