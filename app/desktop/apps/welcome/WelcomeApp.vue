<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useWebDesk } from '@webdesk/sdk'
import {
  ArrowRight,
  Check,
  Command,
  Copy,
  Cpu,
  Sparkles,
} from '@lucide/vue'
import { DESK_VERSION } from '~/core/constants'
import { useDesktop } from '~/composables/useDesktop'
import AppIcon from '~/components/desktop/AppIcon.vue'
import BrandMark from '~/components/desktop/BrandMark.vue'

const desktop = useDesktop()
const { clipboard } = useWebDesk()
const windows = desktop.windows
const settings = desktop.settings

const quickApps = computed(() =>
  desktop.apps.value.filter((app) => app.showInLauncher !== false),
)

const themeLabel = computed(() => {
  if (settings.theme === 'system') return 'System'
  return settings.theme === 'light' ? 'Light' : 'Dark'
})

const snippet = `import { defineDesktopApp } from '@webdesk/sdk'

export default defineDesktopApp({
  id: 'my-app',
  name: 'My App',
  icon: { name: 'sparkles', accent: '#8b7bff' },
  component: () => import('./MyApp.vue'),
  defaultSize: { width: 720, height: 480 },
})`

const copied = ref(false)
let copyTimer: ReturnType<typeof setTimeout> | undefined
let disposed = false

async function copySnippet(): Promise<void> {
  try {
    await clipboard.writeText(snippet)
    if (disposed) return
    copied.value = true
    if (copyTimer) clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
      copied.value = false
    }, 1800)
  } catch {
    // Clipboard access can be blocked; the snippet remains selectable.
  }
}

onBeforeUnmount(() => {
  disposed = true
  if (copyTimer) clearTimeout(copyTimer)
})
</script>

