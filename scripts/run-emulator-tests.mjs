import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const cli = require.resolve('firebase-tools/lib/bin/firebase.js')
const result = spawnSync(process.execPath, [cli,'emulators:exec','--project','demo-portfolio-e2e','--config','firebase.emulator.json','--only','auth,firestore,storage','node scripts/verify-firebase-rules.mjs && npm run test:e2e'], {
  stdio:'inherit', env:{ ...process.env, PORTFOLIO_E2E_EMULATOR:'1' },
})
process.exitCode = result.status ?? 1
