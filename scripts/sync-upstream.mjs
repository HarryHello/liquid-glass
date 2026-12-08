import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')
const config = JSON.parse(readFileSync(resolve(ROOT, '.upstream-sync.json'), 'utf8'))

const args = new Set(process.argv.slice(2))
const cmd = process.argv[2] || 'check'
const offline = args.has('--offline')

function git(cmdArgs, allowFailure = false) {
  try {
    return execFileSync('git', cmdArgs, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
  } catch (err) {
    if (allowFailure) return null
    throw err
  }
}

function checkVerbatimIntegrity() {
  const diff = git(['diff', '--name-only', config.syncedCommit, '--', ...config.verbatimFiles], true)
  if (diff === null) {
    console.warn(`Warning: commit ${config.syncedCommit} not found locally; skipping verbatim commit diff check.`)
    return true
  }
  if (diff.length > 0) {
    console.error('Verbatim core drift detected in:')
    for (const file of diff.split('\n')) console.error(`  - ${file}`)
    return false
  }
  console.log(`✓ All ${config.verbatimFiles.length} verbatim core files match upstream commit ${config.syncedCommit}.`)
  return true
}

function ensureRemote() {
  const url = git(['remote', 'get-url', config.upstreamRemote], true)
  if (!url) {
    git(['remote', 'add', config.upstreamRemote, config.upstreamRepo])
  }
}

function checkUpstreamUpdates() {
  ensureRemote()
  git(['fetch', config.upstreamRemote, config.upstreamBranch])
  const remoteRef = `${config.upstreamRemote}/${config.upstreamBranch}`
  const head = git(['rev-parse', '--short', remoteRef])
  const changed = git(['diff', '--name-only', `${config.syncedCommit}..${remoteRef}`, '--', 'src/components/liquid-glass/'])

  if (!changed) {
    console.log(`✓ Up to date with ${remoteRef} (${head}).`)
    return
  }

  const files = changed.split('\n').filter(Boolean)
  const verbatimChanged = files.filter((f) => config.verbatimFiles.includes(f))
  const portedChanged = files.filter((f) => Object.prototype.hasOwnProperty.call(config.portedFiles, f))
  const otherChanged = files.filter((f) => !config.verbatimFiles.includes(f) && !Object.prototype.hasOwnProperty.call(config.portedFiles, f))

  console.log(`Upstream ${remoteRef} is at ${head} (synced baseline: ${config.syncedCommit}):`)
  if (verbatimChanged.length) {
    console.log('\n  [Verbatim Core — auto-syncable via `npm run sync:core`]')
    for (const f of verbatimChanged) console.log(`    - ${f}`)
  }
  if (portedChanged.length) {
    console.log('\n  [Ported Vue Adapters — review upstream diff & port to Vue target]')
    for (const f of portedChanged) console.log(`    - ${f} -> ${config.portedFiles[f]}`)
  }
  if (otherChanged.length) {
    console.log('\n  [New / Other Upstream Files]')
    for (const f of otherChanged) console.log(`    - ${f}`)
  }
}

function syncCore() {
  ensureRemote()
  git(['fetch', config.upstreamRemote, config.upstreamBranch])
  const remoteRef = `${config.upstreamRemote}/${config.upstreamBranch}`
  const changed = git(['diff', '--name-only', `${config.syncedCommit}..${remoteRef}`, '--', ...config.verbatimFiles])
  if (!changed) {
    console.log('✓ Verbatim core already up to date with upstream.')
    return
  }
  const files = changed.split('\n').filter(Boolean)
  git(['checkout', remoteRef, '--', ...files])
  console.log(`✓ Updated ${files.length} verbatim core file(s) from ${remoteRef}:`)
  for (const f of files) console.log(`  - ${f}`)
  console.log('\nReview any adapted Vue changes via `node scripts/sync-upstream.mjs check`, then run `pnpm typecheck && pnpm build`.')
}

if (cmd === 'sync-core') {
  syncCore()
} else if (cmd === 'check') {
  const ok = checkVerbatimIntegrity()
  if (!ok) process.exitCode = 1
  if (!offline) {
    checkUpstreamUpdates()
  } else {
    console.log('✓ Offline check complete.')
  }
} else {
  console.error(`Unknown command "${cmd}". Use "check [--offline]" or "sync-core".`)
  process.exit(1)
}