<template>
  <div class="app-root welcome">
    <div class="app-scroll">
      <div class="welcome-inner">
        <header class="welcome-hero">
          <div class="welcome-hero__aurora" aria-hidden="true" />

          <div class="welcome-hero__content">
            <div class="welcome-eyebrow">
              <BrandMark :size="34" />
              <span>WebDesk · Phase 1</span>
              <span class="welcome-eyebrow__dot" />
              <span class="app-faint">v{{ DESK_VERSION }}</span>
            </div>

            <h1>
              Your desktop,
              <span>on the web.</span>
            </h1>

            <p class="welcome-lede">
              A modular shell for building app-like experiences in the browser.
              Windows, launchers, themes and app contracts are separate layers,
              ready to grow into a reusable framework.
            </p>

            <div class="welcome-actions">
              <button
                type="button"
                class="ui-button ui-button--primary"
                @click="desktop.openApp('files')"
              >
                Browse the workspace
                <ArrowRight :size="15" />
              </button>
              <button
                type="button"
                class="ui-button"
                @click="desktop.openApp('terminal')"
              >
                Open terminal
              </button>
            </div>

            <dl class="welcome-stats">
              <div>
                <dt>Apps</dt>
                <dd>{{ desktop.apps.value.length }}</dd>
              </div>
              <div>
                <dt>Windows</dt>
                <dd>{{ windows.windows.length }}</dd>
              </div>
              <div>
                <dt>Accent</dt>
                <dd>{{ settings.accentPreset.label }}</dd>
              </div>
              <div>
                <dt>Theme</dt>
                <dd>{{ themeLabel }}</dd>
              </div>
            </dl>
          </div>

          <div class="welcome-preview" aria-hidden="true">
            <div class="preview-window preview-window--back">
              <div class="preview-bar">
                <span /><span /><span />
              </div>
              <div class="preview-lines">
                <i style="width: 72%" />
                <i style="width: 48%" />
                <i style="width: 60%" />
              </div>
            </div>

            <div class="preview-window preview-window--front">
              <div class="preview-bar">
                <span /><span /><span />
                <em>Workspace</em>
              </div>
              <div class="preview-apps">
                <AppIcon
                  v-for="app in quickApps.slice(0, 4)"
                  :key="app.id"
                  :name="app.icon.name"
                  :accent="app.icon.accent"
                  :size="30"
                />
              </div>
              <div class="preview-lines">
                <i style="width: 82%" />
                <i style="width: 64%" />
                <i style="width: 71%" />
              </div>
            </div>

            <div class="preview-glow" />
          </div>
        </header>

        <div class="welcome-grid">
          <section class="welcome-card welcome-card--apps">
            <header class="welcome-card__head">
              <div>
                <h2>
                  <Sparkles :size="15" />
                  Jump back in
                </h2>
                <p>Every registered app appears here automatically.</p>
              </div>
              <span class="welcome-pill">{{ quickApps.length }} apps</span>
            </header>

            <div class="quick-grid">
              <button
                v-for="app in quickApps"
                :key="app.id"
                type="button"
                class="quick-app"
                @click="desktop.openApp(app.id)"
              >
                <AppIcon
                  :name="app.icon.name"
                  :accent="app.icon.accent"
                  :size="34"
                />
                <span class="quick-app__text">
                  <strong>{{ app.name }}</strong>
                  <span>{{ app.description }}</span>
                </span>
              </button>
            </div>
          </section>

          <section class="welcome-card welcome-card--code">
            <header class="welcome-card__head">
              <div>
                <h2>
                  <Cpu :size="15" />
                  Built to be extended
                </h2>
                <p>One manifest is all an app needs.</p>
              </div>
              <button
                type="button"
                class="welcome-copy"
                :title="copied ? 'Copied' : 'Copy snippet'"
                @click="copySnippet"
              >
                <Check v-if="copied" :size="14" />
                <Copy v-else :size="14" />
                {{ copied ? 'Copied' : 'Copy' }}
              </button>
            </header>

            <pre class="welcome-code"><code>{{ snippet }}</code></pre>

            <ul class="welcome-benefits">
              <li>Typed app + window contracts</li>
              <li>Lazy-loaded application components</li>
              <li>Registry drives launchers automatically</li>
              <li>Layouts and settings persist locally</li>
            </ul>
          </section>

          <section class="welcome-card welcome-card--shortcuts">
            <header class="welcome-card__head">
              <div>
                <h2>
                  <Command :size="15" />
                  Shortcuts
                </h2>
                <p>Small details that make it feel like a desktop.</p>
              </div>
            </header>

            <ul class="shortcut-list">
              <li>
                <span><kbd class="ui-kbd">Ctrl</kbd><kbd class="ui-kbd">K</kbd></span>
                <span>Command palette</span>
              </li>
              <li>
                <span><kbd class="ui-kbd">Esc</kbd></span>
                <span>Dismiss overlays</span>
              </li>
              <li>
                <span class="shortcut-glyph">↔</span>
                <span>Drag a window by its title bar</span>
              </li>
              <li>
                <span class="shortcut-glyph">↑</span>
                <span>Drop at the top edge to maximize</span>
              </li>
              <li>
                <span class="shortcut-glyph">⌁</span>
                <span>Right-click the desktop for actions</span>
              </li>
            </ul>
          </section>

          <section class="welcome-roadmap">
            <span class="welcome-roadmap__badge">Next</span>
            <p>
              Phase 2 extracts the kernel into a reusable package, then adds a
              plugin system, command registry and an app SDK for third-party
              experiences.
            </p>
            <span class="app-faint">See <code>docs/ROADMAP.md</code></span>
          </section>
        </div>

        <footer class="welcome-footer">
          <span>Built with Nuxt · Vue · Pinia</span>
          <span class="app-faint">WebDesk {{ DESK_VERSION }}</span>
        </footer>
      </div>
    </div>
  </div>
</template>

<style scoped>
.welcome {
  background:
    radial-gradient(
      120% 80% at 100% 0%,
      color-mix(in srgb, var(--accent) 7%, transparent),
      transparent 60%
    ),
    var(--surface-solid);
}

.welcome-inner {
  max-width: 980px;
  margin: 0 auto;
  padding: 22px 24px 28px;
}

.welcome-hero {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(240px, 0.8fr);
  gap: 24px;
  overflow: hidden;
  padding: 28px;
  border: 1px solid var(--border);
  border-radius: 20px;
  background:
    linear-gradient(
      135deg,
      color-mix(in srgb, var(--accent) 12%, transparent),
      transparent 44%
    ),
    color-mix(in srgb, var(--surface-solid) 55%, transparent);
  box-shadow: var(--shadow-soft);
}

