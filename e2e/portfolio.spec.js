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

test('assistant supports recruiter mode, verified source navigation and retry controls',async({page})=>{
  let calls=0
  await page.route('**/api/ask-charan',async route=>{
    const body=route.request().postDataJSON()
    calls++
    if(calls===1){
      expect(body.mode).toBe('job-match')
      expect(body.conversationHistory).toEqual([])
      expect(body.userMessage).toContain('React')
      await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({text:'React — listed skill. Kubernetes — not confirmed.',source:'portfolio',topic:'match',sources:[{kind:'section',label:'Technical skills',href:'/#skills'}]})})
    }else{
      expect(body.mode).toBe('recommend-projects')
      await route.fulfill({status:429,headers:{'Retry-After':'1'},contentType:'application/json',body:JSON.stringify({error:'Too many questions.'})})
    }
  })
  await page.goto('/')
  await page.getByRole('button',{name:'Open Ask Charan AI Assistant'}).click()
  const dialog=page.getByRole('dialog',{name:'ASK CHARAN AI'})
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button',{name:'Match job',exact:true}).click()
  await dialog.getByRole('textbox',{name:'Job description or technology requirements'}).fill('React and Kubernetes')
  await dialog.getByRole('button',{name:'Send message'}).click()
  await expect(dialog.getByText('React — listed skill. Kubernetes — not confirmed.')).toBeVisible()
  await expect(dialog.getByRole('button',{name:'Technical skills'})).toBeVisible()
  await dialog.getByRole('button',{name:'Find projects',exact:true}).click()
  await dialog.getByRole('textbox',{name:'Job description or technology requirements'}).fill('React projects')
  await dialog.getByRole('button',{name:'Send message'}).click()
  await expect(dialog.getByText('Too many questions.')).toBeVisible()
  await expect(dialog.getByRole('button',{name:'Retry question'})).toBeEnabled({timeout:5000})
  await dialog.getByRole('button',{name:'Technical skills'}).click()
  await expect(page).toHaveURL(/#skills$/)
  await expect(dialog).toBeHidden()
})
