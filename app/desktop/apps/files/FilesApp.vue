<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  ArrowLeft,
  ChevronRight,
  Search,
} from '@lucide/vue'
import { resolveAppIcon } from '~/core/icons'
import { useDesktop } from '~/composables/useDesktop'
import { useWindowContext } from '~/composables/useWindowContext'
import AppIcon from '~/components/desktop/AppIcon.vue'

interface FsItem {
  id: string
  name: string
  kind: 'folder' | 'file' | 'app'
  icon: string
  description?: string
  appId?: string
  props?: Record<string, unknown>
  children?: FsItem[]
}

const desktop = useDesktop()
const win = useWindowContext()

const tree = computed<FsItem>(() => {
  const appItems: FsItem[] = desktop.apps.value
    .filter((app) => app.showInLauncher !== false)
    .map((app) => ({
      id: `app-${app.id}`,
      name: app.name,
      kind: 'app',
      icon: app.icon.name,
      description: app.description,
      appId: app.id,
    }))

  return {
    id: 'home',
    name: 'Home',
    kind: 'folder',
    icon: 'home',
    description: 'Demo workspace',
    children: [
      {
        id: 'documents',
        name: 'Documents',
        kind: 'folder',
        icon: 'folder',
        children: [
          {
            id: 'file-getting-started',
            name: 'getting-started.md',
            kind: 'file',
            icon: 'file-text',
            description: 'An introduction to WebDesk',
            appId: 'welcome',
          },
          {
            id: 'file-shortcuts',
            name: 'keyboard-shortcuts.txt',
            kind: 'file',
            icon: 'file-text',
            description: 'A note with useful shortcuts',
            appId: 'notes',
            props: { noteId: 'note-welcome' },
          },
          {
            id: 'file-ideas',
            name: 'ideas.md',
            kind: 'file',
            icon: 'file-text',
            description: 'Roadmap ideas kept in Notes',
            appId: 'notes',
            props: { noteId: 'note-ideas' },
          },
        ],
      },
      {
        id: 'applications',
        name: 'Applications',
        kind: 'folder',
        icon: 'app-window',
        children: appItems,
      },
      {
        id: 'system',
        name: 'System',
        kind: 'folder',
        icon: 'hard-drive',
        children: [
          {
            id: 'file-about',
            name: 'about.txt',
            kind: 'file',
            icon: 'info',
            description: 'About this desktop',
            appId: 'welcome',
          },
          {
            id: 'system-settings',
            name: 'settings.app',
            kind: 'app',
            icon: 'settings',
            description: 'Desktop preferences',
            appId: 'settings',
          },
          {
            id: 'system-terminal',
            name: 'terminal.app',
            kind: 'app',
            icon: 'square-terminal',
            description: 'A command-driven shell',
            appId: 'terminal',
          },
        ],
      },
    ],
  }
})

const path = ref<string[]>(['home'])
const search = ref('')
const selectedId = ref<string | null>(null)

function findNode(node: FsItem, id: string): FsItem | undefined {
  if (node.id === id) return node

  for (const child of node.children ?? []) {
    const match = findNode(child, id)
    if (match) return match
  }

  return undefined
}

function findPath(
  node: FsItem,
  id: string,
  trail: FsItem[] = [],
): FsItem[] | null {
  if (node.id === id) return [...trail, node]

  for (const child of node.children ?? []) {
    const match = findPath(child, id, [...trail, node])
    if (match) return match
  }

  return null
}

const pathNodes = computed<FsItem[]>(() =>
  path.value
    .map((id) => findNode(tree.value, id))
    .filter((node): node is FsItem => Boolean(node)),
)

const currentFolder = computed<FsItem>(
  () => pathNodes.value.at(-1) ?? tree.value,
)

