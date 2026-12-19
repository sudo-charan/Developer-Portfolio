import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'node',
    include: ['tests/**/*.test.{js,jsx}'],
    setupFiles: ['./tests/setup.js'],
    clearMocks: true,
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov', 'json-summary'],
      include: ['src/domain/portfolio.js', 'src/domain/assistant*.js', 'api/ask-charan.js', 'server/rateLimit.js', 'src/pages/sections/Contact.jsx', 'src/firebase/services.js'],
      thresholds: { lines: 45, functions: 40, branches: 35, statements: 45 },
    },
  },
})
