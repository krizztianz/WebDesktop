<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from 'vue'
import { DESK_VERSION, ACCENTS, WALLPAPERS } from '~/core/constants'
import { useDesktop } from '~/composables/useDesktop'
import { useWindowContext } from '~/composables/useWindowContext'
import type { AccentId, ThemeMode, WallpaperId } from '~/core/types'

type Tone = 'default' | 'muted' | 'accent' | 'error' | 'success' | 'command'

interface TerminalLine {
  id: number
  text: string
  tone: Tone
}

interface CommandDefinition {
  usage: string
  description: string
  run: (args: string[]) => void
}

const desktop = useDesktop()
const windows = desktop.windows
const settings = desktop.settings
const win = useWindowContext()

const prompt = 'guest@webdesk:~$'
const outputRef = ref<HTMLElement | null>(null)
const inputRef = ref<HTMLInputElement | null>(null)
const input = ref('')
const history = ref<string[]>([])
const historyIndex = ref(-1)
const lines = ref<TerminalLine[]>([])
let lineCounter = 0

function write(text = '', tone: Tone = 'default'): void {
  lineCounter += 1
  lines.value.push({ id: lineCounter, text, tone })
}

function scrollToBottom(): void {
  nextTick(() => {
    if (outputRef.value) {
      outputRef.value.scrollTop = outputRef.value.scrollHeight
    }
  })
}

watch(lines, scrollToBottom, { deep: true })

const themes: ThemeMode[] = ['dark', 'light', 'system']

const commands: Record<string, CommandDefinition> = {
  help: {
    usage: 'help',
    description: 'Show the available commands',
    run: () => {
      write('Available commands', 'accent')
      for (const command of Object.values(commands)) {
        write(`  ${command.usage.padEnd(22)}${command.description}`)
      }
      write('')
      write('Tip: Tab completes command names.', 'muted')
    },
  },
  apps: {
    usage: 'apps',
    description: 'List installed applications',
    run: () => {
      write('Installed applications', 'accent')
      for (const app of desktop.apps.value) {
        write(
          `  ${app.id.padEnd(12)} ${app.name} — ${app.description ?? 'No description'}`,
        )
      }
    },
  },
  open: {
    usage: 'open <app-id>',
    description: 'Launch an installed application',
    run: (args) => {
      const id = args[0]

      if (!id) {
        write('Usage: open <app-id>. Run "apps" to see the list.', 'muted')
        return
      }

      const app = desktop.getApp(id)
      if (!app) {
        write(`Unknown application "${id}".`, 'error')
        return
      }

      desktop.openApp(id)
      write(`Launching ${app.name}…`, 'success')
    },
  },
  theme: {
    usage: 'theme <dark|light|system>',
    description: 'Change the desktop colour scheme',
    run: (args) => {
      const value = args[0] as ThemeMode | undefined

      if (!value || !themes.includes(value)) {
        write(`Usage: theme ${themes.join(' | ')}`, 'muted')
        return
      }

      settings.theme = value
      write(`Colour scheme set to ${value}.`, 'success')
    },
  },
  accent: {
    usage: 'accent <name>',
    description: 'Change the accent colour',
    run: (args) => {
      const value = args[0] as AccentId | undefined
      const match = ACCENTS.find((accent) => accent.id === value)

      if (!match) {
        write(
          `Usage: accent ${ACCENTS.map((accent) => accent.id).join(' | ')}`,
          'muted',
        )
        return
      }

      settings.accent = match.id
      write(`Accent set to ${match.label}.`, 'success')
    },
  },
  wallpaper: {
    usage: 'wallpaper <name>',
    description: 'Change the desktop wallpaper',
    run: (args) => {
      const value = args[0] as WallpaperId | undefined
      const match = WALLPAPERS.find((wallpaper) => wallpaper.id === value)

      if (!match) {
        write(
          `Usage: wallpaper ${WALLPAPERS.map((wallpaper) => wallpaper.id).join(' | ')}`,
          'muted',
        )
        return
      }

      settings.wallpaper = match.id
      write(`Wallpaper set to ${match.label}.`, 'success')
    },
  },
  sysinfo: {
    usage: 'sysinfo',
    description: 'Show desktop and viewport information',
    run: () => {
      write('WebDesk', 'accent')
      write(`  version    ${DESK_VERSION}`)
      write(`  apps       ${desktop.apps.value.length} installed`)
      write(`  windows    ${windows.windows.length} open`)
      write(
        `  theme      ${settings.theme} (${document.documentElement.dataset.theme})`,
      )
      write(`  accent     ${settings.accentPreset.label}`)
      write(`  wallpaper  ${settings.wallpaperPreset.label}`)
      write(`  viewport   ${window.innerWidth} × ${window.innerHeight}`)
      write(`  platform   ${navigator.platform}`)
    },
  },
  date: {
    usage: 'date',
    description: 'Print the current date and time',
    run: () => write(new Date().toString()),
  },
  echo: {
    usage: 'echo <text>',
    description: 'Print text back to the terminal',
    run: (args) => write(args.join(' ')),
  },
  whoami: {
    usage: 'whoami',
    description: 'Print the current user',
    run: () => write('guest'),
  },
  about: {
    usage: 'about',
    description: 'About this desktop',
    run: () => {
      write('WebDesk — a modular desktop environment for the web.', 'accent')
      write('')
      write(
        'Built with Nuxt, Vue and Pinia. Apps are registered through a small',
      )
      write('typed manifest and hosted by an independent window manager.')
      write('')
      write('Type "apps" to explore, or "help" for every command.', 'muted')
    },
  },
  clear: {
    usage: 'clear',
    description: 'Clear the terminal output',
    run: () => {
      lines.value = []
    },
  },
  close: {
    usage: 'close',
    description: 'Close this terminal window',
    run: () => {
      win.close()
    },
  },
}

