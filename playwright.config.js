import { defineConfig, devices } from '@playwright/test'
export default defineConfig({
  testDir: './e2e',
  use: { baseURL: 'http://127.0.0.1:4173', trace: 'retain-on-failure', launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {} },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: { command: 'npm run dev -- --host 127.0.0.1 --port 4173 --strictPort', url: 'http://127.0.0.1:4173', reuseExistingServer: !process.env.CI && !process.env.PORTFOLIO_E2E_EMULATOR, env: process.env.PORTFOLIO_E2E_EMULATOR === '1' ? { VITE_PORTFOLIO_EMULATOR:'true', VITE_FIREBASE_PROJECT_ID:'demo-portfolio-e2e', VITE_FIREBASE_API_KEY:'demo-test-key', VITE_FIREBASE_AUTH_DOMAIN:'demo-portfolio-e2e.firebaseapp.com', VITE_FIREBASE_STORAGE_BUCKET:'demo-portfolio-e2e.appspot.com', VITE_FIREBASE_APP_ID:'1:123456789:web:demo' } : {} },
})