.welcome-hero__aurora {
  position: absolute;
  top: -40%;
  right: -15%;
  width: 420px;
  height: 420px;
  border-radius: 50%;
  background: radial-gradient(
    circle,
    color-mix(in srgb, var(--accent) 38%, transparent),
    transparent 68%
  );
  filter: blur(30px);
  opacity: 0.55;
  pointer-events: none;
}

.welcome-hero__content {
  position: relative;
  z-index: 1;
  min-width: 0;
}

.welcome-eyebrow {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-bottom: 16px;
  color: var(--text-muted);
  font-size: 10.5px;
  font-weight: 650;
  letter-spacing: 0.09em;
  text-transform: uppercase;
}

.welcome-eyebrow__dot {
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: var(--text-faint);
}

.welcome-hero h1 {
  max-width: 480px;
  margin: 0;
  font-size: clamp(30px, 4.2vw, 46px);
  font-weight: 650;
  letter-spacing: -0.035em;
  line-height: 1.02;
}

.welcome-hero h1 span {
  display: block;
  background: linear-gradient(
    100deg,
    var(--accent),
    color-mix(in srgb, var(--accent) 55%, #22d3ee 45%)
  );
  background-clip: text;
  -webkit-background-clip: text;
  color: transparent;
}

.welcome-lede {
  max-width: 470px;
  margin: 14px 0 0;
  color: var(--text-muted);
  font-size: 12.5px;
  line-height: 1.65;
}

.welcome-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 20px;
}

.welcome-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 22px;
  margin: 24px 0 0;
}

.welcome-stats div {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.welcome-stats dt {
  color: var(--text-faint);
  font-size: 9px;
  font-weight: 650;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.welcome-stats dd {
  margin: 0;
  color: var(--text-soft);
  font-size: 13px;
  font-weight: 600;
}

/* Preview */
.welcome-preview {
  position: relative;
  min-height: 230px;
}

.preview-window {
  position: absolute;
  border: 1px solid var(--border-strong);
  border-radius: 12px;
  background: color-mix(in srgb, var(--surface-solid) 78%, transparent);
  box-shadow: 0 24px 60px -24px rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(16px);
  overflow: hidden;
}

.preview-window--back {
  top: 4px;
  left: 8px;
  width: 78%;
  height: 170px;
  transform: rotate(-3deg);
  opacity: 0.7;
}

.preview-window--front {
  top: 48px;
  left: 42px;
  width: 80%;
  height: 196px;
  transform: rotate(1.5deg);
  border-color: color-mix(in srgb, var(--accent) 24%, var(--border-strong));
}

.preview-bar {
  display: flex;
  align-items: center;
  gap: 4px;
  height: 25px;
  padding: 0 8px;
  border-bottom: 1px solid var(--divider);
  background: var(--window-titlebar);
}

.preview-bar span {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--text-faint);
  opacity: 0.5;
}

.preview-bar span:first-child {
  background: #ff6b81;
  opacity: 0.9;
}

.preview-bar span:nth-child(2) {
  background: #fbbf24;
  opacity: 0.9;
}

.preview-bar span:nth-child(3) {
  background: #34d399;
  opacity: 0.9;
}

.preview-bar em {
  margin-left: auto;
  color: var(--text-faint);
  font-size: 8px;
  font-style: normal;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.preview-apps {
  display: flex;
  gap: 7px;
  padding: 12px 12px 4px;
}

.preview-lines {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px;
}

.preview-lines i {
  display: block;
  height: 5px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--text-muted) 22%, transparent);
}

.preview-glow {
  position: absolute;
  right: -30px;
  bottom: -30px;
  width: 160px;
  height: 160px;
  border-radius: 50%;
  background: var(--accent-glow);
  filter: blur(50px);
  opacity: 0.55;
}

/* Cards */
.welcome-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
  gap: 14px;
  margin-top: 14px;
}

.welcome-card {
  padding: 16px;
  border: 1px solid var(--border);
  border-radius: 16px;
  background: color-mix(in srgb, var(--surface-raised) 65%, transparent);
}

