<script setup lang="ts">
import { useWebDesk } from '@webdesk/sdk'
import { ref } from 'vue'

const props = defineProps<{ greeting: string }>()
const desktop = useWebDesk()
const greeting = ref(desktop.settings.read('greeting'))

desktop.registerCommand({
  id: 'greet', label: 'Show starter greeting', group: 'SDK Starter',
  run: () => desktop.notify(typeof greeting.value === 'string' ? greeting.value : props.greeting),
})

async function editGreeting(): Promise<void> {
  const result = await desktop.dialogs.prompt('Enter a greeting', typeof greeting.value === 'string' ? greeting.value : props.greeting)
  if (result !== null && result.trim()) {
    desktop.settings.write('greeting', result)
    greeting.value = result
    desktop.notify('Greeting saved.')
  }
}
</script>

<template>
  <div class="app-root app-scroll">
    <h1>{{ typeof greeting === 'string' ? greeting : props.greeting }}</h1>
    <p>Window is {{ desktop.visibility.value }}.</p>
    <button class="ui-button" type="button" @click="editGreeting">Edit greeting</button>
  </div>
</template>