function execute(raw: string): void {
  const command = raw.trim()

  if (!command) {
    input.value = ''
    return
  }

  write(`${prompt} ${command}`, 'command')
  input.value = ''

  if (history.value.at(-1) !== command) {
    history.value.push(command)
  }
  historyIndex.value = -1

  const [name = '', ...args] = command.split(/\s+/)
  const definition = commands[name.toLowerCase()]

  if (!definition) {
    write(`command not found: ${name}`, 'error')
    write('Type "help" to see the available commands.', 'muted')
    scrollToBottom()
    return
  }

  try {
    definition.run(args)
  } catch (error) {
    write(
      `Command failed: ${error instanceof Error ? error.message : String(error)}`,
      'error',
    )
  }

  scrollToBottom()
}

function onKeydown(event: KeyboardEvent): void {
  switch (event.key) {
    case 'Enter':
      event.preventDefault()
      execute(input.value)
      break
    case 'ArrowUp': {
      event.preventDefault()
      if (!history.value.length) return
      historyIndex.value =
        historyIndex.value === -1
          ? history.value.length - 1
          : Math.max(0, historyIndex.value - 1)
      input.value = history.value[historyIndex.value] ?? ''
      break
    }
    case 'ArrowDown': {
      event.preventDefault()
      if (historyIndex.value === -1) return
      historyIndex.value += 1
      if (historyIndex.value >= history.value.length) {
        historyIndex.value = -1
        input.value = ''
      } else {
        input.value = history.value[historyIndex.value] ?? ''
      }
      break
    }
    case 'Tab': {
      event.preventDefault()
      const prefix = input.value.trim()
      if (!prefix || prefix.includes(' ')) return
      const matches = Object.keys(commands).filter((name) =>
        name.startsWith(prefix),
      )
      if (matches.length === 1) {
        input.value = `${matches[0]} `
      } else if (matches.length > 1) {
        write(matches.join('  '), 'muted')
      }
      break
    }
    case 'l':
      if (event.ctrlKey) {
        event.preventDefault()
        lines.value = []
      }
      break
  }
}

