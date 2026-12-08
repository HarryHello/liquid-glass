# Liquid Glass UI (Vue 3.5) — Working on this repo

Open-source Vue 3.5 liquid glass kit + interactive showcase app (`liquid-glass-reVue`), tracking upstream [`bilalgursen/liquid-glass`](https://github.com/bilalgursen/liquid-glass). MIT.

## Layout

| Path | What |
| --- | --- |
| `src/components/liquid-glass/` | The portable Vue 3.5 kit (`index.ts`, 26 Vue adapter `.ts` modules + `vue-utils.ts`, and 11 verbatim upstream pure-TS engine/physics/wave/control files). |
| `src/components/liquid-glass/controls/` | Standalone refractive `RangeSlider`, `Switch`, `Checkbox`, and `Icon`, sharing their own WebGL2 control runtime (`controls/glass/runtime.ts`). |
| `src/docs/catalog.ts` | Single source of truth for component metadata (`CATALOG`) and `shadcn-vue` registry definitions (`REGISTRY`). |
| `src/docs/demos/*.vue` | Copy-ready `<script setup lang="ts">` Vue SFC live examples imported via `src/docs/demos.ts`. |
| `src/app/theme.ts`, `src/App.vue`, `index.html` | Minimalist showcase chrome and interactive documentation stage (`bg-stage`, crisp 1px borders, WebGL2 `sweepPage` theme turn). |
| `scripts/generate-registry.mjs` | Generates `public/r/registry.json`, `public/r/*.json`, `public/docs/*.md`, `public/llms.txt`, and `public/llms-full.txt` at build/dev start. |
| `.upstream-sync.json`, `scripts/sync-upstream.mjs` | Verbatim core drift detection and clean upstream sync tooling. |

## Rules

- **Strictly relative imports in `src/components/liquid-glass/`**: Files inside `src/components/liquid-glass/` are copied into users' projects directly and distributed via `/r/*.json`. Never import `@/`, `#/`, `react`, `react-dom`, or `@ui-sdk/react` there (`scripts/generate-registry.mjs` fails the build if violated).
- **Never touch the 11 verbatim core files unless syncing upstream**: Keep `engine.ts`, `dom-snapshot.ts`, `glass-gather.ts`, `glass-sweep.ts`, `glass-wave-model.ts`, `glass-wave-renderer.ts`, and `controls/glass/{draw,physics,refractionMap,runtime,tokens}.ts` byte-for-byte identical to `.upstream-sync.json` (`syncedCommit`) unless asked or running `pnpm sync:core`.
- **Keep UI SDK packages pinned to exact matching versions**: `@ui-sdk/core` and `@ui-sdk/vue` (`0.1.0-beta.13`) must share one exact version across `package.json` and generated registry manifests.
- **Compose Vue function props safely**: `@ui-sdk/vue` components call function props directly (`Button.onClick`, `Menu.onAction`, `MenuItem.onSelect`, `Command.onAction`, `CommandItem.onSelect`, `DialogClose.action`, `ToastAction.onAction`, `ToastClose.action`). Always merge with `composeHandlers` from `vue-utils.ts` and never use `{ type: ... as PropType<unknown>, default: undefined }` (omitting `default` avoids Vue `undefined` prop narrowing in `h()`).
- **Clear-glass demo backdrops**: Backdrops behind clear glass must use flat colours and plain DOM elements (coloured shapes, blocks, text). Never put CSS gradients, images, SVGs, masks, or CSS filters directly behind clear glass snapshots.
- **No stale component counts**: Never write hardcoded component counts in site, docs, or README copy.
- **Run full verification before reporting completion**: Verify `npx vue-tsc --noEmit`, `npm run gen:registry`, `npm run build`, `node scripts/sync-upstream.mjs check --offline`, and verbatim core git diff.
