<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { usePlatformStore } from '~/stores/platform'

const platform = usePlatformStore()
const modal = ref<HTMLDialogElement | null>(null)
const input = ref<HTMLInputElement | null>(null)
const answer = ref('')
let shownId: number | undefined

function syncDialog(): void {
  const element = modal.value
  if (!element) return
  const request = platform.activeDialog
  shownId = request?.id
  if (!request) {
    if (element.open) element.close()
    return
  }
  if (typeof element.showModal !== 'function') {
    platform.settle(request.id, false)
    return
  }
  answer.value = request.initialValue
  if (!element.open) element.showModal()
  if (request.kind === 'prompt') input.value?.focus()
}

function settle(accepted: boolean): void {
  if (shownId !== undefined) platform.settle(shownId, accepted, answer.value)
}

onMounted(syncDialog)
watch(() => platform.activeDialog, syncDialog, { flush: 'post' })
</script>

<template>
  <Teleport to="body">
    <section class="platform-notices" aria-label="Notifications" aria-live="polite">
      <article v-for="notice in platform.notifications" :key="notice.id" class="platform-notice">
        <strong>{{ notice.title }}</strong>
        <p>{{ notice.message }}</p>
        <button class="ui-button ui-button--ghost" type="button" aria-label="Dismiss notification" @click="platform.dismiss(notice.id)">
          Dismiss
        </button>
      </article>
    </section>
    <dialog ref="modal" class="platform-dialog" aria-labelledby="platform-dialog-title" aria-describedby="platform-dialog-message" @cancel.prevent="settle(false)">
      <form v-if="platform.activeDialog" @submit.prevent="settle(true)">
        <h2 id="platform-dialog-title">{{ platform.activeDialog.title }}</h2>
        <p id="platform-dialog-message">{{ platform.activeDialog.message }}</p>
        <input v-if="platform.activeDialog.kind === 'prompt'" ref="input" v-model="answer" aria-label="Response" maxlength="2000">
        <footer>
          <button class="ui-button" type="button" @click="settle(false)">Cancel</button>
          <button class="ui-button ui-button--primary" type="submit">OK</button>
        </footer>
      </form>
    </dialog>
  </Teleport>
</template>

<style scoped>
.platform-notices {
  position: fixed;
  z-index: 3000;
  top: 1rem;
  right: 1rem;
  width: min(22rem, calc(100vw - 2rem));
  display: grid;
  gap: .5rem;
  pointer-events: none;
}
.platform-notice,
.platform-dialog {
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--surface-raised);
  color: var(--text);
  overflow-wrap: anywhere;
  box-shadow: 0 12px 40px #0006;
  padding: 1rem;
}
.platform-notice { pointer-events: auto; }
.platform-dialog { margin: auto; width: min(24rem, calc(100vw - 2rem)); }
.platform-dialog::backdrop { background: #0008; }
.platform-dialog input {
  width: 100%;
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: .5rem;
}
.platform-dialog footer { display: flex; justify-content: end; gap: .5rem; margin-top: 1rem; }
.platform-dialog p, .platform-notice p { margin: .5rem 0; }
</style>
