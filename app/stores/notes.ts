import { ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { STORAGE_KEYS } from '~/core/constants'
import { readStorage, writeStorage } from '~/core/storage'

export interface DesktopNote {
  id: string
  title: string
  body: string
  createdAt: number
  updatedAt: number
}

const HOUR = 60 * 60 * 1000

function seedNotes(): DesktopNote[] {
  const now = Date.now()

  return [
    {
      id: 'note-welcome',
      title: 'Welcome to WebDesk',
      body: `# Welcome to WebDesk

This is a real desktop environment running in a browser tab. Everything is
built from small, replaceable parts.

A few things to try:

- Double-click a desktop icon to launch an app
- Drag a window by its title bar, resize it from any edge
- Drag a window to the top edge to maximize it
- Right-click the desktop for quick actions
- Press Ctrl/Cmd + K to open the command palette
- Toggle dark and light mode from Settings → Appearance

The Notes app stores your writing in localStorage, so this scratch space
survives a refresh.`,
      createdAt: now - 26 * HOUR,
      updatedAt: now - 26 * HOUR,
    },
    {
      id: 'note-ideas',
      title: 'Ideas for WebDesk',
      body: `# Ideas for WebDesk

- Virtual desktops / workspaces
- Window snapping previews and tiling layouts
- App SDK with file system, dialogs and notifications
- Installable third-party apps loaded at runtime
- Multi-window drag groups and docking

The current phase focuses on a clean kernel: app registry, window manager,
settings and a polished shell.`,
      createdAt: now - 8 * HOUR,
      updatedAt: now - 8 * HOUR,
    },
    {
      id: 'note-scratch',
      title: 'Scratchpad',
      body: `Quick notes

- Review the architecture docs
- Try building a custom app
- Experiment with the accent colours`,
      createdAt: now - 2 * HOUR,
      updatedAt: now - 2 * HOUR,
    },
  ]
}

function deriveTitle(body: string): string {
  const firstLine = body
    .split('\n')
    .map((line) => line.replace(/^#+\s*/, '').trim())
    .find(Boolean)

  return (firstLine ?? 'Untitled note').slice(0, 64)
}

function createId(): string {
  return `note-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 7)}`
}

export const useNotesStore = defineStore('notes', () => {
  const saved = readStorage<DesktopNote[] | null>(STORAGE_KEYS.notes, null)
  const notes = ref<DesktopNote[]>(
    Array.isArray(saved) ? saved : seedNotes(),
  )

  watch(
    notes,
    (value) => writeStorage(STORAGE_KEYS.notes, value),
    { deep: true, immediate: true },
  )

  const sortedNotes = () => [...notes.value].sort((a, b) => b.updatedAt - a.updatedAt)

  function findNote(id: string): DesktopNote | undefined {
    return notes.value.find((note) => note.id === id)
  }

  function createNote(body = ''): string {
    const now = Date.now()
    const note: DesktopNote = {
      id: createId(),
      title: deriveTitle(body),
      body,
      createdAt: now,
      updatedAt: now,
    }

    notes.value.unshift(note)
    return note.id
  }

  function updateNote(id: string, body: string): void {
    const note = findNote(id)
    if (!note) return

    note.body = body
    note.title = deriveTitle(body)
    note.updatedAt = Date.now()
  }

  function removeNote(id: string): void {
    notes.value = notes.value.filter((note) => note.id !== id)
  }

  return {
    notes,
    sortedNotes,
    findNote,
    createNote,
    updateNote,
    removeNote,
  }
})
