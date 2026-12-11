<script setup lang="ts">
import { onErrorCaptured, ref, watch } from 'vue'
import type { DesktopAppDefinition } from '@webdesk/sdk'
import DesktopAppContent from './DesktopAppContent.vue'

const props = defineProps<{
  app: DesktopAppDefinition
  appProps: Record<string, unknown>
}>()

const failed = ref(false)
const revision = ref(0)
watch(() => props.app, () => {
  revision.value++
  failed.value = false
})

onErrorCaptured(() => {
  failed.value = true
  return false
})
</script>

<template>
  <slot v-if="failed" name="error" />
  <Suspense v-else :key="revision">
    <DesktopAppContent :app="app" :app-props="appProps" />
    <template #fallback>
      <slot name="loading" />
    </template>
  </Suspense>
</template>
