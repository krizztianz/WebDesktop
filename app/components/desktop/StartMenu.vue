<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { Monitor, Moon, Search, Settings, Sun, X } from '@lucide/vue'
import { DESK_VERSION } from '~/core/constants'
import type { DesktopAppDefinition } from '~/core/types'
import { useSettingsStore } from '~/stores/settings'
import { useWindowsStore } from '~/stores/windows'
import AppIcon from './AppIcon.vue'
import BrandMark from './BrandMark.vue'

const props = defineProps<{
  open: boolean
  apps: DesktopAppDefinition[]
}>()

const emit = defineEmits<{
  close: []
  'open-app': [appId: string]
}>()

const settings = useSettingsStore()
const windows = useWindowsStore()

const query = ref('')
const searchRef = ref<HTMLInputElement | null>(null)
const gridRef = ref<HTMLElement | null>(null)

const filteredApps = computed(() => {
  const term = query.value.trim().toLowerCase()
  if (!term) return props.apps

  return props.apps.filter((app) => {
    const haystack = [
      app.name,
      app.description ?? '',
      app.id,
      ...(app.keywords ?? []),
    ]
      .join(' ')
      .toLowerCase()

    return haystack.includes(term)
  })
})

const runningAppIds = computed(
  () => new Set(windows.windows.map((win) => win.appId)),
)

const themeIcon = computed(() => {
  if (settings.theme === 'light') return Moon
  if (settings.theme === 'system') return Monitor
  return Sun
})

const themeLabel = computed(() =>
  settings.theme === 'light'
    ? 'Switch to dark theme'
    : 'Switch to light theme',
)

watch(
  () => props.open,
  async (open) => {
    if (!open) return
    query.value = ''
    await nextTick()
    searchRef.value?.focus()
  },
)

function launch(appId: string): void {
  emit('open-app', appId)
  emit('close')
}

function openSettings(): void {
  launch('settings')
}

function openFirstResult(): void {
  const first = filteredApps.value[0]
  if (first) launch(first.id)
}

function focusFirstApp(): void {
  gridRef.value?.querySelector<HTMLButtonElement>('button')?.focus()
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
  <Teleport to="body">
    <Transition name="start-pop">
      <div v-if="open" class="start-layer">
        <div class="start-backdrop" @pointerdown="emit('close')" />

        <section
          class="start-menu"
          role="dialog"
          aria-label="Start menu"
          @pointerdown.stop
          @keydown.esc.prevent="emit('close')"
        >
          <header class="start-header">
            <div class="start-identity">
              <BrandMark :size="36" />
              <div class="start-identity__text">
                <strong>WebDesk</strong>
                <span>Local workspace</span>
              </div>
            </div>
            <button
              type="button"
              class="start-close"
              aria-label="Close start menu"
              title="Close"
              @click="emit('close')"
            >
              <X :size="15" />
            </button>
          </header>

          <label class="start-search">
            <Search :size="16" />
            <input
              ref="searchRef"
              v-model="query"
              type="search"
              placeholder="Search apps…"
              autocomplete="off"
              spellcheck="false"
              @keydown.enter.prevent="openFirstResult"
              @keydown.down.prevent="focusFirstApp"
            />
            <kbd class="ui-kbd">Esc</kbd>
          </label>

          <div class="start-body">
            <div class="start-section-head">
              <span>{{ query ? 'Search results' : 'Applications' }}</span>
              <span class="start-count">{{ filteredApps.length }}</span>
            </div>

            <div v-if="filteredApps.length" ref="gridRef" class="start-grid">
              <button
                v-for="app in filteredApps"
                :key="app.id"
                type="button"
                class="start-app"
                :title="app.description ?? app.name"
                @click="launch(app.id)"
              >
                <span class="start-app__tile">
                  <AppIcon
                    :name="app.icon.name"
                    :accent="app.icon.accent"
                    :size="44"
                  />
                  <span
                    v-if="runningAppIds.has(app.id)"
                    class="start-app__running"
                    aria-label="Running"
                  />
                </span>
                <span class="start-app__name">{{ app.name }}</span>
              </button>
            </div>

            <div v-else class="start-empty">
              <Search :size="22" />
              <p>No apps match “{{ query }}”</p>
              <button type="button" class="ui-button" @click="query = ''">
                Clear search
              </button>
            </div>
          </div>

          <footer class="start-footer">
            <div class="start-user">
              <span class="start-avatar">G</span>
              <span class="start-user__name">Guest</span>
              <span class="start-version">v{{ DESK_VERSION }}</span>
            </div>

            <div class="start-actions">
              <button
                type="button"
                class="start-action"
                :title="themeLabel"
                :aria-label="themeLabel"
                @click="toggleTheme"
              >
                <component :is="themeIcon" :size="16" />
              </button>
              <button
                type="button"
                class="start-action"
                title="Desktop settings"
                aria-label="Desktop settings"
                @click="openSettings"
              >
                <Settings :size="16" />
              </button>
            </div>
          </footer>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.start-layer {
  position: fixed;
  inset: 0;
  z-index: 2000;
  pointer-events: none;
}

.start-backdrop {
  position: absolute;
  inset: 0 0 var(--taskbar-h) 0;
  background: rgba(2, 5, 12, 0.18);
  pointer-events: auto;
}

html[data-theme='light'] .start-backdrop {
  background: rgba(15, 23, 42, 0.08);
}

.start-menu {
  position: absolute;
  bottom: calc(var(--taskbar-h) + 10px);
  left: 12px;
  display: flex;
  flex-direction: column;
  width: min(560px, calc(100vw - 24px));
  max-height: min(620px, calc(100dvh - var(--taskbar-h) - 26px));
  overflow: hidden;
  border: 1px solid var(--border-strong);
  border-radius: 20px;
  background: color-mix(in srgb, var(--surface-solid) 90%, transparent);
  box-shadow: var(--shadow-panel);
  backdrop-filter: blur(36px) saturate(1.5);
  -webkit-backdrop-filter: blur(36px) saturate(1.5);
  pointer-events: auto;
  transform-origin: bottom left;
  animation: start-enter 0.2s var(--ease-out) both;
}

.start-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 18px 12px;
}

