<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { FileText, Plus, Search, Trash2 } from '@lucide/vue'
import { useNotesStore } from '~/stores/notes'

const props = defineProps<{
  noteId?: string
}>()

const notes = useNotesStore()

const search = ref('')
const selectedId = ref<string | null>(null)
const textareaRef = ref<HTMLTextAreaElement | null>(null)
const deleteArmed = ref(false)
let deleteTimer: ReturnType<typeof setTimeout> | undefined

const filteredNotes = computed(() => {
  const term = search.value.trim().toLowerCase()
  const all = notes.sortedNotes()

  if (!term) return all

  return all.filter(
    (note) =>
      note.title.toLowerCase().includes(term) ||
      note.body.toLowerCase().includes(term),
  )
})

const selectedNote = computed(() =>
  selectedId.value ? notes.findNote(selectedId.value) : undefined,
)

const body = computed({
  get: () => selectedNote.value?.body ?? '',
  set: (value: string) => {
    if (selectedId.value) notes.updateNote(selectedId.value, value)
  },
})

const wordCount = computed(() => {
  const trimmed = body.value.trim()
  return trimmed ? trimmed.split(/\s+/).length : 0
})

const editedLabel = computed(() => {
  if (!selectedNote.value) return ''
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(selectedNote.value.updatedAt))
})

function selectNote(id: string): void {
  selectedId.value = id
  deleteArmed.value = false
}

function createNote(): void {
  const id = notes.createNote('')
  search.value = ''
  selectedId.value = id
  nextTick(() => textareaRef.value?.focus())
}

function requestDelete(): void {
  if (!selectedId.value) return

  if (!deleteArmed.value) {
    deleteArmed.value = true
    if (deleteTimer) clearTimeout(deleteTimer)
    deleteTimer = setTimeout(() => {
      deleteArmed.value = false
    }, 2600)
    return
  }

  if (deleteTimer) clearTimeout(deleteTimer)
  notes.removeNote(selectedId.value)
  deleteArmed.value = false
  selectedId.value = notes.sortedNotes()[0]?.id ?? null
}

function formatUpdated(timestamp: number): string {
  const date = new Date(timestamp)
  const now = new Date()

  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()

  return new Intl.DateTimeFormat(
    undefined,
    sameDay
      ? { hour: '2-digit', minute: '2-digit' }
      : { month: 'short', day: 'numeric' },
  ).format(date)
}

function snippetFor(noteBody: string): string {
  return noteBody
    .replace(/^#+\s*/gm, '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 2)
    .join(' ')
    .slice(0, 88)
}

function onKeydown(event: KeyboardEvent): void {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'n') {
    event.preventDefault()
    createNote()
  }
}

watch(
  () => props.noteId,
  (id) => {
    if (id && notes.findNote(id)) {
      selectedId.value = id
    }
  },
  { immediate: true },
)

watch(selectedId, () => {
  deleteArmed.value = false
  if (deleteTimer) clearTimeout(deleteTimer)
})

onMounted(() => {
  if (!selectedId.value) {
    selectedId.value = notes.sortedNotes()[0]?.id ?? null
  }
})

onBeforeUnmount(() => {
  if (deleteTimer) clearTimeout(deleteTimer)
})
</script>

<template>
  <div class="app-root notes" tabindex="-1" @keydown="onKeydown">
    <aside class="notes-sidebar">
      <header class="notes-sidebar__head">
        <div>
          <h1>Notes</h1>
          <span>{{ notes.notes.length }} saved</span>
        </div>
        <button
          type="button"
          class="ui-button ui-icon-button"
          title="New note (Ctrl+N)"
          aria-label="New note"
          @click="createNote"
        >
          <Plus :size="16" />
        </button>
      </header>

      <label class="notes-search">
        <Search :size="14" />
        <input
          v-model="search"
          type="search"
          placeholder="Search notes…"
          autocomplete="off"
          spellcheck="false"
        />
      </label>

      <div class="notes-list">
        <button
          v-for="note in filteredNotes"
          :key="note.id"
          type="button"
          class="note-item"
          :class="{ 'is-active': selectedId === note.id }"
          @click="selectNote(note.id)"
        >
          <span class="note-item__top">
            <span class="note-item__title">{{ note.title }}</span>
            <span class="note-item__date">{{ formatUpdated(note.updatedAt) }}</span>
          </span>
          <span class="note-item__snippet">{{
            snippetFor(note.body) || 'Empty note'
          }}</span>
        </button>

        <div v-if="!filteredNotes.length" class="notes-list__empty">
          <FileText :size="18" />
          <span>{{ search ? 'No notes found' : 'No notes yet' }}</span>
        </div>
      </div>

      <footer class="notes-sidebar__foot">
        <span class="app-faint">Stored on this device</span>
      </footer>
    </aside>

    <section v-if="selectedNote" class="notes-editor">
      <header class="notes-editor__head">
        <div class="notes-editor__meta">
          <h2>{{ selectedNote.title }}</h2>
          <span>Edited {{ editedLabel }} · {{ wordCount }} words</span>
        </div>
        <button
          type="button"
          class="ui-button notes-delete"
          :class="{ 'ui-button--danger': deleteArmed }"
          :title="deleteArmed ? 'Click again to delete' : 'Delete note'"
          @click="requestDelete"
        >
          <Trash2 :size="14" />
          {{ deleteArmed ? 'Confirm delete' : 'Delete' }}
        </button>
      </header>

      <textarea
        ref="textareaRef"
        v-model="body"
        class="notes-textarea"
        placeholder="Start writing…"
        spellcheck="false"
        aria-label="Note content"
      />
    </section>

    <section v-else class="notes-empty app-empty">
      <FileText :size="28" />
      <div>
        <strong>{{ search ? 'No note selected' : 'Your notebook is empty' }}</strong>
        <p class="app-muted">
          {{
            search
              ? 'Try clearing the search or pick another note.'
              : 'Create your first note to start writing.'
          }}
        </p>
      </div>
      <button type="button" class="ui-button ui-button--primary" @click="createNote">
        <Plus :size="14" />
        New note
      </button>
    </section>
  </div>
