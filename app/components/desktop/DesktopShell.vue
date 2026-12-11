<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { DesktopMenuItem } from '~/core/types'
import { useDesktop } from '~/composables/useDesktop'
import { useDesktopAppearance } from '~/composables/useDesktopAppearance'
import { useDesktopCommands } from '~/composables/useDesktopCommands'
import { useDesktopSession } from '~/composables/useDesktopSession'
import { useNotesStore } from '~/stores/notes'
import CommandPalette from '~/components/desktop/CommandPalette.vue'
import ContextMenu from '~/components/desktop/ContextMenu.vue'
import DesktopSurface from '~/components/desktop/DesktopSurface.vue'
import Taskbar from '~/components/desktop/Taskbar.vue'
import DesktopServices from '~/components/desktop/DesktopServices.vue'
import WindowLayer from '~/components/desktop/WindowLayer.vue'

interface ShellContext {
  x: number
  y: number
  appId: string | null
  items: DesktopMenuItem[]
}

const desktop = useDesktop()
const windows = desktop.windows
const notes = useNotesStore()
const { commands } = useDesktopCommands()

useDesktopAppearance()
useDesktopSession()

const selectedAppId = ref<string | null>(null)
const paletteOpen = ref(false)
const contextMenu = ref<ShellContext | null>(null)

const desktopApps = computed(() =>
  desktop.apps.value.filter((app) => app.showOnDesktop),
)

const launcherApps = computed(() =>
  desktop.apps.value.filter((app) => app.showInLauncher !== false),
)

function launchApp(appId: string): void {
  desktop.openApp(appId)
  selectedAppId.value = null
  contextMenu.value = null
}

function selectApp(appId: string | null): void {
  selectedAppId.value = appId
}

function desktopMenuItems(): DesktopMenuItem[] {
  const visible = windows.hasVisibleWindows

  return [
    { id: 'new-note', label: 'New note', icon: 'sticky-note' },
    { id: 'open-terminal', label: 'Open Terminal', icon: 'square-terminal' },
    {
      id: 'arrange',
      label: 'Arrange windows',
      icon: 'layout-grid',
      separatorBefore: true,
      disabled: !visible,
    },
    {
      id: 'minimize-all',
      label: 'Show desktop',
      icon: 'minus',
      disabled: !visible,
    },
    {
      id: 'palette',
      label: 'Command palette…',
      icon: 'search',
      shortcut: 'Ctrl K',
      separatorBefore: true,
    },
    { id: 'settings', label: 'Desktop settings', icon: 'settings' },
    { id: 'about', label: 'About WebDesk', icon: 'info' },
  ]
}

function appMenuItems(appId: string): DesktopMenuItem[] {
  const app = desktop.getApp(appId)

  return [
    { id: 'open', label: 'Open', icon: app?.icon.name ?? 'app-window' },
    {
      id: 'open-new',
      label: 'Open new window',
      icon: 'app-window',
      disabled: app?.singleton ?? false,
    },
    {
      id: 'palette',
      label: 'Command palette…',
      icon: 'search',
      shortcut: 'Ctrl K',
      separatorBefore: true,
    },
    { id: 'settings', label: 'Desktop settings', icon: 'settings' },
  ]
}

function openContextMenu(event: MouseEvent, appId: string | null): void {
  selectedAppId.value = appId
  contextMenu.value = {
    x: event.clientX,
    y: event.clientY,
    appId,
    items: appId ? appMenuItems(appId) : desktopMenuItems(),
  }
}

function onMenuSelect(id: string): void {
  const context = contextMenu.value
  contextMenu.value = null

  switch (id) {
    case 'open':
      if (context?.appId) launchApp(context.appId)
      break
    case 'open-new':
      if (context?.appId) {
        desktop.openApp(context.appId, {}, { singleton: false })
      }
      break
    case 'new-note': {
      const noteId = notes.createNote('')
      desktop.openApp('notes', { noteId })
      break
    }
    case 'open-terminal':
      desktop.openApp('terminal')
      break
    case 'arrange':
      windows.arrangeWindows()
      break
    case 'minimize-all':
      windows.minimizeAll()
      break
    case 'palette':
      paletteOpen.value = true
      break
    case 'settings':
      desktop.openApp('settings')
      break
    case 'about':
      desktop.openApp('welcome')
      break
  }
}

function onKeydown(event: KeyboardEvent): void {
  const key = event.key.toLowerCase()

  if ((event.ctrlKey || event.metaKey) && key === 'k') {
    event.preventDefault()
    paletteOpen.value = !paletteOpen.value
    return
  }

  if (event.key === 'Escape') {
    contextMenu.value = null
    paletteOpen.value = false
    selectedAppId.value = null
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div class="desktop-root">
    <DesktopSurface
      :apps="desktopApps"
      :selected-id="selectedAppId"
      @open="launchApp"
      @select="selectApp"
      @contextmenu="openContextMenu"
    />

    <WindowLayer />
    <DesktopServices />

    <Taskbar
      :apps="launcherApps"
      :palette-open="paletteOpen"
      @open-app="launchApp"
      @open-palette="paletteOpen = true"
    />

    <CommandPalette v-model:open="paletteOpen" :commands="commands" />

    <ContextMenu
      v-if="contextMenu"
      :x="contextMenu.x"
      :y="contextMenu.y"
      :items="contextMenu.items"
      @select="onMenuSelect"
      @close="contextMenu = null"
    />
  </div>
</template>

<style scoped>
.desktop-root {
  position: relative;
  width: 100%;
  height: 100dvh;
  overflow: hidden;
  background: var(--bg);
}
</style>
