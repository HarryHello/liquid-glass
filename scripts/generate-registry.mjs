import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { dirname, join, normalize, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')
const KIT_DIR = join(ROOT, 'src/components/liquid-glass')
const FORBIDDEN_RE = /(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"](@\/|#\/|react|react-dom|@ui-sdk\/react)(?:\/[^'"]*)?['"]/g
const RELATIVE_RE = /(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"](\.\.?\/[^'"]+)['"]|import\(\s*['"](\.\.?\/[^'"]+)['"]\s*\)/g

function resolveRelative(fromFile, spec) {
  const base = join(dirname(fromFile), spec)
  for (const candidate of [base, `${base}.ts`, `${base}.vue`, join(base, 'index.ts')]) {
    if (existsSync(candidate)) return candidate
  }
  throw new Error(`Unresolved relative import "${spec}" in ${relative(ROOT, fromFile)}`)
}

function walkKitClosure(entryPaths) {
  const seen = new Set()
  const files = []

  function visit(absPath) {
    const clean = normalize(absPath)
    if (seen.has(clean)) return
    seen.add(clean)

    const content = readFileSync(clean, 'utf8')
    const rel = relative(ROOT, clean).replace(/\\/g, '/')

    if (clean.startsWith(KIT_DIR)) {
      const bad = [...content.matchAll(FORBIDDEN_RE)]
      if (bad.length > 0) {
        throw new Error(`Forbidden import "${bad[0][1]}" inside kit file ${rel}. Kit files must use relative imports only and zero React dependencies.`)
      }
    }

    for (const match of content.matchAll(RELATIVE_RE)) {
      const spec = match[1] || match[2]
      if (!spec) continue
      const target = resolveRelative(clean, spec)
      visit(target)
    }

    files.push({
      path: rel,
      content,
      type: 'registry:component',
    })
  }

  for (const entry of entryPaths) {
    visit(join(ROOT, entry))
  }

  return files
}

async function loadCatalog() {
  const rawTs = readFileSync(join(ROOT, 'src/docs/catalog.ts'), 'utf8')
  const js = stripTypeScriptTypes(rawTs, { mode: 'strip' })
  const url = `data:text/javascript;base64,${Buffer.from(js, 'utf8').toString('base64')}`
  return await import(url)
}

export async function generateRegistry() {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))
  const { CATALOG, REGISTRY } = await loadCatalog()

  const pinVersion = (name) => {
    const ver = pkg.dependencies?.[name] ?? pkg.devDependencies?.[name]
    return ver ? `${name}@${ver}` : name
  }

  const outRegistryDir = join(ROOT, 'public/r')
  const outDocsDir = join(ROOT, 'public/docs')
  rmSync(outRegistryDir, { recursive: true, force: true })
  rmSync(outDocsDir, { recursive: true, force: true })
  mkdirSync(outRegistryDir, { recursive: true })
  mkdirSync(outDocsDir, { recursive: true })

  const registryIndex = {
    $schema: 'https://shadcn-vue.com/schema/registry.json',
    name: 'liquid-glass-revue',
    homepage: 'https://github.com/bilalgursen/liquid-glass',
    items: [],
  }

  for (const item of REGISTRY) {
    const files = walkKitClosure(item.entries)
    const dependencies = item.deps.map(pinVersion)

    const payload = {
      $schema: 'https://shadcn-vue.com/schema/registry-item.json',
      name: item.name,
      type: 'registry:component',
      title: item.title,
      description: item.description,
      dependencies,
      files,
    }

    writeFileSync(join(outRegistryDir, `${item.name}.json`), `${JSON.stringify(payload, null, 2)}\n`, 'utf8')
    registryIndex.items.push({
      name: item.name,
      type: 'registry:component',
      title: item.title,
      description: item.description,
      dependencies,
    })
  }

  writeFileSync(join(outRegistryDir, 'registry.json'), `${JSON.stringify(registryIndex, null, 2)}\n`, 'utf8')

  const llmsLines = [
    '# Liquid Glass UI — Vue 3.5',
    '',
    '> Real-time WebGL2 liquid glass components for Vue 3.5 + Tailwind CSS v4, backed by UI SDK (@ui-sdk/vue).',
    '',
    '## Docs',
    '',
  ]

  const llmsFullSections = [
    '# Liquid Glass UI — Vue 3.5 Reference',
    '',
    'Copy components directly from `src/components/liquid-glass/` or install via `shadcn-vue` (`/r/<slug>.json`).',
    '',
  ]

  for (const item of CATALOG) {
    const demoPath = join(ROOT, `src/docs/demos/${item.slug}.vue`)
    const demoSource = existsSync(demoPath) ? readFileSync(demoPath, 'utf8').trim() : ''

    const propsTable = [
      '| Prop | Type | Default | Description |',
      '| --- | --- | --- | --- |',
      ...item.props.map((p) => `| \`${p.name}\` | \`${p.type.replace(/\|/g, '\\|')}\` | \`${p.default ?? '—'}\` | ${p.description} |`),
    ].join('\n')

    const md = [
      `# ${item.title} (\`${item.name}\`)`,
      '',
      `> ${item.verb} — ${item.signature}`,
      '',
      item.summary,
      '',
      '## Install',
      '',
      '```bash',
      `pnpm dlx shadcn-vue@latest add /r/${item.slug}.json`,
      '```',
      '',
      item.deps.length ? `Requires pinned runtime dependencies: ${item.deps.map((d) => `\`${pinVersion(d)}\``).join(', ')}.` : 'Zero external runtime dependencies.',
      '',
      '## Example (Vue 3.5 SFC)',
      '',
      '```vue',
      demoSource,
      '```',
      '',
      '## Props',
      '',
      propsTable,
      '',
      '## When to use',
      '',
      ...item.when.map((w) => `- ${w}`),
      '',
    ].join('\n')

    writeFileSync(join(outDocsDir, `${item.slug}.md`), md, 'utf8')
    llmsLines.push(`- [${item.title} (\`${item.name}\`)](/docs/${item.slug}.md): ${item.signature}`)
    llmsFullSections.push(md, '---', '')
  }

  writeFileSync(join(ROOT, 'public/llms.txt'), `${llmsLines.join('\n')}\n`, 'utf8')
  writeFileSync(join(ROOT, 'public/llms-full.txt'), `${llmsFullSections.join('\n')}\n`, 'utf8')

  return { registryCount: REGISTRY.length, docsCount: CATALOG.length }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const result = await generateRegistry()
  console.log(`Generated ${result.registryCount} registry items and ${result.docsCount} markdown docs.`)
}
