import { computed } from 'vue'
import type { DesktopCommand } from '~/core/types'
import { useDesktop } from './useDesktop'

/**
 * Commands shown in the command palette. Apps contribute one command each;
 * shell actions are appended afterwards. This is intentionally a plain
 * computed list so a future command registry can feed it without UI changes.
 */
export function useDesktopCommands() {
  const desktop = useDesktop()
  const windows = desktop.windows
  const settings = desktop.settings

  const commands = computed<DesktopCommand[]>(() => {
    const appCommands: DesktopCommand[] = desktop.apps.value
      .filter((app) => app.showInLauncher !== false)
      .map((app) => ({
        id: `app:${app.id}`,
        label: app.name,
        description: app.description,
        group: 'Applications',
        icon: app.icon,
        keywords: [app.id, app.category ?? '', ...(app.keywords ?? [])],
        run: () => desktop.openApp(app.id),
      }))

    const actions: DesktopCommand[] = [
      {
        id: 'action:toggle-theme',
        label: 'Toggle dark / light theme',
        description: 'Switch the desktop’s colour scheme',
        group: 'Actions',
        icon: { name: 'moon' },
        keywords: ['theme', 'dark', 'light', 'appearance', 'colour'],
        run: () => {
          const current =
            typeof document !== 'undefined' &&
            document.documentElement.dataset.theme === 'light'
              ? 'light'
              : 'dark'
          settings.theme = current === 'light' ? 'dark' : 'light'
        },
      },
      {
        id: 'action:arrange-windows',
        label: 'Arrange windows',
        description: 'Cascade all visible windows',
        group: 'Actions',
        icon: { name: 'layout-grid' },
        keywords: ['arrange', 'cascade', 'tile', 'layout'],
        run: () => windows.arrangeWindows(),
      },
      {
        id: 'action:minimize-all',
        label: 'Show the desktop',
        description: 'Minimize windows that allow it',
        group: 'Actions',
        icon: { name: 'minus' },
        keywords: ['minimize', 'desktop', 'hide', 'windows'],
        run: () => windows.minimizeAll(),
      },
    ]

    return [...appCommands, ...actions]
  })

  return { commands }
}
