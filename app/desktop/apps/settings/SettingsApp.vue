<script setup lang="ts">
import { computed, inject, onBeforeUnmount, ref } from 'vue'
import {
  Check,
  Info,
  LayoutGrid,
  Minus,
  Monitor,
  Moon,
  Palette,
  RotateCcw,
  Sun,
} from '@lucide/vue'
import { ACCENTS, DESK_VERSION, STORAGE_KEYS, WALLPAPERS } from '~/core/constants'
import { removeStorage } from '~/core/storage'
import type { ThemeMode } from '~/core/types'
import { useDesktop } from '~/composables/useDesktop'
import { DESKTOP_SESSION_RESET } from '~/composables/useDesktopSession'
import ToggleSwitch from '~/components/ui/ToggleSwitch.vue'
import BrandMark from '~/components/desktop/BrandMark.vue'

type Section = 'appearance' | 'desktop' | 'about'

const desktop = useDesktop()
const windows = desktop.windows
const settings = desktop.settings
const cancelSessionSave = inject(DESKTOP_SESSION_RESET, undefined)

const section = ref<Section>('appearance')
const resetArmed = ref(false)
let resetTimer: ReturnType<typeof setTimeout> | undefined

const themeOptions: Array<{
  id: ThemeMode
  label: string
  icon: typeof Moon
}> = [
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'system', label: 'System', icon: Monitor },
]

const navItems = [
  { id: 'appearance' as const, label: 'Appearance', icon: Palette },
  { id: 'desktop' as const, label: 'Desktop', icon: Monitor },
  { id: 'about' as const, label: 'About', icon: Info },
]

const viewport = computed(() =>
  typeof window === 'undefined'
    ? '—'
    : `${window.innerWidth} × ${window.innerHeight}`,
)
const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
const platform =
  typeof navigator === 'undefined' ? 'Browser' : navigator.platform || 'Browser'

function requestReset(): void {
  if (!resetArmed.value) {
    resetArmed.value = true
    if (resetTimer) clearTimeout(resetTimer)
    resetTimer = setTimeout(() => {
      resetArmed.value = false
    }, 3000)
    return
  }

  if (resetTimer) clearTimeout(resetTimer)
  if (cancelSessionSave) cancelSessionSave()
  else removeStorage(STORAGE_KEYS.session)
  removeStorage(STORAGE_KEYS.settings)
  window.location.reload()
}

onBeforeUnmount(() => {
  if (resetTimer) clearTimeout(resetTimer)
})
</script>

