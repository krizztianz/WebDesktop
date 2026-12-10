<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { Copy, Minus, Square, X } from '@lucide/vue'
import { MIN_WINDOW_HEIGHT, MIN_WINDOW_WIDTH, TASKBAR_HEIGHT } from '~/core/constants'
import { getApp } from '~/core/registry'
import type { DesktopWindow } from '~/core/types'
import { provideWindowContext } from '~/composables/useWindowContext'
import { useWindowsStore } from '~/stores/windows'
import AppIcon from './AppIcon.vue'

const props = defineProps<{
  win: DesktopWindow
}>()

const windows = useWindowsStore()
const app = computed(() => getApp(props.win.appId))
const liveWindow = computed(() => windows.findWindow(props.win.id))
const isActive = computed(() => windows.activeId === props.win.id)
const isMinimized = computed(() => props.win.state === 'minimized')

const titleId = computed(() => `window-title-${props.win.id}`)

const stateClass = computed(() => ({
  'is-active': isActive.value,
  'is-minimized': isMinimized.value,
  'is-maximized': props.win.state === 'maximized',
  'is-snapped-left': props.win.state === 'snapped-left',
  'is-snapped-right': props.win.state === 'snapped-right',
}))

const style = computed(() => {
  const win = props.win

  if (win.state === 'maximized' || win.state.startsWith('snapped-')) {
    return { zIndex: win.zIndex }
  }

  return {
    left: `${win.rect.x}px`,
    top: `${win.rect.y}px`,
    width: `${win.rect.width}px`,
    height: `${win.rect.height}px`,
    zIndex: win.zIndex,
  }
})

/* -------------------------------------------------------------------------- */
/*  Window-scoped API for the hosted app                                      */
/* -------------------------------------------------------------------------- */

provideWindowContext({
  id: props.win.id,
  appId: props.win.appId,
  title: computed(() => liveWindow.value?.title ?? props.win.title),
  props: computed(() => liveWindow.value?.props ?? props.win.props),
  setTitle: (title) => windows.setTitle(props.win.id, title),
  setProps: (patch) => windows.setProps(props.win.id, patch),
  close: () => windows.close(props.win.id),
  focus: () => windows.focus(props.win.id),
  minimize: () => windows.minimize(props.win.id),
  toggleMaximize: () => windows.toggleMaximize(props.win.id),
})

/* -------------------------------------------------------------------------- */
/*  Dragging                                                                  */
/* -------------------------------------------------------------------------- */

interface DragState {
  pointerId: number
  startX: number
  startY: number
  originX: number
  originY: number
  moved: boolean
  pendingDetach: boolean
}

const drag = ref<DragState | null>(null)

function cleanupDrag(): void {
  drag.value = null
  document.body.classList.remove('is-dragging')
  window.removeEventListener('pointermove', onDragMove)
  window.removeEventListener('pointerup', onDragEnd)
  window.removeEventListener('pointercancel', onDragEnd)
}

function startDrag(event: PointerEvent): void {
  if (event.button !== 0) return
  if (isMinimized.value) return

  const target = event.target as HTMLElement | null
  if (target?.closest('[data-window-control]')) return

  const win = windows.findWindow(props.win.id)
  if (!win) return

  if (drag.value) cleanupDrag()

  drag.value = {
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    originX: win.rect.x,
    originY: win.rect.y,
    moved: false,
    pendingDetach: win.state !== 'floating',
  }

  window.addEventListener('pointermove', onDragMove)
  window.addEventListener('pointerup', onDragEnd)
  window.addEventListener('pointercancel', onDragEnd)
  document.body.classList.add('is-dragging')
  event.preventDefault()
}

