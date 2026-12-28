// Builds the app's own source into self-contained HTML files with made-up data.
//
//   node .claude/skills/acc-what-changes/build.mjs <changed src folder>
//     docs/mockups/now.html, new.html and what-changes.html
//   node .claude/skills/acc-what-changes/build.mjs --demo
//     public/demo.html, the demo the README links to
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { build } from 'vite'

// Forward slashes, or Windows gives the same file two names and it loads twice.
const slashes = (file) => file.replaceAll('\\', '/')
const HERE = slashes(path.dirname(fileURLToPath(import.meta.url)))
const PROJECT = path.posix.join(HERE, '../../..')
const MOCKUPS = `${PROJECT}/docs/mockups`

const FAKES = { 'firebase/app': 'app.js', 'firebase/auth': 'auth.js', 'firebase/firestore': 'firestore.js' }
const ENV = ['API_KEY', 'AUTH_DOMAIN', 'PROJECT_ID', 'STORAGE_BUCKET', 'MESSAGING_SENDER_ID', 'APP_ID']

// It is always Saturday 26 December 2026 when a page opens, and the clock runs on from
// there. A sample opens in the morning, so the evening check-in question doesn't cover
// it, and its timer is paused five seconds before the end, to try what happens then.
const SAMPLE = {
  time: '2026-12-26T10:00',
  timer: { goalId: 'run', label: 'Run a 5K: 20 minutes running or walking', left: 5, hidden: true },
  head: '<title>Accountability (sample)</title>',
}
const DEMO = {
  time: '2026-12-26T19:30',
  timer: { goalId: 'spanish', label: 'Learn Spanish: 15 minutes practice', left: 1483, rounds: 2 },
  head: `<!-- A built copy of the app with made-up data, kept in memory. Do not edit it by hand. -->
    <title>Accountability demo</title>
    <meta name="description" content="Try the goal tracker with one made-up week. No sign-up, and nothing is saved." />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />`,
}

// Runs before the app: sets the clock, and keeps the page out of the real app's storage.
function setUp({ time, timer }) {
  const Real = Date
  const at = new URLSearchParams(location.search).get('at')
  const shift = new Real(at ?? time).getTime() - Real.now()
  window.Date = class Date extends Real {
    constructor(...parts) {
      if (parts.length) super(...parts)
      else super(Real.now() + shift)
    }
    static now() {
      return Real.now() + shift
    }
  }
  const kept = new Map([['timer:demo', JSON.stringify(timer)]])
  for (const uid of ['demo', 'newcomer', 'older', 'plain', 'starter']) kept.set(`tutorial-seen:${uid}`, '99')
  window.__sampleStorage = {
    getItem: (key) => kept.get(key) ?? null,
    setItem: (key, value) => void kept.set(key, String(value)),
    removeItem: (key) => void kept.delete(key),
  }
  // Inside a phone frame: a phone shows no scrollbar.
  if (window.top !== window) document.documentElement.style.scrollbarWidth = 'none'
}

async function buildPage(src, out, version) {
  const { head, ...start } = version === 'demo' ? DEMO : SAMPLE
  const sample = {
    name: 'sample',
    enforce: 'pre',
    resolveId(id, importer) {
      if (FAKES[id]) return `${HERE}/fake/${FAKES[id]}`
      if (id.startsWith('./src/')) return path.posix.join(src, id.slice(6))
      // A changed copy of src has no packages of its own; the project has them.
      if (/^[a-z@]/i.test(id) && !path.isAbsolute(id) && importer) {
        return this.resolve(id, `${PROJECT}/src/main.jsx`, { skipSelf: true })
      }
    },
    transform(code, id) {
      // The page's address is a file, so the app's own address goes after a #.
      if (slashes(id) === path.posix.join(src, 'App.jsx')) return code.replaceAll('BrowserRouter', 'HashRouter')
    },
  }
  const result = await build({
    configFile: false,
    root: HERE,
    logLevel: 'error',
    plugins: [sample, react()],
    define: {
      localStorage: '__sampleStorage',
      __VERSION__: JSON.stringify(version),
      ...Object.fromEntries(ENV.map((name) => [`import.meta.env.VITE_FIREBASE_${name}`, '"sample"'])),
    },
    build: {
      write: false,
      cssCodeSplit: false,
      modulePreload: false,
      chunkSizeWarningLimit: 5000,
      rollupOptions: { input: `${HERE}/entry.jsx`, output: { format: 'iife' } },
    },
  })
  const files = [result].flat()[0].output
  const js = files.find((file) => file.type === 'chunk').code
  const css = files.filter((file) => file.fileName.endsWith('.css')).map((file) => file.source).join('\n')

  writeFileSync(
    out,
    `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <meta name="theme-color" content="#eeebe3" />
    ${head}
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&display=swap" rel="stylesheet" />
    <style>
${css}
    </style>
  </head>
  <body>
    <div id="root"></div>
    <script>
(${setUp})(${JSON.stringify(start)})
    </script>
    <script>
${js.replaceAll('</script', '<\\/script')}
    </script>
  </body>
</html>
`,
  )
  console.log(out)
}

const [target] = process.argv.slice(2)
if (target === '--demo') {
  await buildPage(`${PROJECT}/src`, `${PROJECT}/public/demo.html`, 'demo')
} else if (target && existsSync(path.join(target, 'App.jsx'))) {
  mkdirSync(MOCKUPS, { recursive: true })
  await Promise.all([
    buildPage(`${PROJECT}/src`, `${MOCKUPS}/now.html`, 'now'),
    buildPage(slashes(path.resolve(target)), `${MOCKUPS}/new.html`, 'new'),
  ])
  copyFileSync(`${HERE}/what-changes.html`, `${MOCKUPS}/what-changes.html`)
  console.log(`Next: list the changes in ${MOCKUPS}/changes.js`)
} else {
  console.error('Give the folder with the changed copy of src/, or --demo.')
  process.exit(1)
}
