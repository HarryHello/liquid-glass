<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { turnTheme, useTheme, warmTheme } from './app/theme'
import { setGlassTempo, type GlassTempo } from './components/liquid-glass/engine'
import { GlassSlideToConfirm } from './components/liquid-glass/glass-slide-to-confirm'
import { GlassToaster } from './components/liquid-glass/glass-toast'
import { pullPage, sweepFrom, sweepPage } from './components/liquid-glass/glass-sweep'
import { CATALOG, type CatalogItem } from './docs/catalog'
import { DEMOS, DEMO_SOURCES } from './docs/demos'

type PageId = 'overview' | 'install' | 'upstream' | string

const LANDING_TURN = { edge: 30, tones: 0.15, linger: 0.3, sink: 1, beat: 380 }

const theme = useTheme()
const tempo = ref<GlassTempo>('default')
const mobileMenuOpen = ref(false)
const showCode = ref(false)
const copiedKey = ref<string | null>(null)
const heroSlideRef = ref<HTMLDivElement | null>(null)

function readHash(): PageId {
  if (typeof window === 'undefined') return 'overview'
  const raw = window.location.hash.replace(/^#/, '')
  if (!raw || raw === 'overview') return 'overview'
  if (raw === 'install' || raw === 'upstream') return raw
  if (CATALOG.some((c) => c.slug === raw)) return raw
  return 'overview'
}

const activePage = ref<PageId>(readHash())

const syncHash = () => {
  activePage.value = readHash()
  mobileMenuOpen.value = false
}

onMounted(() => {
  window.addEventListener('hashchange', syncHash)
})

onBeforeUnmount(() => {
  window.removeEventListener('hashchange', syncHash)
})

function navigate(id: PageId) {
  activePage.value = id
  mobileMenuOpen.value = false
  showCode.value = false
  if (typeof window !== 'undefined') {
    window.location.hash = id === 'overview' ? '#overview' : `#${id}`
    window.scrollTo({ top: 0, behavior: 'auto' })
  }
}

const activeItem = computed<CatalogItem | null>(() => {
  return CATALOG.find((c) => c.slug === activePage.value) ?? null
})

const activeIndex = computed(() => CATALOG.findIndex((c) => c.slug === activePage.value))
const prevItem = computed(() => (activeIndex.value > 0 ? CATALOG[activeIndex.value - 1] : null))
const nextItem = computed(() => (activeIndex.value >= 0 && activeIndex.value < CATALOG.length - 1 ? CATALOG[activeIndex.value + 1] : null))

function toggleTempo() {
  const next: GlassTempo = tempo.value === 'default' ? 'quick' : 'default'
  tempo.value = next
  setGlassTempo(next)
}

function handleThemeClick(event: MouseEvent) {
  const next = theme.value === 'dark' ? 'light' : 'dark'
  turnTheme(next, event.currentTarget as Element)
}

async function copyText(text: string, key: string) {
  try {
    await navigator.clipboard.writeText(text)
    copiedKey.value = key
    setTimeout(() => {
      if (copiedKey.value === key) copiedKey.value = null
    }, 1600)
  } catch {}
}

function installCommand(slug: string) {
  const base = typeof window !== 'undefined' ? window.location.origin : ''
  return `pnpm dlx shadcn-vue@latest add ${base}/r/${slug}.json`
}

watch(
  heroSlideRef,
  (box, _, onCleanup) => {
    const slider = box?.querySelector('[role="slider"]')
    if (!slider) return
    const stop = pullPage(slider, 'center')
    onCleanup(stop)
  },
  { flush: 'post', immediate: true },
)

function handleHeroConfirm() {
  const el = heroSlideRef.value
  if (!el) {
    navigate('button')
    return
  }
  const { at, keep, above } = sweepFrom(el, 'center')
  const played = sweepPage({
    at,
    keep,
    above,
    from: 'center',
    colors: null,
    tune: LANDING_TURN,
    work: Promise.resolve(),
    change: () => navigate('button'),
  })
  if (!played) navigate('button')
}
</script>

<template>
  <div class="min-h-screen bg-background text-foreground">
    <!-- Header -->
    <header class="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-md">
      <div class="mx-auto flex h-14 max-w-[1320px] items-center justify-between px-4 sm:px-6">
        <div class="flex items-center gap-3">
          <button
            type="button"
            class="inline-flex cursor-pointer items-center gap-2 rounded-lg py-1 text-left press"
            @click="navigate('overview')"
          >
            <span class="text-body font-light tracking-tight">Liquid<strong class="font-semibold">Glass</strong></span>
            <span class="rounded-full border border-border-strong bg-stage px-2 py-0.5 text-micro font-medium text-muted-foreground">
              Vue 3.5
            </span>
          </button>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            class="hidden cursor-pointer items-center gap-1.5 rounded-full border border-border-strong bg-surface px-3 py-1.5 text-caption font-medium text-foreground sm:inline-flex press"
            @click="toggleTempo"
          >
            <span class="size-1.5 rounded-full" :class="tempo === 'quick' ? 'bg-brand' : 'bg-muted-foreground'" />
            Tempo: {{ tempo }}
          </button>

          <button
            type="button"
            class="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border-strong bg-surface px-3 py-1.5 text-caption font-medium text-foreground press"
            @pointerenter="warmTheme"
            @focus="warmTheme"
            @click="handleThemeClick"
          >
            <span>{{ theme === 'dark' ? 'Light' : 'Dark' }}</span>
          </button>

          <button
            type="button"
            class="inline-flex cursor-pointer items-center justify-center rounded-lg border border-border-strong bg-surface p-2 text-foreground lg:hidden press"
            aria-label="Toggle navigation"
            @click="mobileMenuOpen = !mobileMenuOpen"
          >
            <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <path v-if="!mobileMenuOpen" d="M4 7h16M4 12h16M4 17h16" />
              <path v-else d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
      </div>
    </header>

    <!-- Main Frame -->
    <div class="mx-auto flex max-w-[1320px] border-x border-rail">
      <!-- Sidebar -->
      <aside
        class="w-64 shrink-0 border-r border-rail bg-background p-4 lg:sticky lg:top-14 lg:block lg:h-[calc(100vh-3.5rem)] lg:overflow-y-auto"
        :class="mobileMenuOpen ? 'fixed inset-x-0 top-14 bottom-0 z-20 block w-full overflow-y-auto' : 'hidden'"
      >
        <div class="space-y-6">
          <div>
            <p class="px-2.5 text-micro font-semibold tracking-wider text-muted-foreground uppercase">Guide</p>
            <nav class="mt-2 space-y-0.5">
              <button
                type="button"
                class="flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-ui transition"
                :class="activePage === 'overview' ? 'bg-muted font-medium text-foreground' : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'"
                @click="navigate('overview')"
              >
                <span>Overview</span>
              </button>
              <button
                type="button"
                class="flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-ui transition"
                :class="activePage === 'install' ? 'bg-muted font-medium text-foreground' : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'"
                @click="navigate('install')"
              >
                <span>Installation</span>
              </button>
              <button
                type="button"
                class="flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-ui transition"
                :class="activePage === 'upstream' ? 'bg-muted font-medium text-foreground' : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'"
                @click="navigate('upstream')"
              >
                <span>Upstream Sync</span>
                <span class="rounded bg-stage px-1.5 py-0.5 text-micro text-muted-foreground">v3.2.4</span>
              </button>
            </nav>
          </div>

          <div>
            <p class="px-2.5 text-micro font-semibold tracking-wider text-muted-foreground uppercase">Components</p>
            <nav class="mt-2 space-y-0.5">
              <button
                v-for="item in CATALOG"
                :key="item.slug"
                type="button"
                class="flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-ui transition"
                :class="activePage === item.slug ? 'bg-muted font-medium text-foreground' : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'"
                @click="navigate(item.slug)"
              >
                <span>{{ item.title }}</span>
                <span class="text-micro text-faint">{{ item.verb }}</span>
              </button>
            </nav>
          </div>
        </div>
      </aside>

      <!-- Content -->
      <main class="min-w-0 flex-1 px-4 py-8 sm:px-8 lg:px-12 lg:py-12">
        <!-- Overview -->
        <section v-if="activePage === 'overview'" class="space-y-12">
          <div class="relative overflow-hidden rounded-3xl border border-border bg-stage p-8 sm:p-12">
            <div aria-hidden="true" class="pointer-events-none flex flex-wrap gap-3 opacity-85">
              <span class="h-5 w-16 rounded-full bg-[#3b82f6]" />
              <span class="h-5 w-12 rounded-full bg-[#ec4899]" />
              <span class="h-5 w-20 rounded-full bg-[#10b981]" />
              <span class="h-5 w-10 rounded-full bg-[#f59e0b]" />
            </div>

            <h1 class="mt-6 font-display text-3xl tracking-tight sm:text-5xl">
              Liquid Glass UI for Vue 3.5
            </h1>
            <p class="mt-4 max-w-2xl text-lead text-muted-foreground">
              Real-time WebGL2 refraction, spring-coupled optics, and accessible UI SDK primitives in portable Vue 3 modules — engineered to keep the upstream WebGL2 kernel verbatim for effortless sync.
            </p>

            <div class="mt-8 flex flex-wrap items-center gap-4">
              <div ref="heroSlideRef" data-sweep-keep class="w-full max-w-xs">
                <GlassSlideToConfirm
                  label="Slide to explore kit"
                  confirm-label="Opening…"
                  :on-confirm="handleHeroConfirm"
                />
              </div>

              <button
                type="button"
                class="cursor-pointer rounded-full border border-border-strong bg-surface px-5 py-3 text-ui font-medium text-foreground press"
                @click="navigate('install')"
              >
                Installation & CLI
              </button>
            </div>
          </div>

          <div class="space-y-4">
            <div class="flex items-end justify-between border-b border-border pb-3">
              <div>
                <h2 class="font-display text-title">Component Catalog</h2>
                <p class="text-body-sm text-muted-foreground">Select any primitive to interact with its WebGL2 demo and copy ready-to-use Vue code.</p>
              </div>
            </div>

            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <button
                v-for="item in CATALOG"
                :key="item.slug"
                type="button"
                class="group flex cursor-pointer flex-col justify-between rounded-2xl border border-border bg-surface p-5 text-left transition hover:border-border-strong"
                @click="navigate(item.slug)"
              >
                <div>
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-body font-semibold text-foreground">{{ item.title }}</span>
                    <span class="rounded-full bg-stage px-2.5 py-0.5 text-micro font-medium text-muted-foreground">
                      {{ item.verb }}
                    </span>
                  </div>
                  <p class="mt-1 font-mono text-caption text-brand">{{ item.name }}</p>
                  <p class="mt-2.5 text-body-sm text-muted-foreground">{{ item.signature }}</p>
                </div>

                <div class="mt-4 flex items-center justify-between border-t border-border pt-3 text-caption text-muted-foreground">
                  <span>Interactive demo</span>
                  <span class="transition-transform group-hover:translate-x-0.5">→</span>
                </div>
              </button>
            </div>
          </div>
        </section>

        <!-- Installation -->
        <section v-else-if="activePage === 'install'" class="max-w-3xl space-y-8">
          <div>
            <p class="text-caption font-semibold tracking-wider text-brand uppercase">Setup</p>
            <h1 class="mt-1 font-display text-3xl sm:text-4xl">Installation</h1>
            <p class="mt-3 text-lead text-muted-foreground">
              Install directly via the shadcn-vue registry or copy the dependency-free folder into your Vue 3.5 + Tailwind CSS v4 project.
            </p>
          </div>

          <div class="space-y-4 rounded-2xl border border-border bg-surface p-6">
            <h2 class="text-body font-semibold">1. Install pinned UI SDK dependencies</h2>
            <p class="text-body-sm text-muted-foreground">
              Both UI SDK packages are in beta and must stay pinned to the exact same version.
            </p>
            <div class="flex items-center justify-between gap-3 rounded-xl bg-code p-3.5 font-mono text-ui">
              <code>pnpm add @ui-sdk/core@0.1.0-beta.13 @ui-sdk/vue@0.1.0-beta.13</code>
              <button
                type="button"
                class="shrink-0 cursor-pointer rounded-lg border border-border bg-surface px-2.5 py-1 text-caption font-sans"
                @click="copyText('pnpm add @ui-sdk/core@0.1.0-beta.13 @ui-sdk/vue@0.1.0-beta.13', 'deps')"
              >
                {{ copiedKey === 'deps' ? 'Copied' : 'Copy' }}
              </button>
            </div>
          </div>

          <div class="space-y-4 rounded-2xl border border-border bg-surface p-6">
            <h2 class="text-body font-semibold">2. Add the full kit via shadcn-vue</h2>
            <div class="flex items-center justify-between gap-3 rounded-xl bg-code p-3.5 font-mono text-ui">
              <code class="truncate">{{ installCommand('liquid-glass') }}</code>
              <button
                type="button"
                class="shrink-0 cursor-pointer rounded-lg border border-border bg-surface px-2.5 py-1 text-caption font-sans"
                @click="copyText(installCommand('liquid-glass'), 'kit')"
              >
                {{ copiedKey === 'kit' ? 'Copied' : 'Copy' }}
              </button>
            </div>
          </div>

          <div class="space-y-3 rounded-2xl border border-border bg-surface p-6">
            <h2 class="text-body font-semibold">3. Backdrop requirements (Important)</h2>
            <ul class="list-disc space-y-1.5 pl-5 text-body-sm text-muted-foreground">
              <li>Clear glass samples real DOM elements via <code class="font-mono text-foreground">dom-snapshot.ts</code>.</li>
              <li>Use flat colours and plain DOM nodes behind clear glass (avoid CSS gradients, external images, masks, or CSS filters directly behind clear panels).</li>
              <li>Set <code class="font-mono text-foreground">--glass-surface: var(--stage);</code> on <code class="font-mono text-foreground">:root</code> for standalone WebGL2 controls (Slider, Switch, Checkbox).</li>
            </ul>
          </div>
        </section>

        <!-- Upstream Sync -->
        <section v-else-if="activePage === 'upstream'" class="max-w-3xl space-y-8">
          <div>
            <p class="text-caption font-semibold tracking-wider text-brand uppercase">Architecture</p>
            <h1 class="mt-1 font-display text-3xl sm:text-4xl">Upstream Sync Strategy</h1>
            <p class="mt-3 text-lead text-muted-foreground">
              Tracks <code class="font-mono text-foreground">bilalgursen/liquid-glass</code> (commit <code class="font-mono text-foreground">54339a3</code> · v3.2.4) while keeping Vue 3 ergonomics first-class.
            </p>
          </div>

          <div class="grid gap-4 sm:grid-cols-2">
            <div class="rounded-2xl border border-border bg-surface p-5">
              <p class="text-micro font-semibold tracking-wider text-kind-new uppercase">Verbatim Core</p>
              <p class="mt-2 text-body-sm text-muted-foreground">
                <code class="font-mono text-foreground">engine.ts</code>, <code class="font-mono text-foreground">dom-snapshot.ts</code>, <code class="font-mono text-foreground">glass-gather.ts</code>, <code class="font-mono text-foreground">glass-sweep.ts</code>, <code class="font-mono text-foreground">glass-wave-*</code>, and <code class="font-mono text-foreground">controls/glass/*</code> remain byte-for-byte identical to upstream TypeScript.
              </p>
            </div>
            <div class="rounded-2xl border border-border bg-surface p-5">
              <p class="text-micro font-semibold tracking-wider text-kind-improved uppercase">Thin Vue Adapters</p>
              <p class="mt-2 text-body-sm text-muted-foreground">
                Built cleanly with <code class="font-mono text-foreground">defineComponent</code> + <code class="font-mono text-foreground">h()</code> + <code class="font-mono text-foreground">@ui-sdk/vue</code> so JSX diffs from upstream map almost line-for-line.
              </p>
            </div>
          </div>

          <div class="space-y-4 rounded-2xl border border-border bg-surface p-6">
            <h2 class="text-body font-semibold">Sync Commands</h2>
            <div class="space-y-2 font-mono text-ui">
              <div class="rounded-xl bg-code p-3">pnpm sync:check</div>
              <div class="rounded-xl bg-code p-3">pnpm sync:core</div>
            </div>
          </div>
        </section>

        <!-- Component Page -->
        <section v-else-if="activeItem" class="space-y-10">
          <div class="space-y-3">
            <div class="flex flex-wrap items-center gap-2.5">
              <span class="rounded-full bg-stage px-3 py-0.5 text-caption font-medium text-muted-foreground">
                {{ activeItem.verb }}
              </span>
              <span class="font-mono text-caption text-brand">{{ activeItem.name }}</span>
            </div>
            <h1 class="font-display text-3xl sm:text-4xl">{{ activeItem.title }}</h1>
            <p class="max-w-2xl text-lead text-muted-foreground">{{ activeItem.summary }}</p>
          </div>

          <!-- Live Demo Stage -->
          <div class="rounded-3xl border border-border bg-surface p-3 shadow-xs">
            <component :is="DEMOS[activeItem.slug]" v-if="DEMOS[activeItem.slug]" :key="activeItem.slug" />
          </div>

          <!-- CLI Install + Deps -->
          <div class="rounded-2xl border border-border bg-surface p-5 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="text-ui font-semibold">Install component</span>
              <span v-if="activeItem.deps.length" class="text-caption text-muted-foreground">
                Requires <code class="font-mono">{{ activeItem.deps.join(', ') }}</code>
              </span>
              <span v-else class="text-caption text-kind-new">Zero runtime dependencies</span>
            </div>

            <div class="flex items-center justify-between gap-3 rounded-xl bg-code px-4 py-3 font-mono text-ui">
              <code class="truncate">{{ installCommand(activeItem.slug) }}</code>
              <button
                type="button"
                class="shrink-0 cursor-pointer rounded-lg border border-border bg-surface px-3 py-1 text-caption font-sans font-medium press"
                @click="copyText(installCommand(activeItem.slug), activeItem.slug)"
              >
                {{ copiedKey === activeItem.slug ? 'Copied' : 'Copy' }}
              </button>
            </div>
          </div>

          <!-- Source Code -->
          <div class="rounded-2xl border border-border bg-surface overflow-hidden">
            <div class="flex items-center justify-between border-b border-border px-5 py-3">
              <button
                type="button"
                class="cursor-pointer text-ui font-semibold text-foreground"
                @click="showCode = !showCode"
              >
                {{ showCode ? 'Hide Vue example code' : 'View Vue example code' }}
              </button>
              <button
                v-if="DEMO_SOURCES[activeItem.slug]"
                type="button"
                class="cursor-pointer rounded-lg border border-border bg-stage px-3 py-1 text-caption font-medium press"
                @click="copyText(DEMO_SOURCES[activeItem.slug], `code-${activeItem.slug}`)"
              >
                {{ copiedKey === `code-${activeItem.slug}` ? 'Copied' : 'Copy code' }}
              </button>
            </div>
            <pre v-if="showCode && DEMO_SOURCES[activeItem.slug]" class="overflow-x-auto bg-code p-5 font-mono text-ui leading-relaxed text-foreground"><code>{{ DEMO_SOURCES[activeItem.slug] }}</code></pre>
          </div>

          <!-- Props Table -->
          <div class="space-y-3">
            <h2 class="font-display text-title">Props</h2>
            <div class="overflow-x-auto rounded-2xl border border-border bg-surface">
              <table class="w-full border-collapse text-left text-ui">
                <thead>
                  <tr class="border-b border-border bg-stage/60 text-caption font-semibold text-muted-foreground">
                    <th class="px-4 py-3">Prop</th>
                    <th class="px-4 py-3">Type</th>
                    <th class="px-4 py-3">Default</th>
                    <th class="px-4 py-3">Description</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-border">
                  <tr v-for="prop in activeItem.props" :key="prop.name">
                    <td class="px-4 py-3 font-mono font-medium text-foreground whitespace-nowrap">{{ prop.name }}</td>
                    <td class="px-4 py-3 font-mono text-caption text-brand whitespace-nowrap">{{ prop.type }}</td>
                    <td class="px-4 py-3 font-mono text-caption text-muted-foreground whitespace-nowrap">{{ prop.default ?? '—' }}</td>
                    <td class="px-4 py-3 text-body-sm text-muted-foreground">{{ prop.description }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- When to use -->
          <div class="space-y-3">
            <h2 class="font-display text-title">When to use</h2>
            <ul class="space-y-2 rounded-2xl border border-border bg-surface p-5 text-body-sm text-muted-foreground">
              <li v-for="(line, i) in activeItem.when" :key="i" class="flex gap-2.5">
                <span class="text-brand">•</span>
                <span>{{ line }}</span>
              </li>
            </ul>
          </div>

          <!-- Prev / Next -->
          <div class="flex items-center justify-between border-t border-border pt-6">
            <button
              v-if="prevItem"
              type="button"
              class="cursor-pointer rounded-xl border border-border bg-surface px-4 py-2.5 text-left text-ui press"
              @click="navigate(prevItem.slug)"
            >
              <span class="block text-micro text-muted-foreground">Previous</span>
              <span class="font-semibold text-foreground">← {{ prevItem.title }}</span>
            </button>
            <div v-else />

            <button
              v-if="nextItem"
              type="button"
              class="cursor-pointer rounded-xl border border-border bg-surface px-4 py-2.5 text-right text-ui press"
              @click="navigate(nextItem.slug)"
            >
              <span class="block text-micro text-muted-foreground">Next</span>
              <span class="font-semibold text-foreground">{{ nextItem.title }} →</span>
            </button>
          </div>
        </section>
      </main>
    </div>

    <GlassToaster title="Notifications" />
  </div>
</template>
