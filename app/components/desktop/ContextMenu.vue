<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { resolveAppIcon } from '~/core/icons'
import type { DesktopMenuItem } from '~/core/types'

const props = defineProps<{
  x: number
  y: number
  items: DesktopMenuItem[]
}>()

const emit = defineEmits<{
  select: [id: string]
  close: []
}>()

const menuRef = ref<HTMLElement | null>(null)

const MENU_WIDTH = 232
const ITEM_HEIGHT = 34

const estimatedHeight = computed(
  () =>
    12 +
    props.items.reduce(
      (height, item) => height + ITEM_HEIGHT + (item.separatorBefore ? 9 : 0),
      0,
    ),
)

const position = computed(() => {
  const viewportWidth = typeof window === 'undefined' ? 1280 : window.innerWidth
  const viewportHeight =
    typeof window === 'undefined' ? 800 : window.innerHeight

  return {
    left: `${Math.max(8, Math.min(props.x, viewportWidth - MENU_WIDTH - 8))}px`,
    top: `${Math.max(
      8,
      Math.min(props.y, viewportHeight - estimatedHeight.value - 8),
    )}px`,
  }
})

function choose(item: DesktopMenuItem): void {
  if (item.disabled) return
  emit('select', item.id)
  emit('close')
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    event.preventDefault()
    emit('close')
  }
}

function onViewportChange(): void {
  emit('close')
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('resize', onViewportChange)
  window.addEventListener('blur', onViewportChange)
  menuRef.value
    ?.querySelector<HTMLButtonElement>('button:not(:disabled)')
    ?.focus()
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('resize', onViewportChange)
  window.removeEventListener('blur', onViewportChange)
})
</script>

<template>
  <Teleport to="body">
    <div
      class="context-backdrop"
      @pointerdown="emit('close')"
      @contextmenu.prevent="emit('close')"
    />

    <div
      ref="menuRef"
      class="context-menu"
      role="menu"
      :style="position"
      @pointerdown.stop
      @contextmenu.prevent
    >
      <template v-for="item in items" :key="item.id">
        <div v-if="item.separatorBefore" class="context-separator" role="separator" />
        <button
          type="button"
          class="context-item"
          :class="{ 'is-danger': item.danger }"
          role="menuitem"
          :disabled="item.disabled"
          @click="choose(item)"
        >
          <span class="context-icon">
            <component :is="resolveAppIcon(item.icon)" :size="15" :stroke-width="1.8" />
          </span>
          <span class="context-label">{{ item.label }}</span>
          <span v-if="item.shortcut" class="context-shortcut">{{ item.shortcut }}</span>
        </button>
      </template>
    </div>
  </Teleport>
</template>

<style scoped>
.context-backdrop {
  position: fixed;
  inset: 0;
  z-index: 4000;
}

.context-menu {
  position: fixed;
  z-index: 4001;
  width: 232px;
  padding: 6px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: color-mix(in srgb, var(--surface-solid) 92%, transparent);
  box-shadow: var(--shadow-panel);
  backdrop-filter: blur(24px) saturate(1.4);
  -webkit-backdrop-filter: blur(24px) saturate(1.4);
  animation: context-in 0.14s var(--ease-out) both;
}

.context-item {
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  height: 32px;
  padding: 0 8px;
  border-radius: 7px;
  color: var(--text-soft);
  font-size: 12.5px;
  font-weight: 500;
  text-align: left;
  transition:
    background 0.12s ease,
    color 0.12s ease;
}

.context-item:hover,
.context-item:focus-visible {
  outline: none;
  background: var(--surface-hover);
  color: var(--text);
}

.context-item:disabled {
  cursor: default;
  opacity: 0.4;
}

.context-item.is-danger {
  color: var(--danger);
}

.context-item.is-danger:hover {
  background: color-mix(in srgb, var(--danger) 12%, transparent);
}

.context-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 20px;
  color: var(--text-muted);
}

.context-item.is-danger .context-icon {
  color: var(--danger);
}

.context-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.context-shortcut {
  color: var(--text-faint);
  font-size: 10.5px;
  letter-spacing: 0.02em;
}

.context-separator {
  height: 1px;
  margin: 6px 8px;
  background: var(--divider);
}

@keyframes context-in {
  from {
    opacity: 0;
    transform: translateY(-3px) scale(0.985);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}
</style>
