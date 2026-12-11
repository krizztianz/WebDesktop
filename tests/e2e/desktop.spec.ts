import { expect, test, type Locator, type Page } from '@playwright/test'

async function openShortcut(page: Page, name: string) {
  await page.getByRole('button', { name: `Open ${name}`, exact: true }).dblclick()
}

async function expectSavedWindow(page: Page, appId: string) {
  await expect.poll(() => page.evaluate(() => {
    const saved = localStorage.getItem('webdesk:v1:session')
    return saved ? JSON.parse(saved).windows.map((win: { appId: string }) => win.appId) : []
  })).toContain(appId)
}

async function drag(page: Page, target: Locator, deltaX: number, deltaY: number) {
  await expect(target).toBeVisible()
  const box = (await target.boundingBox())!
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + deltaX, y + deltaY, { steps: 5 })
  await page.mouse.up()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Your desktop, on the web.' })).toBeVisible()
})

test.afterEach(async ({ page }) => {
  expect(await page.pageErrors()).toEqual([])
  const consoleErrors = (await page.consoleMessages())
    .filter((message) => message.type() === 'error')
    .map((message) => message.text())
  expect(consoleErrors).toEqual([])
})

test('starts the desktop without uncaught errors and runs Calculator from Start', async ({ page }) => {
  await page.getByRole('button', { name: 'Open start menu' }).click()
  const launcher = page.getByRole('dialog', { name: 'Start menu' })
  await expect(launcher.getByRole('button', { name: 'Calculator', exact: true })).toBeVisible()
  await launcher.getByRole('searchbox').fill('calculator')
  await launcher.getByRole('searchbox').press('Enter')

  const calculator = page.getByRole('dialog', { name: 'Calculator' })
  for (const button of ['7', 'Multiply', '8', 'Equals']) {
    await calculator.getByRole('button', { name: button, exact: true }).click()
  }
  await expect(calculator.getByText('56', { exact: true })).toBeVisible()
})

test('copies the Welcome snippet using the declared SDK clipboard permission', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const welcome = page.getByRole('dialog', { name: 'Welcome', exact: true })
  await welcome.getByRole('button', { name: 'Copy', exact: true }).click()
  await expect(welcome.getByRole('button', { name: 'Copied', exact: true })).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("from '@webdesk/sdk'")
})

test('uses keyboard launch, keeps Settings singleton, and restores theme and session', async ({ page }) => {
  await page.keyboard.press('ControlOrMeta+k')
  const palette = page.getByRole('dialog', { name: 'Command palette' })
  const search = palette.getByRole('combobox')
  await expect(search).toBeFocused()
  await search.fill('settings')
  await expect(palette.getByRole('option', { name: /^Settings/, selected: true })).toBeVisible()
  await search.press('Enter')
  await expect(palette).toBeHidden()

  const settings = page.getByRole('dialog', { name: 'Settings', exact: true })
  await expect(settings.getByRole('heading', { name: 'Appearance' })).toBeVisible()
  await settings.getByRole('button', { name: 'Light', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await openShortcut(page, 'Settings')
  await expect(page.getByRole('tab', { name: 'Settings', exact: true })).toHaveCount(1)
  await expect(settings).toBeVisible()

  // Wait for the session debounce to commit instead of assuming a delay.
  await expectSavedWindow(page, 'settings')
  await page.reload()
  await expect(settings.getByRole('heading', { name: 'Appearance' })).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Settings', selected: true })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
})

test('opens a note from Files and preserves edits across reload', async ({ page }) => {
  await openShortcut(page, 'Files')
  await page.getByRole('dialog', { name: 'Files', exact: true })
    .getByRole('button', { name: 'Documents', exact: true }).click()
  const files = page.getByRole('dialog', { name: 'Files — Documents' })
  await files.getByRole('button', { name: /^ideas\.md/ }).dblclick()

  const notes = page.getByRole('dialog', { name: 'Notes', exact: true })
  await expect(notes.getByRole('heading', { name: 'Ideas for WebDesk' })).toBeVisible()
  await notes.getByRole('button', { name: 'New note' }).click()
  const editor = notes.getByRole('textbox', { name: 'Note content' })
  const text = '# Regression note\n\nSaved across reload.'
  await editor.fill(text)
  await expect(notes.getByRole('heading', { name: 'Regression note' })).toBeVisible()
  await expect.poll(() => page.evaluate(() => {
    return localStorage.getItem('webdesk:v1:notes')
  })).toContain('Saved across reload.')

  await expectSavedWindow(page, 'notes')
  await page.reload()
  await notes.getByRole('button', { name: /^Regression note/ }).click()
  await expect(editor).toHaveValue(text)
  await notes.getByRole('button', { name: 'Delete', exact: true }).click()
  await notes.getByRole('button', { name: 'Confirm delete' }).click()
  await expect(notes.getByRole('button', { name: /^Regression note/ })).toHaveCount(0)
  await expect.poll(() => page.evaluate(() => localStorage.getItem('webdesk:v1:notes')))
    .not.toContain('Saved across reload.')
})

test('runs a Terminal command and manages its window from the taskbar', async ({ page }) => {
  await openShortcut(page, 'Terminal')
  const terminal = page.getByRole('dialog', { name: 'Terminal', exact: true })
  const input = terminal.getByRole('textbox', { name: 'Terminal command input' })
  await input.fill('apps')
  await input.press('Enter')
  await expect(terminal.getByText('Installed applications', { exact: true })).toBeVisible()

  await terminal.getByRole('button', { name: 'Maximize window' }).click()
  await expect(terminal).toHaveClass(/is-maximized/)
  await terminal.getByRole('button', { name: 'Minimize window' }).click()
  await expect(terminal).toBeHidden()
  const tab = page.getByRole('tab', { name: 'Terminal', exact: true })
  await tab.click()
  await expect(terminal).toHaveClass(/is-maximized/)
  await terminal.getByRole('button', { name: 'Restore window' }).click()
  await expect(terminal).not.toHaveClass(/is-maximized/)
  await terminal.getByRole('button', { name: 'Close window' }).click()
  await expect(tab).toHaveCount(0)
})

test('moves, resizes and snaps a floating window with the mouse', async ({ page }) => {
  const welcome = page.getByRole('dialog', { name: 'Welcome', exact: true })
  const title = welcome.locator('.window-titlebar')
  // Wait for the opening scale transform before measuring drag coordinates.
  await expect.poll(() => welcome.evaluate((element: HTMLElement) => {
    return element.getBoundingClientRect().width === element.offsetWidth
  })).toBe(true)
  const initial = (await welcome.boundingBox())!
  await drag(page, title, 55, 20)
  await expect.poll(async () => (await welcome.boundingBox())?.x).toBe(initial.x + 55)

  await drag(page, welcome.locator('.resize-handle--se'), 44, 30)
  await expect.poll(async () => (await welcome.boundingBox())?.width).toBe(initial.width + 44)
  await expect.poll(async () => (await welcome.boundingBox())?.height).toBe(initial.height + 30)

  const movedTitle = (await title.boundingBox())!
  await drag(page, title, 2 - movedTitle.x - movedTitle.width / 2, 0)
  await expect(welcome).toHaveClass(/is-snapped-left/)
  const leftTitle = (await title.boundingBox())!
  await drag(page, title, page.viewportSize()!.width - 2 - leftTitle.x - leftTitle.width / 2, 70)
  await expect(welcome).toHaveClass(/is-snapped-right/)
})
