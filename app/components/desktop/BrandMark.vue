<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{ size?: number }>(), { size: 30 })

const gradientId = `webdesk-brand-${Math.random().toString(36).slice(2, 9)}`
const dimension = computed(() => `${props.size}px`)
</script>

<template>
  <svg
    class="brand-mark"
    :style="{ width: dimension, height: dimension }"
    viewBox="0 0 40 40"
    fill="none"
    aria-hidden="true"
  >
    <defs>
      <linearGradient :id="gradientId" x1="7" y1="7" x2="33" y2="33" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#c4b5fd" />
        <stop offset="0.48" stop-color="var(--accent)" />
        <stop offset="1" stop-color="#22d3ee" />
      </linearGradient>
    </defs>
    <rect x="1.5" y="1.5" width="37" height="37" rx="11" class="brand-backdrop" />
    <rect x="7" y="8" width="26" height="24" rx="6" :fill="`url(#${gradientId})`" />
    <path d="M17.5 8v24M7 19.5h26" stroke="#090b14" stroke-opacity="0.38" stroke-width="1.8" />
    <circle cx="11.8" cy="13.8" r="1.35" fill="#fff" fill-opacity="0.92" />
  </svg>
</template>

<style scoped>
.brand-mark {
  flex: none;
  filter: drop-shadow(0 4px 10px color-mix(in srgb, var(--accent) 30%, transparent));
}

.brand-backdrop {
  fill: var(--surface-solid);
  stroke: var(--border-strong);
}
</style>