<template>
  <div class="app-root settings">
    <aside class="settings-nav">
      <header class="settings-brand">
        <BrandMark :size="30" />
        <div>
          <strong>Settings</strong>
          <span>WebDesk {{ DESK_VERSION }}</span>
        </div>
      </header>

      <nav class="settings-nav__list" aria-label="Settings sections">
        <button
          v-for="item in navItems"
          :key="item.id"
          type="button"
          class="settings-nav__item"
          :class="{ 'is-active': section === item.id }"
          @click="section = item.id"
        >
          <component :is="item.icon" :size="15" :stroke-width="1.8" />
          {{ item.label }}
        </button>
      </nav>

      <footer class="settings-nav__foot">
        <span class="app-faint">Preferences are saved locally</span>
      </footer>
    </aside>

    <div class="settings-content app-scroll">
      <div class="settings-section">
        <template v-if="section === 'appearance'">
          <header class="settings-heading">
            <h2>Appearance</h2>
            <p>Theme, accent and wallpaper adjust instantly.</p>
          </header>

          <section class="settings-group">
            <div class="settings-group__head">
              <h3>Theme</h3>
              <span>Colour scheme</span>
            </div>

            <div class="theme-grid">
              <button
                v-for="option in themeOptions"
                :key="option.id"
                type="button"
                class="theme-option"
                :class="{ 'is-active': settings.theme === option.id }"
                @click="settings.theme = option.id"
              >
                <span class="theme-preview" :data-preview-theme="option.id">
                  <span class="theme-preview__bar" />
                  <span class="theme-preview__body">
                    <i /><i /><i />
                  </span>
                  <span class="theme-preview__dock" />
                </span>
                <span class="theme-option__label">
                  <component :is="option.icon" :size="13" />
                  {{ option.label }}
                </span>
                <Check
                  v-if="settings.theme === option.id"
                  :size="13"
                  class="theme-option__check"
                />
              </button>
            </div>
          </section>

          <section class="settings-group">
            <div class="settings-group__head">
              <h3>Accent colour</h3>
              <span>{{ settings.accentPreset.label }}</span>
            </div>

            <div class="accent-row">
              <button
                v-for="accent in ACCENTS"
                :key="accent.id"
                type="button"
                class="accent-swatch"
                :class="{ 'is-active': settings.accent === accent.id }"
                :style="{ '--swatch': accent.color, '--swatch-ink': accent.ink }"
                :aria-label="`Use ${accent.label} accent`"
                :title="accent.label"
                @click="settings.accent = accent.id"
              >
                <Check
                  v-if="settings.accent === accent.id"
                  :size="14"
                  :stroke-width="2.4"
                />
              </button>
            </div>
          </section>

          <section class="settings-group">
            <div class="settings-group__head">
              <h3>Wallpaper</h3>
              <span>{{ settings.wallpaperPreset.label }}</span>
            </div>

            <div class="wallpaper-grid">
              <button
                v-for="wallpaper in WALLPAPERS"
                :key="wallpaper.id"
                type="button"
                class="wallpaper-option"
                :class="{ 'is-active': settings.wallpaper === wallpaper.id }"
                @click="settings.wallpaper = wallpaper.id"
              >
                <span
                  class="wallpaper-preview"
                  :data-wallpaper-preview="wallpaper.id"
                >
                  <Check
                    v-if="settings.wallpaper === wallpaper.id"
                    :size="13"
                    class="wallpaper-check"
                  />
                </span>
                <span class="wallpaper-option__text">
                  <strong>{{ wallpaper.label }}</strong>
                  <span>{{ wallpaper.description }}</span>
                </span>
              </button>
            </div>
          </section>
        </template>

        <template v-else-if="section === 'desktop'">
          <header class="settings-heading">
            <h2>Desktop</h2>
            <p>Control motion, session restore and window layout.</p>
          </header>

          <section class="settings-group">
            <div class="settings-group__head">
              <h3>Behaviour</h3>
              <span>Applies immediately</span>
            </div>

            <div class="setting-row">
              <div class="setting-row__text">
                <strong>Interface animations</strong>
                <span>Window transitions, overlays and wallpaper motion.</span>
              </div>
              <ToggleSwitch v-model="settings.animations" label="Interface animations" />
            </div>

            <div class="setting-row">
              <div class="setting-row__text">
                <strong>Restore windows on reload</strong>
                <span>Reopen the previous session, including positions.</span>
              </div>
              <ToggleSwitch
                v-model="settings.restoreSession"
                label="Restore windows on reload"
              />
            </div>

            <div class="setting-row">
              <div class="setting-row__text">
                <strong>24-hour clock</strong>
                <span>Use a 24-hour format in the taskbar.</span>
              </div>
              <ToggleSwitch v-model="settings.clock24h" label="24-hour clock" />
            </div>
          </section>

          <section class="settings-group">
            <div class="settings-group__head">
              <h3>Window layout</h3>
              <span>{{ windows.windows.length }} windows open</span>
            </div>

            <div class="settings-actions">
              <button
                type="button"
                class="ui-button"
                :disabled="!windows.hasVisibleWindows"
                @click="windows.arrangeWindows()"
              >
                <LayoutGrid :size="14" />
                Arrange windows
              </button>
              <button
                type="button"
                class="ui-button"
                :disabled="!windows.hasVisibleWindows"
                @click="windows.minimizeAll()"
              >
                <Minus :size="14" />
                Show desktop
              </button>
            </div>
          </section>

          <section class="settings-group settings-group--danger">
            <div class="settings-group__head">
              <h3>Reset desktop</h3>
              <span>Careful</span>
            </div>
            <div class="setting-row">
              <div class="setting-row__text">
                <strong>Reset appearance and layout</strong>
                <span>
                  Clears theme, wallpaper and the saved window session. Notes
                  are kept.
                </span>
              </div>
              <button
                type="button"
                class="ui-button"
                :class="{ 'ui-button--danger': resetArmed }"
                @click="requestReset"
              >
                <RotateCcw :size="14" />
                {{ resetArmed ? 'Click again to reset' : 'Reset' }}
              </button>
            </div>
          </section>
        </template>

        <template v-else>
          <header class="settings-heading">
            <h2>About</h2>
            <p>A modular desktop environment built with Nuxt and Vue.</p>
          </header>

          <section class="about-hero">
            <BrandMark :size="46" />
            <div>
              <h3>WebDesk</h3>
              <span>Version {{ DESK_VERSION }} · Phase 1 foundation</span>
            </div>
          </section>

          <section class="settings-group">
            <div class="settings-group__head">
              <h3>Environment</h3>
              <span>Read-only</span>
            </div>

            <dl class="about-list">
              <div><dt>Runtime</dt><dd>Nuxt · Vue · Pinia</dd></div>
              <div><dt>Apps registered</dt><dd>{{ desktop.apps.value.length }}</dd></div>
              <div><dt>Windows open</dt><dd>{{ windows.windows.length }}</dd></div>
              <div><dt>Viewport</dt><dd>{{ viewport }}</dd></div>
              <div><dt>Platform</dt><dd>{{ platform }}</dd></div>
              <div><dt>Timezone</dt><dd>{{ timeZone }}</dd></div>
              <div><dt>Persistence</dt><dd>localStorage</dd></div>
            </dl>
          </section>

          <section class="settings-group">
            <div class="settings-group__head">
              <h3>Architecture</h3>
              <span>Layers</span>
            </div>
            <ul class="arch-list">
              <li><strong>Registry</strong> — typed app manifests and lazy components.</li>
              <li><strong>Window manager</strong> — layout, focus, z-order and sessions.</li>
              <li><strong>Shell</strong> — desktop, taskbar, launcher and palette.</li>
              <li><strong>Apps</strong> — isolated SFCs with a window-scoped API.</li>
            </ul>
            <button
              type="button"
              class="ui-button"
              @click="desktop.openApp('welcome')"
            >
              Open the welcome tour
            </button>
          </section>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.settings {
  flex-direction: row;
  background: var(--surface-solid);
}

