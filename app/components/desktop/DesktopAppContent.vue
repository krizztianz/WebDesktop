<script setup lang="ts">
import type { DesktopAppDefinition } from '@webdesk/sdk'
import { provideAppSdk } from '~/composables/provideAppSdk'

const props = defineProps<{
  app: DesktopAppDefinition
  appProps: Record<string, unknown>
}>()

provideAppSdk(props.app)
</script>

<template>
  <component :is="app.component" v-bind="appProps" />
</template>