function onDragMove(event: PointerEvent): void {
  const state = drag.value
  if (!state || event.pointerId !== state.pointerId) return

  const win = windows.findWindow(props.win.id)
  if (!win) {
    cleanupDrag()
    return
  }

  const dx = event.clientX - state.startX
  const dy = event.clientY - state.startY

  if (!state.moved && Math.hypot(dx, dy) < 4) return
  state.moved = true

  let originX = state.originX
  let originY = state.originY
  let deltaX = dx
  let deltaY = dy

  if (state.pendingDetach) {
    windows.detach(props.win.id, event.clientX, event.clientY)
    const detached = windows.findWindow(props.win.id)
    if (!detached) {
      cleanupDrag()
      return
    }

    state.pendingDetach = false
    state.originX = detached.rect.x
    state.originY = detached.rect.y
    state.startX = event.clientX
    state.startY = event.clientY
    originX = detached.rect.x
    originY = detached.rect.y
    deltaX = 0
    deltaY = 0
  }

  const maxX = Math.max(0, window.innerWidth - win.rect.width)
  // Keep at least part of the title bar reachable when dragging downward.
  const maxY = Math.max(
    0,
    window.innerHeight - TASKBAR_HEIGHT - 44,
  )

  windows.setRect(props.win.id, {
    x: Math.min(Math.max(originX + deltaX, 0), maxX),
    y: Math.min(Math.max(originY + deltaY, 0), maxY),
    width: win.rect.width,
    height: win.rect.height,
  })
}

function onDragEnd(event: PointerEvent): void {
  const state = drag.value
  if (!state || event.pointerId !== state.pointerId) return

  if (state.moved) {
    const live = windows.findWindow(props.win.id)

    if (live) {
      if (event.clientY <= 4) {
        windows.toggleMaximize(props.win.id)
      } else if (event.clientX <= 4) {
        windows.snap(props.win.id, 'left')
      } else if (event.clientX >= window.innerWidth - 4) {
        windows.snap(props.win.id, 'right')
      }
    }
  }

  cleanupDrag()
}

function onTitleDoubleClick(event: MouseEvent): void {
  const target = event.target as HTMLElement | null
  if (target?.closest('[data-window-control]')) return
  if (!props.win.capabilities.maximizable) return
  windows.toggleMaximize(props.win.id)
}

/* -------------------------------------------------------------------------- */
/*  Resizing                                                                  */
/* -------------------------------------------------------------------------- */

type ResizeDirection = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'

const resizeDirections: ResizeDirection[] = [
  'n',
  's',
  'e',
  'w',
  'ne',
  'nw',
  'se',
  'sw',
]

interface ResizeState {
  pointerId: number
  direction: ResizeDirection
  startX: number
  startY: number
  rect: { x: number; y: number; width: number; height: number }
}

const resizing = ref<ResizeState | null>(null)

function cleanupResize(): void {
  resizing.value = null
  document.body.classList.remove('is-resizing')
  window.removeEventListener('pointermove', onResizeMove)
  window.removeEventListener('pointerup', onResizeEnd)
  window.removeEventListener('pointercancel', onResizeEnd)
}

function startResize(event: PointerEvent, direction: ResizeDirection): void {
  if (event.button !== 0) return
  if (!props.win.capabilities.resizable) return
  if (props.win.state !== 'floating') return

  const win = windows.findWindow(props.win.id)
  if (!win) return

  windows.focus(props.win.id)
  if (resizing.value) cleanupResize()

  resizing.value = {
    pointerId: event.pointerId,
    direction,
    startX: event.clientX,
    startY: event.clientY,
    rect: { ...win.rect },
  }

  if (drag.value) cleanupDrag()

  window.addEventListener('pointermove', onResizeMove)
  window.addEventListener('pointerup', onResizeEnd)
  window.addEventListener('pointercancel', onResizeEnd)
  document.body.classList.add('is-resizing')
  event.preventDefault()
}

