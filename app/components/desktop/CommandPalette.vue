<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import {
  ArrowDown,
  ArrowUp,
  CornerDownLeft,
  Search,
} from '@lucide/vue'
import type { DesktopCommand } from '~/core/types'
import AppIcon from './AppIcon.vue'

const props = defineProps<{
  open: boolean
  commands: DesktopCommand[]
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
}>()

const query = ref('')
const activeIndex = ref(0)
const inputRef = ref<HTMLInputElement | null>(null)
const listRef = ref<HTMLElement | null>(null)

const filtered = computed(() => {
  const term = query.value.trim().toLowerCase()
  if (!term) return props.commands

  return props.commands.filter((command) => {
    const haystack = [
      command.label,
      command.description ?? '',
      command.group,
      ...(command.keywords ?? []),
    ]
      .join(' ')
      .toLowerCase()

    return haystack.includes(term)
  })
})

const groups = computed(() => {
  const map = new Map<string, DesktopCommand[]>()

  for (const command of filtered.value) {
    const bucket = map.get(command.group) ?? []
    bucket.push(command)
    map.set(command.group, bucket)
  }

  return [...map.entries()].map(([label, items]) => ({ label, items }))
})

const activeCommand = computed(() => filtered.value[activeIndex.value])

watch(
  () => props.open,
  async (open) => {
    if (!open) return

    query.value = ''
    activeIndex.value = 0
    await nextTick()
    inputRef.value?.focus()
  },
)

watch(
  () => query.value,
  () => {
    activeIndex.value = 0
  },
)

watch(
  () => filtered.value.length,
  (length) => {
    if (activeIndex.value >= length) activeIndex.value = 0
  },
)

watch(activeIndex, async () => {
  await nextTick()
  listRef.value
    ?.querySelector<HTMLElement>(`[data-command-index="${activeIndex.value}"]`)
    ?.scrollIntoView({ block: 'nearest' })
})

function close(): void {
  emit('update:open', false)
}

function run(command: DesktopCommand | undefined): void {
  if (!command) return
  emit('update:open', false)
  command.run()
}

function move(delta: number): void {
  const total = filtered.value.length
  if (!total) return
  activeIndex.value = (activeIndex.value + delta + total) % total
}

function onKeydown(event: KeyboardEvent): void {
  switch (event.key) {
    case 'ArrowDown':
      event.preventDefault()
      move(1)
      break
    case 'ArrowUp':
      event.preventDefault()
      move(-1)
      break
    case 'Enter':
      event.preventDefault()
      run(activeCommand.value)
      break
    case 'Escape':
      event.preventDefault()
      close()
      break
  }
}

function indexOf(command: DesktopCommand): number {
  return filtered.value.indexOf(command)
}
</script>

<template>
  <Teleport to="body">
    <Transition name="palette">
      <div v-if="open" class="palette-layer">
        <div class="palette-backdrop" @pointerdown="close" />

        <section
          class="palette-panel"
          role="dialog"
          aria-modal="true"
          aria-label="Command palette"
          @pointerdown.stop
        >
          <header class="palette-search">
            <Search :size="18" class="palette-search__icon" />
            <input
              ref="inputRef"
              v-model="query"
              type="text"
              role="combobox"
              aria-expanded="true"
              aria-controls="webdesk-command-list"
              :aria-activedescendant="
                activeCommand ? `webdesk-command-${activeCommand.id}` : undefined
              "
              placeholder="Search apps and actions…"
              autocomplete="off"
              spellcheck="false"
              @keydown="onKeydown"
            />
            <kbd class="ui-kbd">Esc</kbd>
          </header>

          <div
            id="webdesk-command-list"
            ref="listRef"
            class="palette-results"
            role="listbox"
            aria-label="Results"
          >
            <template v-for="group in groups" :key="group.label">
              <div class="palette-group-label">{{ group.label }}</div>

              <button
                v-for="command in group.items"
                :id="`webdesk-command-${command.id}`"
                :key="command.id"
                type="button"
                class="palette-command"
                :class="{ 'is-active': indexOf(command) === activeIndex }"
                :data-command-index="indexOf(command)"
                role="option"
                :aria-selected="indexOf(command) === activeIndex"
                @pointermove="activeIndex = indexOf(command)"
                @click="run(command)"
              >
                <AppIcon
                  :name="command.icon?.name"
                  :accent="command.icon?.accent"
                  :size="28"
                />
                <span class="palette-command__text">
                  <span class="palette-command__label">{{ command.label }}</span>
                  <span
                    v-if="command.description"
                    class="palette-command__description"
                  >
                    {{ command.description }}
                  </span>
                </span>
                <kbd v-if="command.shortcut" class="ui-kbd">
                  {{ command.shortcut }}
                </kbd>
                <CornerDownLeft
                  v-else-if="indexOf(command) === activeIndex"
                  :size="14"
                  class="palette-command__enter"
                />
              </button>
            </template>

            <div v-if="!filtered.length" class="palette-empty">
              <Search :size="22" />
              <p>No commands match “{{ query }}”</p>
              <span class="app-faint">Try an app name or an action.</span>
            </div>
          </div>

          <footer class="palette-footer">
            <span class="palette-hint">
              <kbd class="ui-kbd"><ArrowUp :size="11" /></kbd>
              <kbd class="ui-kbd"><ArrowDown :size="11" /></kbd>
              navigate
            </span>
            <span class="palette-hint">
              <kbd class="ui-kbd"><CornerDownLeft :size="11" /></kbd>
              open
            </span>
            <span class="palette-brand">WebDesk</span>
          </footer>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.palette-layer {
  position: fixed;
  inset: 0;
  z-index: 6000;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: clamp(28px, 10vh, 120px) 16px 16px;
}

