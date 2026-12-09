# Testing

Use Node 24. Run npm ci followed by npm run test:setup. Test tooling is installed separately with exact direct versions, without changing the application dependency manifest or lockfile. This is a temporary bootstrap approach: transitive test dependencies are not locked. Once registry access is available, move these dependencies into devDependencies and commit the regenerated lockfile, then remove the bootstrap step.

Run npm test, npm run test:watch or npm run test:coverage. Coverage reports are written to coverage/. Firebase SDK calls are mocked; authorization rules require separate emulator tests. Coverage thresholds apply to selected modules and are provisional until measured.

CI runs lint, typecheck and coverage; do not merge if checks fail.
