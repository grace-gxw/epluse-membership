// npm run demo: the whole app with sample data, without Supabase or Midtrans accounts.
// Everything lives in a throwaway database that is gone when this stops.
// npm run laragon: the same app on the database ee_membership in Laragon's PostgreSQL, where everything stays.
import { spawn } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { runnerImport } from 'vite'

const at = (p) => fileURLToPath(new URL('../' + p, import.meta.url))
const laragon = process.argv[2] === 'laragon'
const port = process.env.PORT || (laragon ? '3200' : '3000'), api = process.env.DEMO_API_PORT || (laragon ? '54332' : '54329')
if (laragon) process.env.LARAGON_PORT ||= '5433'
else delete process.env.LARAGON_PORT
Object.assign(process.env, {
  DEMO_API_PORT: api, NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${api}`, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'demo-publishable', SUPABASE_SECRET_KEY: 'demo-secret',
  NEXT_DIST_DIR: laragon ? '.next-laragon' : '.next-demo', NEXT_PUBLIC_SITE_URL: `http://app.localhost:${port}`, MIDTRANS_SERVER_KEY: 'demo', MIDTRANS_IS_PRODUCTION: 'false', CRON_SECRET: 'demo',
})
console.log('Preparing the sample database...')
const { module: demo } = await runnerImport(at('tests/demo/main.ts'), {
  configFile: false, logLevel: 'error',
  resolve: { alias: { '@': at('src'), 'server-only': at('tests/stubs/server-only.ts'), vitest: at('tests/demo/vitest-stub.ts') } },
}).catch((e) => { if (!e.plain) throw e; console.error(`\n${e.message}\n`); process.exit(1) })
console.log('Sign-in details for the demo are at the top of tests/demo/seed.ts')

const next = spawn(process.execPath, [at('node_modules/next/dist/bin/next'), 'dev', '-p', port], {
  stdio: 'inherit', env: { ...process.env, NODE_OPTIONS: `--import ${pathToFileURL(at('tests/demo/midtrans.mjs')).href}` } })
let ending = false
const end = async (code = 0) => { if (ending) return; ending = true; next.kill(); await demo.stop(); process.exit(code) }
next.on('exit', (code) => end(code ?? 0))
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => end())
