import { test, expect } from '@playwright/test'
import { initializeApp, getApps, getApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

test.skip(process.env.PORTFOLIO_E2E_EMULATOR !== '1', 'Requires isolated Firebase emulators')
const projectId = 'demo-portfolio-e2e'
function emulatorAdmin() {
  if (process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8080' || process.env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:9099') throw new Error('Only fixed local emulators are permitted.')
  return getApps().length ? getApp() : initializeApp({ projectId })
}
test('admin signs in, previews and creates a case study; visitor opens it', async ({ page }, info) => {
  const app = emulatorAdmin()
  const auth = getAuth(app)
  const db = getFirestore(app)
  const email = 'admin-' + info.project.name + '@example.test'
  const password = 'Emulator-only-password123!'
  const user = await auth.getUserByEmail(email).catch(() => auth.createUser({ email,password }))
  await auth.setCustomUserClaims(user.uid,{ admin:true })
  await page.goto('/admin/login')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button',{name:/sign in|login/i}).click()
  await expect(page).toHaveURL(/\/admin\/dashboard/)
  await page.goto('/admin/projects')
  await page.getByRole('button',{name:'Add New'}).click()
  const name = 'Emulator Project ' + info.project.name
  await page.getByLabel('Project Name').fill(name)
  await page.getByLabel('Description',{exact:true}).fill('Test project description')
  await page.getByLabel('Case Study (Markdown)').fill('## Verified test case')
  await page.getByRole('button',{name:'Preview before publishing'}).click()
  await expect(page.getByRole('heading',{name:'Verified test case'})).toBeVisible()
  await page.getByRole('button',{name:'Create',exact:true}).click()
  await expect(page.getByText(name,{exact:true})).toBeVisible()
  const query = await db.collection('projects').where('name','==',name).get()
  expect(query.size).toBe(1)
  expect(query.docs[0].data().caseStudy).toBe('## Verified test case')
  await page.getByRole('button',{name:'Edit ' + name, exact:true}).click()
  await page.getByLabel('Case Study (Markdown)').fill('## Updated test case')
  await page.getByRole('button',{name:'Update',exact:true}).click()
  await expect(page.getByLabel('Case Study (Markdown)')).toBeHidden({ timeout: 15000 })
  expect((await query.docs[0].ref.get()).data().caseStudy).toBe('## Updated test case')
  await page.goto('/projects/' + query.docs[0].id)
  await expect(page.getByRole('heading',{name,exact:true})).toBeVisible()
  await expect(page.getByRole('heading',{name:'Updated test case'})).toBeVisible()
})

test('contact submission persists with public write and no public read', async ({ page },info) => {
  const db = getFirestore(emulatorAdmin())
  await page.goto('/#contact')
  await page.getByLabel('Name',{exact:true}).fill('Browser Test')
  await page.getByLabel('Email',{exact:true}).fill('visitor@example.test')
  const subject = 'Emulator browser ' + info.project.name
  await page.getByLabel('Subject',{exact:true}).fill(subject)
  await page.getByLabel('Message',{exact:true}).fill('Test only')
  await page.getByRole('button',{name:'Send Message'}).click()
  await expect(page.getByRole('status').filter({hasText:'Message sent successfully'})).toBeVisible()
  const result = await db.collection('contactMessages').where('subject','==',subject).get()
  expect(result.size).toBe(1)
})