.settings-nav {
  display: flex;
  flex-direction: column;
  flex: none;
  width: 196px;
  border-right: 1px solid var(--divider);
  background: color-mix(in srgb, var(--surface-raised) 40%, transparent);
}

.settings-brand {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 15px 14px 14px;
}

.settings-brand div {
  display: flex;
  flex-direction: column;
  line-height: 1.25;
}

.settings-brand strong {
  font-size: 12.5px;
  font-weight: 650;
}

.settings-brand span {
  color: var(--text-faint);
  font-size: 9px;
}

.settings-nav__list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 2px 8px;
}

.settings-nav__item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 8px 9px;
  border: 1px solid transparent;
  border-radius: 8px;
  color: var(--text-muted);
  font-size: 11.5px;
  font-weight: 500;
  text-align: left;
  transition:
    background 0.13s ease,
    color 0.13s ease;
}

.settings-nav__item:hover {
  background: var(--surface-hover);
  color: var(--text);
}

.settings-nav__item.is-active {
  border-color: color-mix(in srgb, var(--accent) 20%, transparent);
  background: var(--accent-soft);
  color: var(--text);
}

.settings-nav__item.is-active svg {
  color: var(--accent);
}

.settings-nav__foot {
  margin-top: auto;
  padding: 12px 14px;
  border-top: 1px solid var(--divider);
  font-size: 8.5px;
  line-height: 1.5;
}

.settings-content {
  min-width: 0;
  background:
    radial-gradient(
      110% 70% at 100% 0%,
      color-mix(in srgb, var(--accent) 6%, transparent),
      transparent 60%
    ),
    transparent;
}

