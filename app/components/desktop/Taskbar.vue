<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  Command,
  Monitor,
  Moon,
  Search,
  Sun,
} from '@lucide/vue'
import type { DesktopAppDefinition } from '~/core/types'
import { getApp } from '~/core/registry'
import { useSettingsStore } from '~/stores/settings'
import { useWindowsStore } from '~/stores/windows'
import AppIcon from './AppIcon.vue'
import BrandMark from './BrandMark.vue'
import StartMenu from './StartMenu.vue'
import TrayClock from './TrayClock.vue'

const props = defineProps<{
  apps: DesktopAppDefinition[]
  paletteOpen: boolean
}>()

const emit = defineEmits<{
  'open-app': [appId: string]
  'open-palette': []
}>()

const windows = useWindowsStore()
const settings = useSettingsStore()

const startOpen = ref(false)

const launcherApps = computed(() =>
  props.apps.filter((app) => app.showInLauncher !== false),
)

const themeIcon = computed(() => {
  if (settings.theme === 'light') return Moon
  if (settings.theme === 'system') return Monitor
  return Sun
})

const themeLabel = computed(() =>
  settings.theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme',
)

watch(
  () => props.paletteOpen,
  (open) => {
    if (open) startOpen.value = false
  },
)

function toggleStart(): void {
  startOpen.value = !startOpen.value
}

function launch(appId: string): void {
  startOpen.value = false
  emit('open-app', appId)
}

function onWindowClick(id: string): void {
  const win = windows.findWindow(id)
  if (!win) return

  if (win.state === 'minimized') {
    windows.activate(id)
  } else if (windows.activeId === id) {
    windows.minimize(id)
  } else {
    windows.focus(id)
  }
}

function appForWindow(appId: string): DesktopAppDefinition | undefined {
  return getApp(appId)
}

function toggleTheme(): void {
  const current =
    typeof document !== 'undefined' &&
    document.documentElement.dataset.theme === 'light'
      ? 'light'
      : 'dark'

  settings.theme = current === 'light' ? 'dark' : 'light'
}
</script>

<template>
  <footer class="taskbar" aria-label="Taskbar">
    <div class="taskbar__start">
      <button
        type="button"
        class="start-button"
        :class="{ 'is-open': startOpen }"
        :aria-expanded="startOpen"
        aria-label="Open start menu"
        @click="toggleStart"
      >
        <BrandMark :size="27" />
        <span class="start-button__label">Start</span>
      </button>
    </div>

    <div class="taskbar__windows" role="tablist" aria-label="Open windows">
      <button
        v-for="win in windows.taskbarWindows"
        :key="win.id"
        type="button"
        class="taskbar-window"
        :class="{
          'is-active': windows.activeId === win.id,
          'is-minimized': win.state === 'minimized',
        }"
        role="tab"
        :aria-selected="windows.activeId === win.id"
        :title="`${win.title}${win.state === 'minimized' ? ' (minimized)' : ''}`"
        @click="onWindowClick(win.id)"
      >
        <AppIcon
          :name="appForWindow(win.appId)?.icon.name"
          :accent="appForWindow(win.appId)?.icon.accent"
          :size="20"
        />
        <span class="taskbar-window__label">{{ win.title }}</span>
        <span class="taskbar-window__indicator" />
      </button>

      <span v-if="!windows.taskbarWindows.length" class="taskbar-empty">
        <Command :size="13" />
        Press
        <kbd class="ui-kbd">Ctrl K</kbd>
        to launch an app
      </span>
    </div>

    <div class="taskbar__tray">
      <button
        type="button"
        class="tray-button tray-search"
        title="Search apps (Ctrl+K)"
        aria-label="Open command palette"
        @click="emit('open-palette')"
      >
        <Search :size="15" />
        <span class="tray-search__label">Search</span>
        <kbd class="tray-kbd">Ctrl K</kbd>
      </button>

      <button
        type="button"
        class="tray-button tray-icon"
        :title="themeLabel"
        :aria-label="themeLabel"
        @click="toggleTheme"
      >
        <component :is="themeIcon" :size="16" />
      </button>

      <TrayClock @opened="startOpen = false" />
    </div>
  </footer>

  <StartMenu
    :open="startOpen"
    :apps="launcherApps"
    @close="startOpen = false"
    @open-app="launch"
  />
</template>

