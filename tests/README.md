# Testing

Use Node 22. Run npm install on this branch first to regenerate package-lock.json, then commit the updated lockfile. The draft PR is not merge-ready until this is done and CI passes.

- npm test: one-shot unit and component tests
- npm run test:watch: interactive development
- npm run test:coverage: HTML, LCOV and summary reports in coverage/

Tests mock the Firebase SDK or service boundary; no production credentials or database writes are needed. These mocks do not validate Firestore authorization rules; use the Firebase emulator separately.

Coverage is initially scoped to the four listed modules, not the whole application. Initial thresholds are provisional and should be adjusted after a measured baseline, then ratcheted upward. Extend coverage to hooks, admin authorization, project filters, AI API and markdown sanitization next.

Do not merge until npm ci, lint, typecheck and coverage pass. 