.settings-section {
  max-width: 660px;
  margin: 0 auto;
  padding: 22px 24px 32px;
}

.settings-heading {
  margin-bottom: 18px;
}

.settings-heading h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 650;
  letter-spacing: -0.02em;
}

.settings-heading p {
  margin: 4px 0 0;
  color: var(--text-muted);
  font-size: 11.5px;
}

.settings-group {
  margin-bottom: 14px;
  padding: 14px 16px;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: color-mix(in srgb, var(--surface-raised) 60%, transparent);
}

.settings-group__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 12px;
}

.settings-group__head h3 {
  margin: 0;
  font-size: 12px;
  font-weight: 650;
}

.settings-group__head span {
  color: var(--text-faint);
  font-size: 9px;
  letter-spacing: 0.03em;
}

.settings-group--danger {
  border-color: color-mix(in srgb, var(--danger) 24%, var(--border));
}

.settings-group--danger .settings-group__head span {
  color: var(--danger);
}

/* Theme cards */
.theme-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.theme-option {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 7px;
  border: 1px solid var(--border);
  border-radius: 11px;
  background: transparent;
  color: var(--text-muted);
  text-align: left;
  transition:
    border-color 0.14s ease,
    background 0.14s ease;
}

.theme-option:hover {
  background: var(--surface-hover);
}

.theme-option.is-active {
  border-color: var(--accent-line);
  background: var(--accent-soft);
  color: var(--text);
}

.theme-option__label {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 0 2px;
  font-size: 10px;
  font-weight: 550;
}

.theme-option__check {
  position: absolute;
  right: 8px;
  bottom: 7px;
  color: var(--accent);
}

.theme-preview {
  position: relative;
  display: block;
  height: 58px;
  overflow: hidden;
  border: 1px solid rgba(148, 163, 184, 0.25);
  border-radius: 7px;
  background: #0b1020;
}

.theme-preview__bar {
  display: block;
  height: 9px;
  background: rgba(255, 255, 255, 0.1);
}

.theme-preview__body {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 7px 8px;
}

.theme-preview__body i {
  display: block;
  width: 60%;
  height: 3px;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.22);
}

.theme-preview__body i:nth-child(2) {
  width: 38%;
}

.theme-preview__body i:nth-child(3) {
  width: 48%;
}

.theme-preview__dock {
  position: absolute;
  right: 6px;
  bottom: 5px;
  left: 6px;
  height: 6px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.14);
}

.theme-preview[data-preview-theme='light'] {
  border-color: rgba(15, 23, 42, 0.14);
  background: #e9edf7;
}

.theme-preview[data-preview-theme='light'] .theme-preview__bar {
  background: rgba(15, 23, 42, 0.08);
}

.theme-preview[data-preview-theme='light'] .theme-preview__body i {
  background: rgba(15, 23, 42, 0.18);
}

.theme-preview[data-preview-theme='light'] .theme-preview__dock {
  background: rgba(15, 23, 42, 0.12);
}

.theme-preview[data-preview-theme='system'] {
  background: linear-gradient(90deg, #0b1020 50%, #e9edf7 50%);
}

.theme-preview[data-preview-theme='system'] .theme-preview__bar {
  background: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0.1) 50%,
    rgba(15, 23, 42, 0.08) 50%
  );
}

.theme-preview[data-preview-theme='system'] .theme-preview__dock {
  background: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0.14) 50%,
    rgba(15, 23, 42, 0.12) 50%
  );
}

/* Accent */
.accent-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.accent-swatch {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border: 2px solid transparent;
  border-radius: 50%;
  background: var(--swatch);
  color: var(--swatch-ink);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.3),
    0 4px 10px -5px var(--swatch);
  transition:
    transform 0.14s var(--ease-out),
    box-shadow 0.14s ease;
}

.accent-swatch:hover {
  transform: scale(1.08);
}

.accent-swatch.is-active {
  box-shadow:
    0 0 0 3px var(--surface-solid),
    0 0 0 5px var(--swatch);
}