function onResizeMove(event: PointerEvent): void {
  const state = resizing.value
  if (!state || event.pointerId !== state.pointerId) return

  const dx = event.clientX - state.startX
  const dy = event.clientY - state.startY
  const origin = state.rect
  const direction = state.direction
  const maxWidth = Math.max(240, window.innerWidth)
  const maxHeight = Math.max(160, window.innerHeight - TASKBAR_HEIGHT)
  const minWidth = Math.min(
    app.value?.minSize?.width ?? MIN_WINDOW_WIDTH,
    maxWidth,
  )
  const minHeight = Math.min(
    app.value?.minSize?.height ?? MIN_WINDOW_HEIGHT,
    maxHeight,
  )

  let { x, y, width, height } = origin

  if (direction.includes('e')) width = origin.width + dx
  if (direction.includes('s')) height = origin.height + dy
  if (direction.includes('w')) {
    x = origin.x + dx
    width = origin.width - dx
  }
  if (direction.includes('n')) {
    y = origin.y + dy
    height = origin.height - dy
  }

  if (width < minWidth) {
    if (direction.includes('w')) x = origin.x + origin.width - minWidth
    width = minWidth
  }
  if (height < minHeight) {
    if (direction.includes('n')) y = origin.y + origin.height - minHeight
    height = minHeight
  }

  if (x < 0) {
    width += x
    x = 0
  }
  if (y < 0) {
    height += y
    y = 0
  }
  if (x + width > window.innerWidth) width = window.innerWidth - x
  if (y + height > window.innerHeight - TASKBAR_HEIGHT) {
    height = window.innerHeight - TASKBAR_HEIGHT - y
  }

  width = Math.max(minWidth, width)
  height = Math.max(minHeight, height)

  windows.setRect(props.win.id, { x, y, width, height })
}

function onResizeEnd(event: PointerEvent): void {
  const state = resizing.value
  if (!state || event.pointerId !== state.pointerId) return
  cleanupResize()
}

onBeforeUnmount(() => {
  cleanupDrag()
  cleanupResize()
})
</script>

<template>
  <article
    class="desktop-window"
    :class="stateClass"
    :style="style"
    role="dialog"
    :aria-labelledby="titleId"
    :aria-hidden="isMinimized ? 'true' : undefined"
    :inert="isMinimized || undefined"
    tabindex="-1"
    @pointerdown="!isMinimized && windows.focus(win.id)"
  >
    <header
      class="window-titlebar"
      @pointerdown="startDrag"
      @dblclick="onTitleDoubleClick"
    >
      <div class="window-title">
        <AppIcon
          :name="app?.icon.name"
          :accent="app?.icon.accent"
          :size="22"
        />
        <span :id="titleId" class="window-title__text">{{ win.title }}</span>
      </div>

      <div class="window-controls">
        <button
          v-if="win.capabilities.minimizable"
          type="button"
          class="window-control"
          data-window-control
          aria-label="Minimize window"
          title="Minimize"
          @pointerdown.stop
          @click.stop="windows.minimize(win.id)"
        >
          <Minus :size="15" />
        </button>

        <button
          v-if="win.capabilities.maximizable"
          type="button"
          class="window-control"
          data-window-control
          :aria-label="
            win.state === 'maximized' ? 'Restore window' : 'Maximize window'
          "
          :title="win.state === 'maximized' ? 'Restore' : 'Maximize'"
          @pointerdown.stop
          @click.stop="windows.toggleMaximize(win.id)"
        >
          <Copy v-if="win.state !== 'floating'" :size="13" />
          <Square v-else :size="12" />
        </button>

        <button
          v-if="win.capabilities.closable"
          type="button"
          class="window-control window-control--close"
          data-window-control
          aria-label="Close window"
          title="Close"
          @pointerdown.stop
          @click.stop="windows.close(win.id)"
        >
          <X :size="15" />
        </button>
      </div>
    </header>

    <div class="window-body">
      <Suspense v-if="app">
        <component :is="app.component" v-bind="win.props" />
        <template #fallback>
          <div class="window-loading" role="status" aria-label="Loading application">
            <span class="window-loading__spinner" />
          </div>
        </template>
      </Suspense>

      <div v-else class="window-missing">
        <AppIcon name="app-window" :size="44" />
        <p>This application is not registered.</p>
        <code>{{ win.appId }}</code>
      </div>
    </div>

    <template
      v-if="win.capabilities.resizable && win.state === 'floating'"
    >
      <div
        v-for="direction in resizeDirections"
        :key="direction"
        class="resize-handle"
        :class="`resize-handle--${direction}`"
        aria-hidden="true"
        @pointerdown.stop="startResize($event, direction)"
      />
    </template>
  </article>
</template>

<style scoped>
.desktop-window {
  position: absolute;
  display: flex;
  flex-direction: column;
  min-width: 200px;
  min-height: 120px;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--window-bg);
  box-shadow: var(--shadow-window);
  pointer-events: auto;
  backdrop-filter: blur(30px) saturate(1.25);
  -webkit-backdrop-filter: blur(30px) saturate(1.25);
  transition:
    opacity 0.2s var(--ease-out),
    transform 0.24s var(--ease-out),
    box-shadow 0.2s ease,
    border-color 0.2s ease;
  transform-origin: 50% 30%;
}