.welcome-card--apps {
  grid-column: 1 / -1;
}

.welcome-card--code {
  min-width: 0;
}

.welcome-card__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.welcome-card__head h2 {
  display: flex;
  align-items: center;
  gap: 7px;
  margin: 0;
  font-size: 13px;
  font-weight: 650;
  letter-spacing: 0.005em;
}

.welcome-card__head h2 svg {
  color: var(--accent);
}

.welcome-card__head p {
  margin: 3px 0 0;
  color: var(--text-muted);
  font-size: 10.5px;
}

.welcome-pill {
  flex: none;
  padding: 3px 8px;
  border: 1px solid var(--border);
  border-radius: 999px;
  color: var(--text-muted);
  font-size: 9.5px;
  font-weight: 600;
  letter-spacing: 0.04em;
}

.quick-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}

.quick-app {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  padding: 9px 10px;
  border: 1px solid transparent;
  border-radius: 11px;
  color: var(--text-soft);
  text-align: left;
  transition:
    background 0.14s ease,
    border-color 0.14s ease;
}

.quick-app:hover {
  border-color: var(--border);
  background: var(--surface-hover);
}

.quick-app__text {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.quick-app__text strong {
  font-size: 11.5px;
  font-weight: 600;
}

.quick-app__text span {
  overflow: hidden;
  color: var(--text-faint);
  font-size: 9.5px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.welcome-copy {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex: none;
  padding: 5px 8px;
  border: 1px solid var(--border);
  border-radius: 7px;
  color: var(--text-muted);
  font-size: 10px;
  font-weight: 600;
  transition:
    background 0.14s ease,
    color 0.14s ease;
}

.welcome-copy:hover {
  background: var(--surface-hover);
  color: var(--text);
}

.welcome-code {
  overflow: auto;
  margin: 0;
  padding: 13px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: color-mix(in srgb, var(--bg) 55%, transparent);
  color: var(--text-soft);
  font-family: var(--font-mono);
  font-size: 10.5px;
  line-height: 1.65;
}

.welcome-benefits {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 5px 12px;
  margin: 12px 0 0;
  padding: 0;
  list-style: none;
}

.welcome-benefits li {
  position: relative;
  padding-left: 15px;
  color: var(--text-muted);
  font-size: 10px;
}

.welcome-benefits li::before {
  content: '';
  position: absolute;
  top: 6px;
  left: 2px;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--accent);
  box-shadow: 0 0 8px var(--accent-glow);
}

.shortcut-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.shortcut-list li {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 27px;
  color: var(--text-muted);
  font-size: 10.5px;
}

.shortcut-list li > span:first-child {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  width: 54px;
  flex: none;
  justify-content: flex-start;
}

.shortcut-glyph {
  color: var(--text-faint);
  font-size: 14px;
  line-height: 1;
}

.welcome-roadmap {
  display: flex;
  align-items: center;
  gap: 10px;
  grid-column: 1 / -1;
  padding: 11px 14px;
  border: 1px dashed var(--border-strong);
  border-radius: 13px;
  color: var(--text-muted);
  font-size: 10.5px;
}

.welcome-roadmap p {
  flex: 1;
  margin: 0;
}

.welcome-roadmap code {
  color: var(--text-muted);
  font-family: var(--font-mono);
  font-size: 9.5px;
}

.welcome-roadmap__badge {
  flex: none;
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.welcome-footer {
  display: flex;
  justify-content: space-between;
  margin-top: 18px;
  padding: 0 4px;
  color: var(--text-faint);
  font-size: 9.5px;
  letter-spacing: 0.03em;
}

@media (max-width: 720px) {
  .welcome-hero {
    grid-template-columns: 1fr;
  }

  .welcome-preview {
    display: none;
  }

  .welcome-grid {
    grid-template-columns: 1fr;
  }

  .welcome-card--apps,
  .welcome-roadmap {
    grid-column: auto;
  }

  .quick-grid {
    grid-template-columns: 1fr 1fr;
  }

  .welcome-inner {
    padding: 16px;
  }

  .welcome-hero {
    padding: 20px;
  }
}
</style>