<style scoped>
.taskbar {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  gap: 10px;
  height: var(--taskbar-h);
  padding: 0 10px;
  border-top: 1px solid var(--border);
  background: var(--taskbar-bg);
  box-shadow: 0 -16px 50px -28px rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(34px) saturate(1.5);
  -webkit-backdrop-filter: blur(34px) saturate(1.5);
  animation: taskbar-rise 0.5s var(--ease-out) both;
}

.taskbar::before {
  content: '';
  position: absolute;
  top: 0;
  right: 10%;
  left: 10%;
  height: 1px;
  background: linear-gradient(
    90deg,
    transparent,
    var(--glass-highlight),
    transparent
  );
  pointer-events: none;
}

.taskbar__start {
  display: flex;
  align-items: center;
  flex: none;
}

.start-button {
  display: flex;
  align-items: center;
  gap: 9px;
  height: 42px;
  padding: 0 13px 0 8px;
  border: 1px solid transparent;
  border-radius: 11px;
  color: var(--text-soft);
  transition:
    background 0.16s ease,
    border-color 0.16s ease,
    color 0.16s ease;
}

.start-button:hover,
.start-button.is-open {
  border-color: var(--border);
  background: var(--surface-hover);
  color: var(--text);
}

.start-button.is-open {
  border-color: var(--accent-line);
  background: var(--accent-soft);
}

.start-button__label {
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.01em;
}

.taskbar__windows {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: 1;
  min-width: 0;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
}

.taskbar__windows::-webkit-scrollbar {
  display: none;
}

.taskbar-window {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 0 1 200px;
  min-width: 42px;
  height: 40px;
  padding: 0 11px 0 8px;
  border: 1px solid transparent;
  border-radius: 10px;
  color: var(--text-muted);
  transition:
    background 0.15s ease,
    border-color 0.15s ease,
    color 0.15s ease;
}

.taskbar-window:hover {
  background: var(--surface-hover);
  color: var(--text-soft);
}

.taskbar-window.is-active {
  border-color: var(--border);
  background: var(--surface-raised);
  color: var(--text);
}

.taskbar-window.is-minimized {
  opacity: 0.66;
}

.taskbar-window__label {
  overflow: hidden;
  font-size: 11.5px;
  font-weight: 550;
  letter-spacing: 0.005em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.taskbar-window__indicator {
  position: absolute;
  bottom: 4px;
  left: 50%;
  width: 16px;
  height: 2px;
  border-radius: 2px;
  background: var(--accent);
  opacity: 0;
  transform: translateX(-50%) scaleX(0.4);
  transition:
    opacity 0.16s ease,
    transform 0.2s var(--ease-out);
}

.taskbar-window.is-active .taskbar-window__indicator {
  opacity: 1;
  transform: translateX(-50%) scaleX(1);
}

.taskbar-empty {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 0 12px;
  color: var(--text-faint);
  font-size: 11px;
  white-space: nowrap;
}

.taskbar__tray {
  display: flex;
  align-items: center;
  gap: 2px;
  flex: none;
}

.tray-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  height: 36px;
  padding: 0 9px;
  border-radius: 9px;
  color: var(--text-muted);
  transition:
    background 0.14s ease,
    color 0.14s ease;
}

.tray-button:hover {
  background: var(--surface-hover);
  color: var(--text);
}

.tray-icon {
  width: 36px;
  padding: 0;
}

.tray-search {
  width: auto;
}

.tray-search__label {
  font-size: 11.5px;
  font-weight: 550;
}

.tray-kbd {
  display: inline-flex;
  align-items: center;
  height: 19px;
  padding: 0 5px;
  border: 1px solid var(--border);
  border-radius: 5px;
  color: var(--text-faint);
  font-family: var(--font-sans);
  font-size: 9.5px;
  font-weight: 600;
  letter-spacing: 0.02em;
}

@keyframes taskbar-rise {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (max-width: 1180px) {
  .tray-kbd {
    display: none;
  }

  .taskbar-window {
    flex-basis: 168px;
  }
}

@media (max-width: 900px) {
  .taskbar-window__label {
    display: none;
  }

  .taskbar-window {
    flex: none;
    width: 42px;
    padding: 0;
    justify-content: center;
  }

  .taskbar-window__indicator {
    width: 12px;
  }

  .tray-search__label,
  .start-button__label {
    display: none;
  }

  .tray-search {
    width: 36px;
    padding: 0;
  }

  .start-button {
    padding: 0 7px;
  }
}

@media (max-width: 640px) {
  .taskbar-empty {
    display: none;
  }

  .taskbar {
    gap: 6px;
    padding: 0 6px;
  }

  .taskbar-window {
    width: 38px;
  }
}
</style>