const items = computed<FsItem[]>(() => {
  const term = search.value.trim().toLowerCase()
  const children = currentFolder.value.children ?? []

  const filtered = term
    ? children.filter((item) => item.name.toLowerCase().includes(term))
    : children

  return [...filtered].sort((a, b) => {
    const folderRank = Number(a.kind !== 'folder') - Number(b.kind !== 'folder')
    return folderRank || a.name.localeCompare(b.name)
  })
})

const selectedItem = computed(() =>
  items.value.find((item) => item.id === selectedId.value),
)

const quickLinks = computed(() => {
  const root = tree.value
  const home = root
  const documents = root.children?.find((child) => child.id === 'documents')
  const applications = root.children?.find(
    (child) => child.id === 'applications',
  )
  const system = root.children?.find((child) => child.id === 'system')

  return [home, documents, applications, system].filter(
    (node): node is FsItem => Boolean(node),
  )
})

watch(
  currentFolder,
  (folder) => {
    win.setTitle(folder.id === 'home' ? 'Files' : `Files — ${folder.name}`)
  },
  { immediate: true },
)

function navigate(id: string): void {
  const trail = findPath(tree.value, id)
  if (!trail) return

  path.value = trail.map((node) => node.id)
  selectedId.value = null
  search.value = ''
}

function goUp(): void {
  if (path.value.length <= 1) return
  path.value = path.value.slice(0, -1)
  selectedId.value = null
  search.value = ''
}

function openItem(item: FsItem): void {
  if (item.kind === 'folder') {
    navigate(item.id)
    return
  }

  if (item.appId) {
    desktop.openApp(item.appId, item.props ?? {})
  }
}

function itemMeta(item: FsItem): string {
  if (item.kind === 'folder') {
    const count = item.children?.length ?? 0
    return `${count} ${count === 1 ? 'item' : 'items'}`
  }

  return item.kind === 'app' ? 'Application' : 'File'
}

function itemColor(item: FsItem): string {
  if (item.kind === 'folder') return '#f0b429'
  if (item.kind === 'app') return '#8b7bff'
  return '#7dd3fc'
}

function appIconFor(item: FsItem) {
  return desktop.getApp(item.appId ?? '')?.icon
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Enter' && selectedItem.value) {
    event.preventDefault()
    openItem(selectedItem.value)
  }
  if (event.key === 'Backspace' && !search.value) {
    event.preventDefault()
    goUp()
  }
}
</script>

