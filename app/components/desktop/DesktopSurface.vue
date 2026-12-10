<script setup lang="ts">
import type { DesktopAppDefinition } from '~/core/types'
import DesktopIcon from './DesktopIcon.vue'

defineProps<{
  apps: DesktopAppDefinition[]
  selectedId: string | null
}>()

const emit = defineEmits<{
  open: [appId: string]
  select: [appId: string | null]
  contextmenu: [event: MouseEvent, appId: string | null]
}>()

function onSurfaceContext(event: MouseEvent): void {
  emit('select', null)
  emit('contextmenu', event, null)
}
</script>

<template>
  <section
    class="desktop-surface"
    aria-label="Desktop"
    @pointerdown.self="emit('select', null)"
    @contextmenu.prevent="onSurfaceContext"
  >
    <div class="wallpaper" aria-hidden="true">
      <div class="orb orb--one" />
      <div class="orb orb--two" />
      <div class="orb orb--three" />
      <div class="wallpaper-grid" />
      <div class="wallpaper-grain" />
    </div>

    <div class="desktop-icons" role="group" aria-label="Desktop shortcuts">
      <DesktopIcon
        v-for="(app, index) in apps"
        :key="app.id"
        :app="app"
        :index="index"
        :selected="selectedId === app.id"
        @open="emit('open', app.id)"
        @select="emit('select', app.id)"
        @contextmenu="emit('contextmenu', $event, app.id)"
      />
    </div>

    <div class="desktop-watermark" aria-hidden="true">
      <span class="desktop-watermark__dot" />
      WebDesk
      <span class="desktop-watermark__phase">phase 1</span>
    </div>
  </section>
</template>

<style scoped>
.desktop-surface {
  position: absolute;
  inset: 0;
  overflow: hidden;
  user-select: none;
}

.wallpaper {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background:
    radial-gradient(
      1100px 760px at 16% 4%,
      color-mix(in srgb, var(--wall-1) 58%, transparent) 0%,
      transparent 64%
    ),
    radial-gradient(
      940px 700px at 86% 14%,
      color-mix(in srgb, var(--wall-2) 44%, transparent) 0%,
      transparent 66%
    ),
    radial-gradient(
      1100px 860px at 54% 104%,
      color-mix(in srgb, var(--wall-3) 48%, transparent) 0%,
      transparent 62%
    ),
    linear-gradient(158deg, var(--wall-base) 8%, var(--wall-mid) 56%, var(--wall-base) 100%);
}

.wallpaper::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to bottom,
    color-mix(in srgb, var(--wall-shade, rgba(0, 0, 0, 0.3)) 34%, transparent) 0%,
    transparent 22%,
    transparent 64%,
    var(--wall-shade, rgba(0, 0, 0, 0.3)) 100%
  );
  opacity: 0.9;
}

.orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(70px);
  opacity: 0.5;
  mix-blend-mode: screen;
  will-change: transform;
  animation: orb-drift 24s var(--ease-out) infinite alternate;
}

html[data-theme='light'] .orb {
  opacity: 0.55;
  mix-blend-mode: multiply;
  filter: blur(80px);
}

.orb--one {
  top: -16%;
  left: 2%;
  width: 46vw;
  height: 46vw;
  min-width: 420px;
  min-height: 420px;
  background: color-mix(in srgb, var(--wall-1) 78%, transparent);
}

.orb--two {
  top: -8%;
  right: -6%;
  width: 40vw;
  height: 40vw;
  min-width: 360px;
  min-height: 360px;
  background: color-mix(in srgb, var(--wall-2) 62%, transparent);
  animation-delay: -8s;
  animation-duration: 29s;
}

.orb--three {
  bottom: -30%;
  left: 32%;
  width: 52vw;
  height: 42vw;
  min-width: 420px;
  min-height: 340px;
  background: color-mix(in srgb, var(--wall-3) 62%, transparent);
  animation-delay: -15s;
  animation-duration: 34s;
}

.wallpaper-grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(var(--grid-line) 1px, transparent 1px),
    linear-gradient(90deg, var(--grid-line) 1px, transparent 1px);
  background-size: 58px 58px;
  mask-image: radial-gradient(ellipse 80% 70% at 50% 45%, #000 10%, transparent 78%);
  opacity: 0.7;
}

.wallpaper-grain {
  position: absolute;
  inset: 0;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.6'/%3E%3C/svg%3E");
  opacity: 0.035;
  mix-blend-mode: overlay;
  pointer-events: none;
}

.desktop-icons {
  position: absolute;
  top: 20px;
  left: 14px;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 2px;
  max-height: calc(100dvh - var(--taskbar-h) - 40px);
  padding: 2px;
  overflow: auto;
  scrollbar-width: none;
}

.desktop-icons::-webkit-scrollbar {
  display: none;
}

.desktop-watermark {
  position: absolute;
  right: 22px;
  bottom: calc(var(--taskbar-h) + 18px);
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: var(--desktop-text);
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  text-shadow: var(--desktop-text-shadow);
  opacity: 0.48;
  pointer-events: none;
}

.desktop-watermark__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--accent);
  box-shadow: 0 0 10px var(--accent-glow);
}

.desktop-watermark__phase {
  padding: 1px 6px;
  border: 1px solid color-mix(in srgb, var(--desktop-text) 25%, transparent);
  border-radius: 999px;
  font-size: 9px;
  letter-spacing: 0.08em;
  opacity: 0.8;
}

@keyframes orb-drift {
  0% {
    transform: translate3d(0, 0, 0) scale(1);
  }
  100% {
    transform: translate3d(4%, 6%, 0) scale(1.1);
  }
}

@media (max-width: 720px) {
  .desktop-icons {
    top: 14px;
    left: 8px;
  }

  .desktop-watermark {
    display: none;
  }

  .orb {
    filter: blur(55px);
  }
}
</style>
