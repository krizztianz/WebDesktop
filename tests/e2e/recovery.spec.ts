import { expect, test } from '@playwright/test'

for (const session of [
  { version: 1 },
  { version: 1, windows: [null] },
  { version: 2, windows: [] },
]) {
  test(`boots with stored session ${JSON.stringify(session)}`, async ({ page }) => {
    await page.addInitScript((saved) => {
      localStorage.setItem('webdesk:v1:session', JSON.stringify(saved))
      localStorage.setItem('webdesk:v1:settings', 'null')
    }, session)

    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Your desktop, on the web.' })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    expect(await page.evaluate(() => localStorage.getItem('webdesk:v1:session')))
      .toBe(JSON.stringify(session))
    if (session.version === 2) {
      await page.getByRole('button', { name: 'Open Settings' }).dblclick()
      await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible()
      await page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
      expect(await page.evaluate(() => localStorage.getItem('webdesk:v1:session')))
        .toBe(JSON.stringify(session))
    }
  })
}

test('recovers an incomplete note and leaves a deliberately empty session empty', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('webdesk:v1:session', JSON.stringify({ version: 1, activeId: null, windows: [] }))
    localStorage.setItem('webdesk:v1:notes', JSON.stringify([
      null,
      { id: 'legacy', body: '# Recovered note\n\nKeep this text.' },
    ]))
  })
  await page.goto('/')
  await expect(page.getByRole('region', { name: 'Desktop', exact: true })).toBeVisible()
  await expect(page.getByRole('dialog', { name: 'Welcome' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Open Notes' }).dblclick()
  await expect(page.getByRole('textbox', { name: 'Note content' }))
    .toHaveValue('# Recovered note\n\nKeep this text.')
  expect(JSON.parse((await page.evaluate(() => localStorage.getItem('webdesk:v1:notes')))!)[0])
    .toBeNull()
})

test('flushes a pending session save on pagehide', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('dialog', { name: 'Welcome' })).toBeVisible()
  await page.getByRole('button', { name: 'Open Settings' }).dblclick()
  const saved = await page.evaluate(() => {
    window.dispatchEvent(new Event('pagehide'))
    return localStorage.getItem('webdesk:v1:session')
  })
  expect(JSON.parse(saved ?? '{}').windows).toEqual(expect.arrayContaining([
    expect.objectContaining({ appId: 'settings' }),
  ]))
})

test('fits a live window to a smaller viewport', async ({ page }) => {
  await page.goto('/')
  const welcome = page.getByRole('dialog', { name: 'Welcome', exact: true })
  await expect(welcome).toBeVisible()
  await page.setViewportSize({ width: 300, height: 260 })
  await expect.poll(() => welcome.evaluate((element) => {
    const box = element.getBoundingClientRect()
    const workspace = element.closest('.window-layer')!.getBoundingClientRect()
    return box.left >= workspace.left && box.top >= workspace.top
      && box.right <= workspace.right && box.bottom <= workspace.bottom
  })).toBe(true)
})