<template>
  <div class="app-root files" @keydown="onKeydown">
    <header class="files-toolbar">
      <button
        type="button"
        class="ui-button ui-icon-button files-back"
        :disabled="path.length <= 1"
        aria-label="Go to parent folder"
        title="Back"
        @click="goUp"
      >
        <ArrowLeft :size="15" />
      </button>

      <nav class="files-breadcrumb" aria-label="Breadcrumb">
        <template v-for="(node, index) in pathNodes" :key="node.id">
          <ChevronRight
            v-if="index > 0"
            :size="12"
            class="files-breadcrumb__sep"
            aria-hidden="true"
          />
          <button
            type="button"
            class="files-breadcrumb__item"
            :class="{ 'is-current': index === pathNodes.length - 1 }"
            :aria-current="index === pathNodes.length - 1 ? 'page' : undefined"
            @click="navigate(node.id)"
          >
            {{ node.name }}
          </button>
        </template>
      </nav>

      <label class="files-search">
        <Search :size="14" />
        <input
          v-model="search"
          type="search"
          placeholder="Filter this folder…"
          autocomplete="off"
          spellcheck="false"
        />
      </label>
    </header>

    <div class="files-body">
      <aside class="files-sidebar">
        <span class="files-sidebar__label">Quick access</span>

        <button
          v-for="link in quickLinks"
          :key="link.id"
          type="button"
          class="files-link"
          :class="{ 'is-active': currentFolder.id === link.id }"
          @click="navigate(link.id)"
        >
          <component :is="resolveAppIcon(link.icon)" :size="15" :stroke-width="1.8" />
          <span>{{ link.name }}</span>
        </button>

        <div class="files-sidebar__card">
          <span class="files-sidebar__card-title">Demo workspace</span>
          <p>
            This file tree is generated from data, and application entries are
            pulled straight from the registry.
          </p>
          <span class="files-sidebar__badge">{{ desktop.apps.value.length }} apps</span>
        </div>
      </aside>

      <section class="files-main">
        <header class="files-heading">
          <div>
            <h2>{{ currentFolder.name }}</h2>
            <span>
              {{ currentFolder.description ?? `${items.length} items` }}
            </span>
          </div>
          <span class="files-heading__count">{{ items.length }}</span>
        </header>

        <div class="files-grid">
          <button
            v-for="item in items"
            :key="item.id"
            type="button"
            class="fs-item"
            :class="{ 'is-selected': selectedId === item.id }"
            @click="selectedId = item.id"
            @dblclick="openItem(item)"
            @keydown.enter.prevent="openItem(item)"
          >
            <span class="fs-item__icon">
              <AppIcon
                v-if="item.kind === 'app' && appIconFor(item)"
                :name="appIconFor(item)?.name"
                :accent="appIconFor(item)?.accent"
                :size="44"
              />
              <span
                v-else
                class="fs-item__glyph"
                :style="{ '--fs-color': itemColor(item) }"
              >
                <component
                  :is="resolveAppIcon(item.icon)"
                  :size="22"
                  :stroke-width="1.6"
                />
              </span>
            </span>
            <span class="fs-item__name">{{ item.name }}</span>
            <span class="fs-item__meta">{{ itemMeta(item) }}</span>
          </button>
        </div>

        <div v-if="!items.length" class="app-empty">
          <Search :size="24" />
          <p>{{ search ? 'Nothing matches that filter.' : 'This folder is empty.' }}</p>
          <button v-if="search" type="button" class="ui-button" @click="search = ''">
            Clear filter
          </button>
        </div>

        <footer class="files-status">
          <span>{{ items.length }} items</span>
          <span v-if="selectedItem" class="files-status__selected">
            {{ selectedItem.name }}
            <span class="app-faint">{{ itemMeta(selectedItem) }}</span>
          </span>
          <span v-else class="app-faint">Double-click an item to open it</span>
          <button
            v-if="selectedItem"
            type="button"
            class="ui-button files-open"
            @click="openItem(selectedItem)"
          >
            Open
          </button>
        </footer>
      </section>
    </div>
  </div>
</template>

<style scoped>
.files {
  background: var(--surface-solid);
}

.files-toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: none;
  min-height: 48px;
  padding: 7px 10px;
  border-bottom: 1px solid var(--divider);
  background: color-mix(in srgb, var(--surface-raised) 45%, transparent);
}

.files-back {
  flex: none;
}

.files-back:disabled {
  cursor: default;
  opacity: 0.35;
}

.files-breadcrumb {
  display: flex;
  align-items: center;
  gap: 1px;
  flex: 1;
  min-width: 0;
  overflow: hidden;
}

.files-breadcrumb__sep {
  flex: none;
  color: var(--text-faint);
  opacity: 0.7;
}

.files-breadcrumb__item {
  max-width: 140px;
  overflow: hidden;
  padding: 4px 6px;
  border-radius: 6px;
  color: var(--text-muted);
  font-size: 11.5px;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.files-breadcrumb__item:hover {
  background: var(--surface-hover);
  color: var(--text);
}

.files-breadcrumb__item.is-current {
  color: var(--text);
  font-weight: 600;
}

.files-search {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: none;
  width: 180px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--field-bg);
  color: var(--text-faint);
}

.files-search:focus-within {
  border-color: var(--accent-line);
}

.files-search input {
  flex: 1;
  min-width: 0;
  height: 29px;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--text);
  font-size: 10.5px;
}

.files-search input::placeholder {
  color: var(--text-faint);
}

.files-search input::-webkit-search-cancel-button {
  display: none;
}

