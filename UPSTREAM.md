# Upstream Tracking & Sync Guide

`liquid-glass-reVue` maintains a strict boundary between upstream pure TypeScript physics/WebGL2 engines and Vue 3.5 adapter components, modeled on [`bilalgursen/liquid-glass`](https://github.com/bilalgursen/liquid-glass).

## Baseline

- **Upstream repository:** `https://github.com/bilalgursen/liquid-glass.git`
- **Upstream branch:** `main`
- **Synced commit:** `54339a3` (`v3.2.4`)

## Two-Tier Architecture

1. **Verbatim Core (11 files)** — Identical byte-for-byte to upstream `54339a3`:
   - `src/components/liquid-glass/engine.ts`
   - `src/components/liquid-glass/dom-snapshot.ts`
   - `src/components/liquid-glass/glass-gather.ts`
   - `src/components/liquid-glass/glass-sweep.ts`
   - `src/components/liquid-glass/glass-wave-model.ts`
   - `src/components/liquid-glass/glass-wave-renderer.ts`
   - `src/components/liquid-glass/controls/glass/draw.ts`
   - `src/components/liquid-glass/controls/glass/physics.ts`
   - `src/components/liquid-glass/controls/glass/refractionMap.ts`
   - `src/components/liquid-glass/controls/glass/runtime.ts`
   - `src/components/liquid-glass/controls/glass/tokens.ts`

2. **Thin Vue 3.5 Adapters (`defineComponent` + `h()`)**:
   - Written in TypeScript against `@ui-sdk/vue@0.1.0-beta.13` and `@ui-sdk/core@0.1.0-beta.13`.
   - Zero JSX compilation required inside the kit, strictly relative imports only (`./` / `../`).

## Sync Workflow

Check local verbatim integrity and inspect upstream changes:

```bash
pnpm sync:check
```

Check local verbatim integrity offline:

```bash
node scripts/sync-upstream.mjs check --offline
```

Pull upstream updates for the 11 verbatim core files cleanly:

```bash
pnpm sync:core
pnpm typecheck
pnpm build
```

When upstream also modifies `.tsx` component adapters, inspect `git diff 54339a3..upstream/main -- <upstream-file>` and apply the matching diff to the mapped `.ts` file listed in `.upstream-sync.json`, then update `syncedCommit` in `.upstream-sync.json`.
