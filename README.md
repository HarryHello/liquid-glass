# Liquid Glass UI — Vue 3.5

Real-time WebGL2 refractive liquid glass UI components for **Vue 3.5 + Tailwind CSS v4**, ported faithfully from [bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass) with [`@ui-sdk/vue`](https://uisdk.dev) accessibility and a `shadcn-vue` compatible component registry.

## Architecture

- **Verbatim WebGL2 & Spring Physics Core**: All 11 pure-TypeScript rendering, DOM snapshotting, wave distortion, and spring solver modules stay byte-for-byte identical to upstream (`54339a3`) for effortless upstream tracking.
- **Portable Vue 3.5 Component Kit**: Modular `defineComponent` + `h()` `.ts` modules under [`src/components/liquid-glass/`](src/components/liquid-glass/index.ts) using relative imports only — zero `@/` aliases, zero React dependencies.
- **UI SDK Accessibility**: Interactive components build directly on `@ui-sdk/core@0.1.0-beta.13` and `@ui-sdk/vue@0.1.0-beta.13` for keyboard navigation, focus trapping, form association, and ARIA.
- **Standalone Controls**: `RangeSlider`, `Switch`, and `Checkbox` include their own refractive WebGL2 canvas runtime (`controls/glass/runtime.ts`).

## Quick Start

Install dependencies in this workspace:

```bash
pnpm install
```

Run the interactive Vue 3.5 showcase & live examples:

```bash
pnpm dev
```

Generate registry JSONs (`/r/*.json`) and Markdown/LLM reference files (`/docs/*.md`, `/llms.txt`), typecheck, and build:

```bash
pnpm gen:registry
pnpm typecheck
pnpm build
```

## Installing in a Vue 3.5 Project

Pin both `@ui-sdk/core` and `@ui-sdk/vue` to the same exact beta release:

```bash
pnpm add @ui-sdk/core@0.1.0-beta.13 @ui-sdk/vue@0.1.0-beta.13
```

Then either add components via the generated `shadcn-vue` registry (`/r/<name>.json` or `/r/liquid-glass.json`) or copy `src/components/liquid-glass/` verbatim into your project.

## Upstream Tracking

See [UPSTREAM.md](UPSTREAM.md) for the two-tier sync strategy and automated watch workflow:

```bash
pnpm sync:check
pnpm sync:core
```

## License & Credits

MIT License. Built on Bilal Gürsen's [Liquid Glass](https://github.com/bilalgursen/liquid-glass), incorporating open-source shader, motion, and timing models from Noman Ijaz / glimm, Jakub Antalik (Distortion Waves), Chánh Đại (`SlideToConfirm`), Lué Studio, Arc UI (`Date reel`), and Skiper UI.
