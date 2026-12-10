<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

type Operator = '+' | '-' | '*' | '/'

const rootRef = ref<HTMLElement | null>(null)
const display = ref('0')
const expression = ref('')
const accumulator = ref<number | null>(null)
const pendingOperator = ref<Operator | null>(null)
const waiting = ref(false)
const lastOperator = ref<Operator | null>(null)
const lastOperand = ref<number | null>(null)
const hasError = ref(false)

const symbolMap: Record<Operator, string> = {
  '+': '+',
  '-': '−',
  '*': '×',
  '/': '÷',
}

const shownDisplay = computed(() =>
  hasError.value ? 'Error' : groupDigits(display.value),
)

const shownExpression = computed(() =>
  hasError.value ? 'Cannot divide by zero' : expression.value,
)

function groupDigits(raw: string): string {
  const negative = raw.startsWith('-')
  const unsigned = raw.replace('-', '')
  const [integer, fraction] = unsigned.split('.')
  const grouped = (integer || '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  const decimal = raw.includes('.') ? `.${fraction ?? ''}` : ''

  return `${negative ? '-' : ''}${grouped}${decimal}`
}

function numberToString(value: number): string {
  if (Object.is(value, -0)) return '0'

  if (Math.abs(value) >= 1e12 || (Math.abs(value) < 1e-6 && value !== 0)) {
    return value.toExponential(6).replace(/\.?0+e/, 'e')
  }

  return String(value)
}

function formatOperand(value: number): string {
  return groupDigits(numberToString(value))
}

function clearAll(): void {
  display.value = '0'
  expression.value = ''
  accumulator.value = null
  pendingOperator.value = null
  waiting.value = false
  lastOperator.value = null
  lastOperand.value = null
  hasError.value = false
}

function resetAfterError(): void {
  if (!hasError.value) return
  clearAll()
}

function fail(): void {
  hasError.value = true
  display.value = '0'
  accumulator.value = null
  pendingOperator.value = null
  lastOperator.value = null
  lastOperand.value = null
  waiting.value = true
}

function compute(a: number, b: number, operator: Operator): number | null {
  let result: number

  switch (operator) {
    case '+':
      result = a + b
      break
    case '-':
      result = a - b
      break
    case '*':
      result = a * b
      break
    case '/':
      if (b === 0) return null
      result = a / b
      break
  }

  if (!Number.isFinite(result)) return null
  return Math.round(result * 1e10) / 1e10
}

function inputDigit(digit: string): void {
  resetAfterError()

  if (waiting.value) {
    display.value = digit
    waiting.value = false

    if (!pendingOperator.value) {
      expression.value = ''
      lastOperator.value = null
      lastOperand.value = null
    }
    return
  }

  const digits = display.value.replace('-', '').replace('.', '')
  if (digits.length >= 12) return

  display.value = display.value === '0' ? digit : `${display.value}${digit}`
}

function inputDecimal(): void {
  resetAfterError()

  if (waiting.value) {
    display.value = '0.'
    waiting.value = false

    if (!pendingOperator.value) {
      expression.value = ''
      lastOperator.value = null
      lastOperand.value = null
    }
    return
  }

  if (!display.value.includes('.')) {
    display.value = `${display.value}.`
  }
}

function toggleSign(): void {
  resetAfterError()
  if (display.value === '0') return
  display.value = display.value.startsWith('-')
    ? display.value.slice(1)
    : `-${display.value}`
}

function percent(): void {
  resetAfterError()
  const value = Number(display.value) / 100
  display.value = numberToString(value)
  waiting.value = false
}

function backspace(): void {
  resetAfterError()

  if (waiting.value) {
    display.value = '0'
    waiting.value = false
    return
  }

  const next = display.value.slice(0, -1)
  display.value = next === '' || next === '-' ? '0' : next
}

function chooseOperator(operator: Operator): void {
  resetAfterError()

  if (pendingOperator.value && waiting.value) {
    pendingOperator.value = operator
    expression.value = `${formatOperand(accumulator.value ?? 0)} ${symbolMap[operator]}`
    return
  }

  const current = Number(display.value)

  if (accumulator.value === null) {
    accumulator.value = current
  } else if (!waiting.value) {
    const result = compute(accumulator.value, current, pendingOperator.value!)

    if (result === null) {
      fail()
      return
    }

    accumulator.value = result
    display.value = numberToString(result)
  }

  pendingOperator.value = operator
  waiting.value = true
  lastOperator.value = null
  lastOperand.value = null
  expression.value = `${formatOperand(accumulator.value)} ${symbolMap[operator]}`
}

function equals(): void {
  if (hasError.value) return

  const current = Number(display.value)

  if (pendingOperator.value !== null && accumulator.value !== null) {
    const operator = pendingOperator.value
    const left = accumulator.value
    const result = compute(left, current, operator)

    if (result === null) {
      fail()
      return
    }

    expression.value = `${formatOperand(left)} ${symbolMap[operator]} ${formatOperand(current)} =`
    lastOperator.value = operator
    lastOperand.value = current
    display.value = numberToString(result)
    accumulator.value = null
    pendingOperator.value = null
    waiting.value = true
    return
  }

  if (lastOperator.value !== null && lastOperand.value !== null) {
    const left = current
    const operator = lastOperator.value
    const operand = lastOperand.value
    const result = compute(left, operand, operator)

    if (result === null) {
      fail()
      return
    }

    expression.value = `${formatOperand(left)} ${symbolMap[operator]} ${formatOperand(operand)} =`
    display.value = numberToString(result)
    waiting.value = true
  }
}

function onKeydown(event: KeyboardEvent): void {
  if (event.ctrlKey || event.metaKey || event.altKey) return

  const key = event.key

  if (/^\d$/.test(key)) {
    event.preventDefault()
    inputDigit(key)
    return
  }

  switch (key) {
    case '.':
    case ',':
      event.preventDefault()
      inputDecimal()
      break
    case '+':
    case '-':
    case '*':
    case '/':
      event.preventDefault()
      chooseOperator(key)
      break
    case 'Enter':
    case '=':
      event.preventDefault()
      equals()
      break
    case '%':
      event.preventDefault()
      percent()
      break
    case 'Backspace':
      event.preventDefault()
      backspace()
      break
    case 'Escape':
    case 'Delete':
    case 'c':
    case 'C':
      event.preventDefault()
      clearAll()
      break
  }
}

function focusRoot(): void {
  rootRef.value?.focus()
}

onMounted(() => focusRoot())
</script>

<template>
  <div
    ref="rootRef"
    class="app-root calculator"
    tabindex="0"
    aria-label="Calculator. Use the keyboard or the buttons."
    @keydown="onKeydown"
    @pointerdown="focusRoot"
  >
    <div class="calc-display" aria-live="polite">
      <div class="calc-expression">{{ shownExpression || '\u00a0' }}</div>
      <div class="calc-value" :class="{ 'is-error': hasError }">
        {{ shownDisplay }}
      </div>
    </div>

    <div class="calc-keypad">
      <button type="button" class="calc-key calc-key--fn" @click="clearAll">
        AC
      </button>
      <button type="button" class="calc-key calc-key--fn" @click="toggleSign">
        ±
      </button>
      <button type="button" class="calc-key calc-key--fn" @click="percent">
        %
      </button>
      <button
        type="button"
        class="calc-key calc-key--op"
        aria-label="Divide"
        @click="chooseOperator('/')"
      >
        ÷
      </button>

      <button type="button" class="calc-key" @click="inputDigit('7')">7</button>
      <button type="button" class="calc-key" @click="inputDigit('8')">8</button>
      <button type="button" class="calc-key" @click="inputDigit('9')">9</button>
      <button
        type="button"
        class="calc-key calc-key--op"
        aria-label="Multiply"
        @click="chooseOperator('*')"
      >
        ×
      </button>

      <button type="button" class="calc-key" @click="inputDigit('4')">4</button>
      <button type="button" class="calc-key" @click="inputDigit('5')">5</button>
      <button type="button" class="calc-key" @click="inputDigit('6')">6</button>
      <button
        type="button"
        class="calc-key calc-key--op"
        aria-label="Subtract"
        @click="chooseOperator('-')"
      >
        −
      </button>

      <button type="button" class="calc-key" @click="inputDigit('1')">1</button>
      <button type="button" class="calc-key" @click="inputDigit('2')">2</button>
      <button type="button" class="calc-key" @click="inputDigit('3')">3</button>
      <button
        type="button"
        class="calc-key calc-key--op"
        aria-label="Add"
        @click="chooseOperator('+')"
      >
        +
      </button>

      <button
        type="button"
        class="calc-key calc-key--zero"
        @click="inputDigit('0')"
      >
        0
      </button>
      <button type="button" class="calc-key" @click="inputDecimal">.</button>
      <button
        type="button"
        class="calc-key calc-key--equals"
        aria-label="Equals"
        @click="equals"
      >
        =
      </button>
    </div>

    <p class="calc-hint">Keyboard ready · Esc clears</p>
  </div>
</template>

<style scoped>
.calculator {
  padding: 12px 12px 8px;
  background:
    radial-gradient(
      130% 90% at 80% 0%,
      color-mix(in srgb, var(--accent) 9%, transparent),
      transparent 60%
    ),
    var(--surface-solid);
}

.calc-display {
  flex: none;
  min-height: 108px;
  margin-bottom: 10px;
  padding: 14px 16px;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: color-mix(in srgb, var(--field-bg) 80%, transparent);
  text-align: right;
}

.calc-expression {
  min-height: 16px;
  overflow: hidden;
  color: var(--text-faint);
  font-family: var(--font-mono);
  font-size: 10px;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.calc-value {
  margin-top: 8px;
  overflow: hidden;
  color: var(--text);
  font-size: clamp(30px, 7vw, 40px);
  font-weight: 300;
  letter-spacing: -0.02em;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.calc-value.is-error {
  color: var(--danger);
  font-size: 30px;
}

.calc-keypad {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  grid-template-rows: repeat(5, minmax(0, 1fr));
  gap: 7px;
  flex: 1;
  min-height: 0;
}

.calc-key {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 38px;
  border: 1px solid var(--border);
  border-radius: 11px;
  background: var(--surface-raised);
  color: var(--text);
  font-size: 16px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  transition:
    background 0.12s ease,
    border-color 0.12s ease,
    transform 0.1s ease;
}

.calc-key:hover {
  background: var(--surface-hover);
  border-color: var(--border-strong);
}

.calc-key:active {
  transform: scale(0.97);
}

.calc-key--fn {
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 600;
}

.calc-key--op {
  border-color: color-mix(in srgb, var(--accent) 22%, var(--border));
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 17px;
}

.calc-key--op:hover {
  background: var(--accent-soft-strong);
}

.calc-key--zero {
  grid-column: span 2;
}

.calc-key--equals {
  border-color: transparent;
  background: var(--accent);
  color: var(--on-accent);
  box-shadow: 0 8px 20px -10px var(--accent-glow);
}

.calc-key--equals:hover {
  background: color-mix(in srgb, var(--accent) 88%, #ffffff 12%);
}

.calc-hint {
  flex: none;
  margin: 8px 0 0;
  color: var(--text-faint);
  font-size: 9px;
  letter-spacing: 0.03em;
  text-align: center;
}
</style>
