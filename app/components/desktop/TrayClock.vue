<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { formatDate, formatTime, useClock } from '~/composables/useClock'
import { useSettingsStore } from '~/stores/settings'

const settings = useSettingsStore()
const { now } = useClock()
const open = ref(false)

const timeLabel = computed(() => formatTime(now.value, settings.clock24h))
const dateLabel = computed(() => formatDate(now.value))
const secondsLabel = computed(() =>
  formatTime(now.value, settings.clock24h, true),
)

const cursor = ref(new Date(now.value))
const monthLabel = computed(() =>
  new Intl.DateTimeFormat(undefined, {
    month: 'long',
    year: 'numeric',
  }).format(cursor.value),
)

const fullDateLabel = computed(() =>
  new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now.value),
)

const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone

const weekdays = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']

interface CalendarCell {
  key: string
  day: number | null
  today: boolean
}

const calendarCells = computed<CalendarCell[]>(() => {
  const year = cursor.value.getFullYear()
  const month = cursor.value.getMonth()
  const first = new Date(year, month, 1)
  const offset = (first.getDay() + 6) % 7
  const totalDays = new Date(year, month + 1, 0).getDate()
  const cells: CalendarCell[] = []

  for (let index = 0; index < offset; index += 1) {
    cells.push({ key: `blank-start-${index}`, day: null, today: false })
  }

  for (let day = 1; day <= totalDays; day += 1) {
    const isToday =
      now.value.getFullYear() === year &&
      now.value.getMonth() === month &&
      now.value.getDate() === day

    cells.push({ key: `day-${day}`, day, today: isToday })
  }

  const trailing = (7 - ((offset + totalDays) % 7)) % 7
  for (let index = 0; index < trailing; index += 1) {
    cells.push({ key: `blank-end-${index}`, day: null, today: false })
  }

  return cells
})

function shiftMonth(delta: number): void {
  cursor.value = new Date(
    cursor.value.getFullYear(),
    cursor.value.getMonth() + delta,
    1,
  )
}

function goToToday(): void {
  cursor.value = new Date(now.value)
}

function toggle(): void {
  open.value = !open.value
  if (open.value) {
    cursor.value = new Date(now.value)
    emit('opened')
  }
}

const emit = defineEmits<{
  opened: []
}>()

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && open.value) {
    open.value = false
  }
}

watch(open, (value) => {
  if (!value) return
  cursor.value = new Date(now.value)
})

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <button
    type="button"
    class="tray-clock"
    :class="{ 'is-open': open }"
    :aria-expanded="open"
    :aria-label="`${timeLabel}, ${dateLabel}. Open calendar.`"
    title="Calendar"
    @click="toggle"
  >
    <span class="tray-clock__time">{{ timeLabel }}</span>
    <span class="tray-clock__date">{{ dateLabel }}</span>
  </button>

  <Teleport to="body">
    <Transition name="clock-pop">
      <div v-if="open" class="clock-layer">
        <div class="clock-backdrop" @pointerdown="open = false" />

        <section
          class="clock-popover"
          role="dialog"
          aria-label="Calendar and time"
          @pointerdown.stop
          @keydown.esc.prevent="open = false"
        >
          <header class="clock-hero">
            <div class="clock-hero__time">{{ secondsLabel }}</div>
            <div class="clock-hero__date">{{ fullDateLabel }}</div>
            <div class="clock-hero__zone">{{ timeZone }}</div>
          </header>

          <div class="calendar-head">
            <button
              type="button"
              class="calendar-nav"
              aria-label="Previous month"
              @click="shiftMonth(-1)"
            >
              <ChevronLeft :size="15" />
            </button>
            <button
              type="button"
              class="calendar-month"
              title="Jump to today"
              @click="goToToday"
            >
              {{ monthLabel }}
            </button>
            <button
              type="button"
              class="calendar-nav"
              aria-label="Next month"
              @click="shiftMonth(1)"
            >
              <ChevronRight :size="15" />
            </button>
          </div>

          <div class="calendar-grid calendar-weekdays" aria-hidden="true">
            <span v-for="day in weekdays" :key="day">{{ day }}</span>
          </div>

          <div class="calendar-grid calendar-days">
            <span
              v-for="cell in calendarCells"
              :key="cell.key"
              class="calendar-day"
              :class="{ 'is-today': cell.today, 'is-blank': cell.day === null }"
              :aria-current="cell.today ? 'date' : undefined"
            >
              {{ cell.day ?? '' }}
            </span>
          </div>

          <footer class="clock-footer">
            <span>WebDesk calendar</span>
            <button type="button" class="clock-today" @click="goToToday">
              Today
            </button>
          </footer>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.tray-clock {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: center;
  gap: 1px;
  height: 42px;
  padding: 0 10px;
  border-radius: 10px;
  color: var(--text-soft);
  line-height: 1.1;
  transition:
    background 0.14s ease,
    color 0.14s ease;
}