/* Wallpaper */
.wallpaper-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.wallpaper-option {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 6px;
  border: 1px solid var(--border);
  border-radius: 11px;
  color: var(--text-soft);
  text-align: left;
  transition:
    border-color 0.14s ease,
    background 0.14s ease;
}

.wallpaper-option:hover {
  background: var(--surface-hover);
}

.wallpaper-option.is-active {
  border-color: var(--accent-line);
  background: var(--accent-soft);
}

.wallpaper-preview {
  position: relative;
  display: block;
  flex: none;
  width: 64px;
  height: 42px;
  overflow: hidden;
  border-radius: 7px;
  background: #0a0f20;
}

.wallpaper-preview[data-wallpaper-preview='aurora'] {
  background:
    radial-gradient(circle at 22% 18%, #6d5cff, transparent 58%),
    radial-gradient(circle at 82% 72%, #22d3ee, transparent 55%),
    #0a0f20;
}

.wallpaper-preview[data-wallpaper-preview='sunset'] {
  background:
    radial-gradient(circle at 20% 20%, #e11d48, transparent 60%),
    radial-gradient(circle at 85% 70%, #f59e0b, transparent 55%),
    #120608;
}

.wallpaper-preview[data-wallpaper-preview='tide'] {
  background:
    radial-gradient(circle at 22% 22%, #0d9488, transparent 60%),
    radial-gradient(circle at 82% 75%, #2563eb, transparent 55%),
    #031014;
}

.wallpaper-preview[data-wallpaper-preview='graphite'] {
  background:
    radial-gradient(circle at 20% 20%, #475569, transparent 62%),
    radial-gradient(circle at 85% 70%, #1e293b, transparent 55%),
    #08090d;
}

.wallpaper-check {
  position: absolute;
  top: 4px;
  right: 4px;
  padding: 2px;
  border-radius: 50%;
  background: var(--accent);
  color: var(--on-accent);
}

.wallpaper-option__text {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.wallpaper-option__text strong {
  font-size: 10.5px;
  font-weight: 600;
}

.wallpaper-option__text span {
  overflow: hidden;
  color: var(--text-faint);
  font-size: 8.5px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Desktop */
.setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 10px 0;
  border-top: 1px solid var(--divider);
}

.setting-row:first-of-type {
  padding-top: 0;
  border-top: 0;
}

.setting-row__text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.setting-row__text strong {
  font-size: 11px;
  font-weight: 600;
}

.setting-row__text span {
  color: var(--text-faint);
  font-size: 9.5px;
  line-height: 1.5;
}

.settings-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

/* About */
.about-hero {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
  padding: 14px 16px;
  border: 1px solid var(--border);
  border-radius: 14px;
  background:
    linear-gradient(
      130deg,
      color-mix(in srgb, var(--accent) 12%, transparent),
      transparent 60%
    ),
    var(--surface-raised);
}

.about-hero h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 650;
  letter-spacing: -0.01em;
}

.about-hero span {
  color: var(--text-muted);
  font-size: 9.5px;
}

.about-list {
  display: flex;
  flex-direction: column;
  gap: 0;
  margin: 0;
}

.about-list div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 7px 0;
  border-top: 1px solid var(--divider);
}

.about-list div:first-child {
  padding-top: 0;
  border-top: 0;
}

.about-list dt {
  color: var(--text-muted);
  font-size: 10px;
}

.about-list dd {
  margin: 0;
  color: var(--text-soft);
  font-family: var(--font-mono);
  font-size: 9.5px;
  text-align: right;
}

.arch-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0 0 12px;
  padding: 0;
  list-style: none;
}

.arch-list li {
  color: var(--text-muted);
  font-size: 10px;
  line-height: 1.5;
}

.arch-list strong {
  color: var(--text-soft);
  font-weight: 600;
}

@media (max-width: 640px) {
  .settings-nav {
    width: 158px;
  }

  .settings-section {
    padding: 16px;
  }

  .wallpaper-grid,
  .theme-grid {
    grid-template-columns: 1fr;
  }
}
</style>