.files-body {
  display: flex;
  flex: 1;
  min-height: 0;
}

.files-sidebar {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: none;
  width: 184px;
  padding: 12px 8px;
  border-right: 1px solid var(--divider);
  background: color-mix(in srgb, var(--surface-raised) 35%, transparent);
}

.files-sidebar__label {
  padding: 0 8px 6px;
  color: var(--text-faint);
  font-size: 9px;
  font-weight: 650;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.files-link {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 7px 8px;
  border-radius: 8px;
  color: var(--text-muted);
  font-size: 11px;
  font-weight: 500;
  text-align: left;
  transition:
    background 0.13s ease,
    color 0.13s ease;
}

.files-link:hover {
  background: var(--surface-hover);
  color: var(--text);
}

.files-link.is-active {
  background: var(--accent-soft);
  color: var(--text);
}

.files-link.is-active svg {
  color: var(--accent);
}

.files-sidebar__card {
  margin: auto 4px 0;
  padding: 10px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--surface-raised);
}

.files-sidebar__card-title {
  color: var(--text-soft);
  font-size: 10px;
  font-weight: 600;
}

.files-sidebar__card p {
  margin: 4px 0 8px;
  color: var(--text-faint);
  font-size: 9px;
  line-height: 1.5;
}

.files-sidebar__badge {
  display: inline-block;
  padding: 2px 6px;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 8.5px;
  font-weight: 650;
}

.files-main {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
  min-height: 0;
}

.files-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  flex: none;
  padding: 14px 18px 10px;
}

.files-heading h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 650;
  letter-spacing: -0.015em;
}

.files-heading span {
  color: var(--text-faint);
  font-size: 9.5px;
}

.files-heading__count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 24px;
  height: 22px;
  padding: 0 7px;
  border-radius: 999px;
  background: var(--surface-raised);
  color: var(--text-muted) !important;
  font-size: 9.5px !important;
  font-weight: 600;
}

.files-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(118px, 1fr));
  gap: 6px;
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 0 14px 14px;
  align-content: start;
}

.fs-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  min-width: 0;
  padding: 12px 8px 10px;
  border: 1px solid transparent;
  border-radius: 11px;
  color: var(--text-soft);
  text-align: center;
  transition:
    background 0.13s ease,
    border-color 0.13s ease;
}

.fs-item:hover {
  background: var(--surface-hover);
}

.fs-item.is-selected {
  border-color: color-mix(in srgb, var(--accent) 35%, transparent);
  background: var(--accent-soft);
}

.fs-item__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 46px;
}

.fs-item__glyph {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border: 1px solid color-mix(in srgb, var(--fs-color) 24%, transparent);
  border-radius: 12px;
  background: color-mix(in srgb, var(--fs-color) 14%, transparent);
  color: var(--fs-color);
}

.fs-item__name {
  display: -webkit-box;
  overflow: hidden;
  max-width: 100%;
  font-size: 10.5px;
  font-weight: 550;
  line-height: 1.3;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.fs-item__meta {
  color: var(--text-faint);
  font-size: 8.5px;
}

.files-status {
  display: flex;
  align-items: center;
  gap: 14px;
  flex: none;
  min-height: 36px;
  padding: 5px 14px;
  border-top: 1px solid var(--divider);
  color: var(--text-faint);
  font-size: 9.5px;
}

.files-status__selected {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  margin-left: auto;
  overflow: hidden;
  color: var(--text-muted);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.files-open {
  min-height: 26px;
  padding: 3px 9px;
  font-size: 10px;
}

@media (max-width: 700px) {
  .files-sidebar {
    width: 150px;
  }

  .files-search {
    width: 120px;
  }

  .files-heading {
    padding: 10px 12px 8px;
  }

  .files-grid {
    grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
    padding: 0 10px 10px;
  }
}

@media (max-width: 560px) {
  .files-sidebar {
    display: none;
  }
}
</style>