.start-identity {
  display: flex;
  align-items: center;
  gap: 11px;
}

.start-identity__text {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
}

.start-identity__text strong {
  font-size: 14px;
  font-weight: 650;
  letter-spacing: 0.01em;
}

.start-identity__text span {
  color: var(--text-muted);
  font-size: 11px;
}

.start-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  color: var(--text-muted);
  transition:
    background 0.14s ease,
    color 0.14s ease;
}

.start-close:hover {
  background: var(--surface-hover);
  color: var(--text);
}

.start-search {
  display: flex;
  align-items: center;
  gap: 9px;
  margin: 0 16px 12px;
  padding: 0 11px;
  border: 1px solid var(--border);
  border-radius: 11px;
  background: var(--field-bg);
  color: var(--text-muted);
  transition:
    border-color 0.16s ease,
    box-shadow 0.16s ease;
}

.start-search:focus-within {
  border-color: var(--accent-line);
  box-shadow: 0 0 0 3px var(--accent-soft);
}

.start-search input {
  flex: 1;
  min-width: 0;
  height: 38px;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--text);
  font-size: 13px;
}

.start-search input::placeholder {
  color: var(--text-faint);
}

.start-search input::-webkit-search-cancel-button {
  display: none;
}

.start-body {
  flex: 1;
  min-height: 160px;
  overflow: auto;
  padding: 0 12px 4px;
}

.start-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 6px 8px;
  color: var(--text-faint);
  font-size: 10.5px;
  font-weight: 650;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.start-count {
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--surface-raised);
  font-size: 9.5px;
  letter-spacing: 0.04em;
}

.start-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;
  padding-bottom: 8px;
}

.start-app {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  padding: 12px 6px 10px;
  border: 1px solid transparent;
  border-radius: 12px;
  color: var(--text-soft);
  text-align: center;
  transition:
    background 0.15s ease,
    border-color 0.15s ease,
    transform 0.15s var(--ease-out);
}

.start-app:hover,
.start-app:focus-visible {
  outline: none;
  border-color: var(--border);
  background: var(--surface-hover);
  color: var(--text);
}

.start-app:active {
  transform: scale(0.97);
}

.start-app__tile {
  position: relative;
}

.start-app__running {
  position: absolute;
  right: -3px;
  bottom: -3px;
  width: 10px;
  height: 10px;
  border: 2px solid var(--surface-solid);
  border-radius: 50%;
  background: var(--accent);
}

.start-app__name {
  max-width: 100%;
  overflow: hidden;
  font-size: 11.5px;
  font-weight: 550;
  line-height: 1.25;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.start-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 180px;
  padding: 20px;
  color: var(--text-muted);
  text-align: center;
}

.start-empty p {
  margin: 0;
  font-size: 12.5px;
}

.start-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 16px;
  border-top: 1px solid var(--divider);
  background: color-mix(in srgb, var(--surface-raised) 55%, transparent);
}

.start-user {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.start-avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: linear-gradient(
    145deg,
    color-mix(in srgb, var(--accent) 82%, #fff 18%),
    color-mix(in srgb, var(--accent) 55%, #0b1020 45%)
  );
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35);
}

.start-user__name {
  font-size: 12px;
  font-weight: 550;
}

.start-version {
  color: var(--text-faint);
  font-size: 10px;
}

.start-actions {
  display: flex;
  gap: 2px;
}

.start-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 9px;
  color: var(--text-muted);
  transition:
    background 0.14s ease,
    color 0.14s ease;
}

.start-action:hover {
  background: var(--surface-hover);
  color: var(--text);
}

@keyframes start-enter {
  from {
    opacity: 0;
    transform: translateY(10px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@media (max-width: 560px) {
  .start-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .start-menu {
    left: 8px;
    width: calc(100vw - 16px);
  }
}
</style>
