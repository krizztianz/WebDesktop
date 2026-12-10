<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
import { useWindowsStore } from '~/stores/windows'
import DesktopWindow from './DesktopWindow.vue'

const windows = useWindowsStore()

onMounted(() => window.addEventListener('resize', windows.fitWorkspace))
onBeforeUnmount(() => window.removeEventListener('resize', windows.fitWorkspace))
</script>

<template>
  <div class="window-layer" role="group" aria-label="Open windows">
    <TransitionGroup name="window">
      <DesktopWindow
        v-for="win in windows.windows"
        :key="win.id"
        :win="win"
      />
    </TransitionGroup>
  </div>
</template>

<style scoped>
.window-layer {
  position: absolute;
  inset: 0 0 var(--taskbar-h) 0;
  z-index: 10;
  overflow: hidden;
  pointer-events: none;
}

.window-enter-active {
  transition:
    opacity 0.22s var(--ease-out),
    transform 0.28s var(--ease-out);
}

.window-enter-from {
  opacity: 0;
  transform: translateY(14px) scale(0.965);
}

.window-leave-active {
  transition:
    opacity 0.15s ease,
    transform 0.15s ease;
}

.window-leave-to {
  opacity: 0;
  transform: scale(0.965);
}
</style>
