<script setup lang="ts">
import type { DesktopAppDefinition } from '~/core/types'
import AppIcon from './AppIcon.vue'

defineProps<{
  app: DesktopAppDefinition
  selected?: boolean
  index?: number
}>()

const emit = defineEmits<{
  open: []
  select: []
  contextmenu: [event: MouseEvent]
}>()

function onContextMenu(event: MouseEvent): void {
  emit('select')
  emit('contextmenu', event)
}
</script>

<template>
  <button
    type="button"
    class="desktop-icon"
    :class="{ 'is-selected': selected }"
    :style="{ '--icon-index': index ?? 0 }"
    :aria-label="`Open ${app.name}`"
    :title="app.description ?? app.name"
    @click="emit('select')"
    @dblclick="emit('open')"
    @keydown.enter.prevent="emit('open')"
    @keydown.space.prevent="emit('open')"
    @contextmenu.prevent.stop="onContextMenu"
  >
    <AppIcon :name="app.icon.name" :accent="app.icon.accent" :size="52" />
    <span class="desktop-icon__label">{{ app.name }}</span>
  </button>
</template>

<style scoped>
.desktop-icon {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  width: 94px;
  padding: 9px 6px 8px;
  border: 1px solid transparent;
  border-radius: 13px;
  color: var(--desktop-text);
  text-align: center;
  text-shadow: var(--desktop-text-shadow);
  opacity: 0;
  animation: desktop-icon-in 0.5s var(--ease-out) both;
  animation-delay: calc(var(--icon-index) * 45ms + 120ms);
  transition:
    background 0.16s ease,
    border-color 0.16s ease,
    transform 0.16s var(--ease-out);
}

.desktop-icon:hover {
  background: color-mix(in srgb, var(--desktop-text) 9%, transparent);
}

.desktop-icon:active {
  transform: scale(0.97);
}

.desktop-icon.is-selected {
  border-color: color-mix(in srgb, var(--accent) 55%, transparent);
  background: color-mix(in srgb, var(--accent) 24%, transparent);
  box-shadow: 0 8px 24px -14px rgba(0, 0, 0, 0.65);
}

.desktop-icon__label {
  display: -webkit-box;
  overflow: hidden;
  font-size: 12px;
  font-weight: 550;
  line-height: 1.25;
  letter-spacing: 0.01em;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

@keyframes desktop-icon-in {
  from {
    opacity: 0;
    transform: translateY(10px) scale(0.96);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}
</style>