.desktop-window.is-active {
  border-color: color-mix(in srgb, var(--accent) 26%, var(--border));
}

.desktop-window:not(.is-active) {
  box-shadow: 0 20px 55px -30px rgba(0, 0, 0, 0.75);
}

.desktop-window.is-maximized {
  inset: 0;
  width: 100%;
  height: 100%;
  border-radius: 0;
  border-width: 0;
}

.desktop-window.is-snapped-left,
.desktop-window.is-snapped-right {
  top: 0;
  width: 50%;
  height: 100%;
  border-radius: 12px;
}

.desktop-window.is-snapped-left {
  left: 0;
}

.desktop-window.is-snapped-right {
  left: 50%;
}

.desktop-window.is-minimized {
  opacity: 0;
  transform: translateY(42px) scale(0.9);
  pointer-events: none;
}

.window-titlebar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex: none;
  height: 44px;
  padding: 0 8px 0 12px;
  border-bottom: 1px solid var(--divider);
  background:
    linear-gradient(
      to bottom,
      color-mix(in srgb, var(--window-titlebar) 160%, transparent),
      var(--window-titlebar)
    );
  user-select: none;
  cursor: grab;
  touch-action: none;
}

.desktop-window.is-maximized .window-titlebar {
  cursor: default;
}

.window-titlebar:active {
  cursor: grabbing;
}

.window-title {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
}

.window-title__text {
  overflow: hidden;
  color: var(--text-soft);
  font-size: 12.5px;
  font-weight: 600;
  letter-spacing: 0.005em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.desktop-window.is-active .window-title__text {
  color: var(--text);
}

.window-controls {
  display: flex;
  align-items: center;
  gap: 2px;
  flex: none;
}

.window-control {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 28px;
  border-radius: 7px;
  color: var(--text-muted);
  transition:
    background 0.14s ease,
    color 0.14s ease;
}

.window-control:hover {
  background: var(--surface-hover);
  color: var(--text);
}

.window-control--close:hover {
  background: #e5484d;
  color: #fff;
}

.window-body {
  position: relative;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.window-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
}

.window-loading__spinner {
  width: 22px;
  height: 22px;
  border: 2px solid var(--border);
  border-top-color: var(--accent);
  border-radius: 50%;
  animation: window-spin 0.8s linear infinite;
}

.window-missing {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 9px;
  height: 100%;
  padding: 24px;
  color: var(--text-muted);
  text-align: center;
}

.window-missing p {
  margin: 0;
}

.window-missing code {
  padding: 3px 7px;
  border-radius: 5px;
  background: var(--surface-raised);
  font-family: var(--font-mono);
  font-size: 11px;
}

/* Resize handles */
.resize-handle {
  position: absolute;
  z-index: 5;
  touch-action: none;
}

.resize-handle--n {
  top: -3px;
  left: 14px;
  right: 14px;
  height: 7px;
  cursor: ns-resize;
}

.resize-handle--s {
  right: 14px;
  bottom: -3px;
  left: 14px;
  height: 7px;
  cursor: ns-resize;
}

.resize-handle--e {
  top: 14px;
  right: -3px;
  bottom: 14px;
  width: 7px;
  cursor: ew-resize;
}

.resize-handle--w {
  top: 14px;
  bottom: 14px;
  left: -3px;
  width: 7px;
  cursor: ew-resize;
}

.resize-handle--ne,
.resize-handle--nw,
.resize-handle--se,
.resize-handle--sw {
  width: 15px;
  height: 15px;
}

.resize-handle--ne {
  top: -3px;
  right: -3px;
  cursor: nesw-resize;
}

.resize-handle--nw {
  top: -3px;
  left: -3px;
  cursor: nwse-resize;
}

.resize-handle--se {
  right: -3px;
  bottom: -3px;
  cursor: nwse-resize;
}

.resize-handle--sw {
  bottom: -3px;
  left: -3px;
  cursor: nesw-resize;
}

@keyframes window-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