.tray-clock:hover,
.tray-clock.is-open {
  background: var(--surface-hover);
  color: var(--text);
}

.tray-clock__time {
  font-size: 12px;
  font-weight: 650;
  letter-spacing: 0.02em;
}

.tray-clock__date {
  color: var(--text-faint);
  font-size: 9.5px;
  font-weight: 500;
}

.clock-layer {
  position: fixed;
  inset: 0;
  z-index: 2000;
  pointer-events: none;
}

.clock-backdrop {
  position: absolute;
  inset: 0 0 var(--taskbar-h) 0;
  pointer-events: auto;
}

.clock-popover {
  position: absolute;
  right: 10px;
  bottom: calc(var(--taskbar-h) + 10px);
  width: 316px;
  overflow: hidden;
  border: 1px solid var(--border-strong);
  border-radius: 18px;
  background: color-mix(in srgb, var(--surface-solid) 92%, transparent);
  box-shadow: var(--shadow-panel);
  backdrop-filter: blur(36px) saturate(1.5);
  -webkit-backdrop-filter: blur(36px) saturate(1.5);
  pointer-events: auto;
  transform-origin: bottom right;
  animation: clock-enter 0.2s var(--ease-out) both;
}

.clock-hero {
  padding: 18px 18px 15px;
  border-bottom: 1px solid var(--divider);
  background:
    radial-gradient(
      120% 140% at 10% 0%,
      color-mix(in srgb, var(--accent) 22%, transparent),
      transparent 70%
    );
}

.clock-hero__time {
  font-size: 26px;
  font-weight: 300;
  letter-spacing: 0.02em;
  font-variant-numeric: tabular-nums;
  line-height: 1.1;
}

.clock-hero__date {
  margin-top: 3px;
  color: var(--text-soft);
  font-size: 11.5px;
}

.clock-hero__zone {
  margin-top: 6px;
  color: var(--text-faint);
  font-size: 9.5px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.calendar-head {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 12px 12px 6px;
}

.calendar-nav {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  color: var(--text-muted);
  transition:
    background 0.14s ease,
    color 0.14s ease;
}

.calendar-nav:hover {
  background: var(--surface-hover);
  color: var(--text);
}

.calendar-month {
  flex: 1;
  padding: 4px 6px;
  border-radius: 8px;
  color: var(--text-soft);
  font-size: 12px;
  font-weight: 600;
  text-align: center;
}

.calendar-month:hover {
  background: var(--surface-hover);
  color: var(--text);
}

.calendar-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  padding: 0 12px;
}

.calendar-weekdays {
  color: var(--text-faint);
  font-size: 9.5px;
  font-weight: 650;
  letter-spacing: 0.06em;
  text-align: center;
  text-transform: uppercase;
}

.calendar-weekdays span {
  padding: 5px 0;
}

.calendar-days {
  gap: 2px;
  padding-bottom: 12px;
}

.calendar-day {
  display: flex;
  align-items: center;
  justify-content: center;
  aspect-ratio: 1;
  border-radius: 8px;
  color: var(--text-soft);
  font-size: 11.5px;
  font-variant-numeric: tabular-nums;
}

.calendar-day.is-blank {
  visibility: hidden;
}

.calendar-day.is-today {
  background: var(--accent);
  color: var(--on-accent);
  font-weight: 650;
  box-shadow: 0 6px 14px -8px var(--accent-glow);
}

.clock-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 9px 14px;
  border-top: 1px solid var(--divider);
  color: var(--text-faint);
  font-size: 10px;
}

.clock-today {
  padding: 5px 9px;
  border-radius: 7px;
  background: var(--surface-raised);
  color: var(--text-soft);
  font-size: 10.5px;
  font-weight: 600;
}

.clock-today:hover {
  background: var(--surface-hover);
  color: var(--text);
}

@keyframes clock-enter {
  from {
    opacity: 0;
    transform: translateY(8px) scale(0.985);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}
</style>
