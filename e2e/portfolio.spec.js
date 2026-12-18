import { test, expect } from '@playwright/test'

test('home, theme switch and blog navigation work', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true)
  const theme = page.getByRole('button', { name: 'Toggle theme' }).filter({ visible: true })
  await expect(theme).toBeVisible()
  await theme.click()
  const menu = page.getByRole('button', { name: 'Toggle menu' })
  if (await menu.isVisible()) await menu.click()
  await page.getByRole('button', { name: 'Blog', exact: true }).filter({ visible: true }).click()
  await expect(page).toHaveURL(/\/blog$/)
})

test('unauthenticated visitors cannot open admin dashboard', async ({ page }) => {
  await page.goto('/admin/dashboard')
  await expect(page).toHaveURL(/\/admin\/login/)
  await expect(page.getByRole('heading', { name: /ADMIN.*LOGIN/ })).toBeVisible()
})