.palette-backdrop {
  position: absolute;
  inset: 0;
  background: rgba(2, 4, 10, 0.5);
  backdrop-filter: blur(7px);
  -webkit-backdrop-filter: blur(7px);
}

html[data-theme='light'] .palette-backdrop {
  background: rgba(15, 23, 42, 0.25);
}

.palette-panel {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  width: min(620px, 100%);
  max-height: min(560px, calc(100dvh - 140px));
  overflow: hidden;
  border: 1px solid var(--border-strong);
  border-radius: 18px;
  background: color-mix(in srgb, var(--surface-solid) 93%, transparent);
  box-shadow:
    0 40px 120px -30px rgba(0, 0, 0, 0.85),
    0 0 0 1px rgba(255, 255, 255, 0.03);
  backdrop-filter: blur(40px) saturate(1.5);
  -webkit-backdrop-filter: blur(40px) saturate(1.5);
  animation: palette-enter 0.2s var(--ease-out) both;
}

.palette-search {
  display: flex;
  align-items: center;
  gap: 11px;
  flex: none;
  padding: 0 16px;
  height: 58px;
  border-bottom: 1px solid var(--divider);
}

.palette-search__icon {
  flex: none;
  color: var(--text-muted);
}

.palette-search input {
  flex: 1;
  min-width: 0;
  height: 100%;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--text);
  font-size: 15px;
  font-weight: 450;
}

.palette-search input::placeholder {
  color: var(--text-faint);
}

.palette-results {
  flex: 1;
  min-height: 120px;
  overflow: auto;
  padding: 8px;
}

.palette-group-label {
  padding: 9px 10px 5px;
  color: var(--text-faint);
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.palette-command {
  display: flex;
  align-items: center;
  gap: 11px;
  width: 100%;
  padding: 8px 10px;
  border-radius: 10px;
  color: var(--text-soft);
  text-align: left;
  transition:
    background 0.1s ease,
    color 0.1s ease;
}

.palette-command.is-active {
  background: var(--surface-hover);
  color: var(--text);
}

.palette-command__text {
  display: flex;
  flex-direction: column;
  gap: 1px;
  flex: 1;
  min-width: 0;
}

.palette-command__label {
  overflow: hidden;
  font-size: 12.5px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.palette-command__description {
  overflow: hidden;
  color: var(--text-muted);
  font-size: 10.5px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.palette-command__enter {
  flex: none;
  color: var(--text-faint);
}

.palette-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 42px 20px;
  color: var(--text-muted);
  text-align: center;
}

.palette-empty p {
  margin: 0;
  font-size: 12.5px;
}

.palette-footer {
  display: flex;
  align-items: center;
  gap: 16px;
  flex: none;
  padding: 8px 14px;
  border-top: 1px solid var(--divider);
  color: var(--text-faint);
  font-size: 10px;
}

.palette-hint {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.palette-hint .ui-kbd {
  height: 18px;
  min-width: 18px;
  padding: 0 4px;
}

.palette-brand {
  margin-left: auto;
  color: var(--text-faint);
  font-size: 9.5px;
  font-weight: 650;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

@keyframes palette-enter {
  from {
    opacity: 0;
    transform: translateY(-10px) scale(0.985);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.palette-enter-active,
.palette-leave-active {
  transition: opacity 0.16s ease;
}

.palette-enter-from,
.palette-leave-to {
  opacity: 0;
}
</style>