</template>

<style scoped>
.notes {
  flex-direction: row;
  background: var(--surface-solid);
}

.notes-sidebar {
  display: flex;
  flex-direction: column;
  width: 256px;
  flex: none;
  min-height: 0;
  border-right: 1px solid var(--divider);
  background: color-mix(in srgb, var(--surface-raised) 55%, transparent);
}

.notes-sidebar__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 14px 14px 10px;
}

.notes-sidebar__head h1 {
  margin: 0;
  font-size: 15px;
  font-weight: 650;
  letter-spacing: -0.01em;
}

.notes-sidebar__head span {
  color: var(--text-faint);
  font-size: 9.5px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.notes-search {
  display: flex;
  align-items: center;
  gap: 7px;
  margin: 0 12px 10px;
  padding: 0 9px;
  border: 1px solid var(--border);
  border-radius: 9px;
  background: var(--field-bg);
  color: var(--text-faint);
}

.notes-search:focus-within {
  border-color: var(--accent-line);
}

.notes-search input {
  flex: 1;
  min-width: 0;
  height: 32px;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--text);
  font-size: 11.5px;
}

.notes-search input::placeholder {
  color: var(--text-faint);
}

.notes-search input::-webkit-search-cancel-button {
  display: none;
}

.notes-list {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 0 8px 8px;
}

.note-item {
  display: flex;
  flex-direction: column;
  gap: 3px;
  width: 100%;
  padding: 9px 10px;
  border: 1px solid transparent;
  border-radius: 9px;
  color: var(--text-soft);
  text-align: left;
  transition:
    background 0.13s ease,
    border-color 0.13s ease;
}

.note-item:hover {
  background: var(--surface-hover);
}

.note-item.is-active {
  border-color: color-mix(in srgb, var(--accent) 22%, transparent);
  background: var(--accent-soft);
}

.note-item__top {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.note-item__title {
  flex: 1;
  overflow: hidden;
  font-size: 11.5px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.note-item__date {
  flex: none;
  color: var(--text-faint);
  font-size: 9px;
}

.note-item__snippet {
  display: -webkit-box;
  overflow: hidden;
  color: var(--text-faint);
  font-size: 9.5px;
  line-height: 1.4;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.notes-list__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  padding: 30px 10px;
  color: var(--text-faint);
  font-size: 10.5px;
}

.notes-sidebar__foot {
  flex: none;
  padding: 9px 14px;
  border-top: 1px solid var(--divider);
  font-size: 9px;
  letter-spacing: 0.03em;
}

.notes-editor {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  background: var(--window-bg);
}

.notes-editor__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  flex: none;
  padding: 14px 18px 11px;
  border-bottom: 1px solid var(--divider);
}

.notes-editor__meta {
  min-width: 0;
}

.notes-editor__meta h2 {
  margin: 0;
  overflow: hidden;
  font-size: 14px;
  font-weight: 650;
  letter-spacing: -0.01em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.notes-editor__meta span {
  color: var(--text-faint);
  font-size: 9.5px;
}

.notes-delete {
  flex: none;
  min-height: 29px;
  padding: 5px 9px;
  font-size: 10.5px;
}

.notes-textarea {
  flex: 1;
  min-height: 0;
  padding: 20px 22px 32px;
  border: 0;
  outline: none;
  resize: none;
  background: transparent;
  color: var(--text);
  font-size: 13.5px;
  line-height: 1.75;
}

.notes-textarea::placeholder {
  color: var(--text-faint);
}

.notes-empty {
  gap: 12px;
}

.notes-empty strong {
  display: block;
  margin-bottom: 4px;
  color: var(--text-soft);
  font-size: 13px;
}

.notes-empty p {
  max-width: 260px;
  margin: 0;
  font-size: 11px;
}

@media (max-width: 640px) {
  .notes-sidebar {
    width: 200px;
  }

  .notes-item__snippet {
    -webkit-line-clamp: 1;
  }
}
</style>
