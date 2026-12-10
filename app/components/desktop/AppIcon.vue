<script setup lang="ts">
import { computed } from 'vue'
import { resolveAppIcon } from '~/core/icons'

const props = withDefaults(
  defineProps<{
    name?: string
    accent?: string
    /** Tile size in pixels. The glyph scales with the tile. */
    size?: number
  }>(),
  {
    name: 'sparkles',
    accent: '',
    size: 40,
  },
)

const glyphSize = computed(() => Math.max(12, Math.round(props.size * 0.5)))

const style = computed(() => ({
  '--tile-size': `${props.size}px`,
  '--icon-accent': props.accent || 'var(--accent)',
}))
</script>

<template>
  <span class="app-icon" :style="style" aria-hidden="true">
    <component :is="resolveAppIcon(name)" :size="glyphSize" :stroke-width="1.7" />
  </span>
</template>

<style scoped>
.app-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: var(--tile-size);
  height: var(--tile-size);
  border-radius: calc(var(--tile-size) * 0.28);
  color: #fff;
  background:
    linear-gradient(
      145deg,
      color-mix(in srgb, var(--icon-accent) 84%, #ffffff 16%) 0%,
      color-mix(in srgb, var(--icon-accent) 66%, #090c17 34%) 100%
    );
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.3),
    inset 0 -10px 18px rgba(0, 0, 0, 0.16),
    0 7px 16px -8px color-mix(in srgb, var(--icon-accent) 70%, transparent);
}

.app-icon svg {
  filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.28));
}
</style>
