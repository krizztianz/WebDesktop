<script setup lang="ts">
import { onErrorCaptured, ref, watch } from 'vue'
import type { DesktopAppComponent } from '~/core/types'

const props = defineProps<{
  component: DesktopAppComponent
  appProps: Record<string, unknown>
}>()

const failed = ref(false)
watch(() => props.component, () => { failed.value = false })

onErrorCaptured(() => {
  failed.value = true
  return false
})
</script>

<template>
  <slot v-if="failed" name="error" />
  <Suspense v-else>
    <component :is="component" v-bind="appProps" />
    <template #fallback>
      <slot name="loading" />
    </template>
  </Suspense>
</template>
