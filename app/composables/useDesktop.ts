import { useAppRegistry } from '~/core/registry'
import { usePlatformStore } from '~/stores/platform'
import { useSettingsStore } from '~/stores/settings'
import { useWindowsStore } from '~/stores/windows'

/**
 * Public facade for applications and shell components.
 *
 * Apps should mostly talk to the desktop through `useDesktop()` (launching
 * other apps) and `useWindowContext()` (controlling their own window). The
 * facade keeps those two surfaces stable even if the underlying stores are
 * reorganised.
 */
export function useDesktop() {
  const { apps, getApp, registerApp, hasApp } = useAppRegistry()
  const windows = useWindowsStore()
  const settings = useSettingsStore()

  return {
    apps,
    getApp,
    registerApp,
    hasApp,
    windows,
    settings,

    openApp: windows.open,
    closeWindow: windows.close,
    focusWindow: windows.focus,
    findWindow: windows.findWindow,

    minimizeAll: windows.minimizeAll,
    arrangeWindows: windows.arrangeWindows,
    registerCommand: windows.registerCommand,
    installPlugin: usePlatformStore().installPlugin,
    on: windows.onDesktopEvent,
  }
}
