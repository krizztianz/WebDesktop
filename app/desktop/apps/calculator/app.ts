import { defineDesktopApp } from '~/core/define'

export default defineDesktopApp({
  id: 'calculator',
  name: 'Calculator',
  description: 'A compact keyboard-friendly calculator.',
  icon: { name: 'calculator', accent: '#4d9dff' },
  component: () => import('./CalculatorApp.vue'),
  defaultSize: { width: 360, height: 540 },
  minSize: { width: 320, height: 480 },
  category: 'utilities',
  keywords: ['math', 'numbers', 'arithmetic'],
  order: 60,
})