function focusInput(): void {
  inputRef.value?.focus()
}

onMounted(() => {
  write(`WebDesk Terminal v${DESK_VERSION}`, 'accent')
  write('A command-driven view of the desktop kernel.', 'muted')
  write('')
  write('Type "help" to see what is available.', 'default')
  write('')
  scrollToBottom()
  focusInput()
})
</script>

<template>
  <div class="app-root terminal" @pointerdown="focusInput">
    <header class="terminal-head">
      <span class="terminal-dots" aria-hidden="true">
        <i /><i /><i />
      </span>
      <span class="terminal-title">guest@webdesk — shell</span>
      <span class="terminal-badge">connected</span>
    </header>

    <div ref="outputRef" class="terminal-output" aria-live="polite">
      <p
        v-for="line in lines"
        :key="line.id"
        class="terminal-line"
        :class="`tone-${line.tone}`"
      >
        {{ line.text || '\u00a0' }}
      </p>
    </div>

    <label class="terminal-input-row">
      <span class="terminal-prompt">{{ prompt }}</span>
      <input
        ref="inputRef"
        v-model="input"
        type="text"
        class="terminal-input"
        aria-label="Terminal command input"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        @keydown="onKeydown"
      />
    </label>

    <footer class="terminal-status">
      <span>guest@webdesk</span>
      <span>UTF-8</span>
      <span>WebDesk {{ DESK_VERSION }}</span>
    </footer>
  </div>
</template>

<style scoped>
.terminal {
  background:
    radial-gradient(
      120% 90% at 85% 0%,
      rgba(45, 212, 191, 0.06),
      transparent 55%
    ),
    #070a10;
  color: #cbd6e4;
  font-family: var(--font-mono);
}

.terminal-head {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: none;
  height: 32px;
  padding: 0 12px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.14);
  background: rgba(255, 255, 255, 0.025);
}

.terminal-dots {
  display: inline-flex;
  gap: 5px;
}

.terminal-dots i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #fb7185;
}

.terminal-dots i:nth-child(2) {
  background: #fbbf24;
}

.terminal-dots i:nth-child(3) {
  background: #34d399;
}

.terminal-title {
  color: #94a3b8;
  font-size: 10px;
  letter-spacing: 0.02em;
}

.terminal-badge {
  margin-left: auto;
  padding: 1px 7px;
  border: 1px solid rgba(52, 211, 153, 0.3);
  border-radius: 999px;
  color: #34d399;
  font-size: 8.5px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.terminal-output {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 12px 14px 8px;
  font-size: 11px;
  line-height: 1.65;
  scrollbar-color: rgba(148, 163, 184, 0.3) transparent;
}

.terminal-line {
  margin: 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.tone-default {
  color: #cbd6e4;
}

.tone-muted {
  color: #7c8ba1;
}

.tone-accent {
  color: #5eead4;
}

.tone-success {
  color: #86efac;
}

.tone-error {
  color: #fb7185;
}

.tone-command {
  margin-top: 6px;
  color: #93c5fd;
}

.terminal-input-row {
  display: flex;
  align-items: center;
  gap: 9px;
  flex: none;
  padding: 6px 14px 10px;
}

.terminal-prompt {
  flex: none;
  color: #5eead4;
  font-size: 11px;
  font-weight: 600;
}

.terminal-input {
  flex: 1;
  min-width: 0;
  height: 22px;
  padding: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: #e2e8f0;
  caret-color: #5eead4;
  font-family: var(--font-mono);
  font-size: 11px;
}

.terminal-status {
  display: flex;
  gap: 14px;
  flex: none;
  padding: 4px 14px;
  border-top: 1px solid rgba(148, 163, 184, 0.12);
  color: #5c6b80;
  font-size: 8.5px;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.terminal-status span:last-child {
  margin-left: auto;
}
</style>
