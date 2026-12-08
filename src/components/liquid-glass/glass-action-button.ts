// GlassActionButton — an async action button whose arrow sits in a separate glass droplet
// at the right end. When pressed, the droplet slides into the button and melts into one body
// of glass, and stays merged through `pending` and `success`:
//
//   <GlassActionButton :on-action="deploy" pending-label="Deploying…" success-label="Deployed">
//     Deploy
//   </GlassActionButton>
//
// Return a Promise from `onAction` (`@action`): the button stays pending until it settles, then settles
// into `success` (or returns to `idle` on rejection, showing `errorLabel` if given). The label's
// width smoothly tracks the text; plain text changes letter by letter out of a blur, a check
// draws itself in the merged icon slot, and the glass swells once (GlassLayer's `pulse`).
// Set `resetAfter` (ms) or change `resetKey` to split the droplet off again.
//
// After glimm's "Publish" demo (glimm.dev, MIT, Noman Ijaz):
// `sweep` calls `sweepPage` with the button's middle (`sweepFrom`), the request (`work`) and
// the route/state change (`change`). Without WebGL2 it is a plain button with a divider.
// COPY VERBATIM. MIT.

import { defineComponent, h, nextTick, onBeforeUnmount, onMounted, ref, watch, type CSSProperties, type PropType, type VNode } from 'vue'

import { GlassLayer, type GlassMaterial } from './glass-layer'
import { sweepFrom, sweepPage, type SWEEP, type SweepFrom } from './glass-sweep'
import { ensureStyle, extractPlainText, splitAttrs } from './vue-utils'

export type GlassActionState = 'idle' | 'pending' | 'success'

/** The page's turn on a success: `sweepPage`'s own options, with the action as its work. */
export type GlassActionSweep = {
  change?: () => unknown
  from?: SweepFrom
  colors?: readonly string[] | null
  tune?: Partial<typeof SWEEP>
}

export type GlassActionButtonProps = {
  /** Runs on press. Return a promise to stay pending until it settles. */
  onAction: () => unknown
  /** Called when `onAction` throws or rejects; the button returns to idle. */
  onActionError?: (error: unknown) => void
  /** Label while `onAction` runs. Default: the idle label. */
  pendingLabel?: string | VNode
  /** Label after `onAction` succeeds. Default: the idle label. */
  successLabel?: string | VNode
  /** Replaces the idle label after a failure, until the next press. */
  errorLabel?: string | VNode
  /** Milliseconds after a success before the droplet splits off again. 0 (default) stays merged. */
  resetAfter?: number
  /** Change it to return to idle: the droplet splits off again, and a running action's result is dropped. */
  resetKey?: unknown
  /** The droplet's idle icon. Default: an arrow. */
  icon?: VNode
  /** Turn the page on a success (`sweepPage`). */
  sweep?: boolean | GlassActionSweep
  material?: GlassMaterial
  size?: 'sm' | 'md' | 'lg'
  /** Clear glass: how much tint covers the backdrop (0–1). */
  tint?: number
  disabled?: boolean
  type?: 'button' | 'submit' | 'reset'
  class?: string
}

const sizes = {
  sm: { host: 'h-8 pl-4 text-[13px]', drop: 'size-8 [&_svg]:size-3.5', apart: 52, merged: 30, cap: 32 },
  md: { host: 'h-10 pl-5 text-sm', drop: 'size-10 [&_svg]:size-4', apart: 65, merged: 36, cap: 40 },
  lg: { host: 'h-12 pl-6 text-[15px]', drop: 'size-12 [&_svg]:size-[18px]', apart: 78, merged: 42, cap: 48 },
}
const MERGED_SHIFT = 3

const fallback: Record<GlassMaterial, string> = {
  clear:
    'border border-black/10 bg-white/60 text-neutral-900 shadow-sm backdrop-blur-md dark:border-white/15 dark:bg-white/10 dark:text-white data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900',
  tinted: '',
}

const LETTER = { duration: 0.25, gap: 0.01 }
const RISE = 0.25
const CHECK = 0.54
const SUCCESS_WAIT = 0.6
const LETTERS_CSS = `
@keyframes glass-letter{from{opacity:0;filter:blur(10px) brightness(0)}}
[data-glass-letter]{animation:glass-letter var(--glass-letter-time,.4s) var(--glass-letter-ease,ease-out) both;animation-delay:calc(var(--glass-c,0) * .01s)}
@keyframes glass-fade{from{opacity:0}}
@media (prefers-reduced-motion:reduce){[data-glass-letter]{animation:glass-fade .15s ease-out both}}
`

const fade = (to: string) => `linear-gradient(${to},transparent,#000 8px,#000 calc(100% - 8px),transparent)`
const LABEL_MASK: CSSProperties = {
  maskImage: `${fade('to right')},${fade('to bottom')}`,
  maskComposite: 'intersect',
  WebkitMaskImage: `${fade('to right')},${fade('to bottom')}`,
  WebkitMaskComposite: 'source-in',
}

const BEND: CSSProperties = { scale: 'var(--glass-bend, 1)' }
const ease = 'duration-300 ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none'

const svgProps = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' } as const
const Arrow = () =>
  h('svg', { ...svgProps, 'stroke-width': '2' }, [h('path', { d: 'M4 12h14' }), h('path', { d: 'm11 5 7 7-7 7' })])
const Spinner = () =>
  h('svg', { ...svgProps, 'stroke-width': '2.5', 'data-glass-spin': '' }, [h('path', { d: 'M21 12a9 9 0 1 1-6.22-8.56' })])
const Check = () =>
  h('svg', { ...svgProps, 'stroke-width': '2.5' }, [h('path', { 'data-glass-draw': '', d: 'M4.5 12.75l6 6 9-13.5' })])

export const GlassActionButton = defineComponent({
  name: 'GlassActionButton',
  inheritAttrs: false,
  props: {
    onAction: { type: Function as PropType<() => unknown>, required: true },
    onActionError: { type: Function as PropType<(error: unknown) => void>, default: undefined },
    pendingLabel: { type: [String, Object] as PropType<string | VNode>, default: undefined },
    successLabel: { type: [String, Object] as PropType<string | VNode>, default: undefined },
    errorLabel: { type: [String, Object] as PropType<string | VNode>, default: undefined },
    resetAfter: { type: Number, default: 0 },
    resetKey: { type: [String, Number, Boolean, Object] as PropType<unknown> },
    icon: { type: Object as PropType<VNode>, default: undefined },
    sweep: { type: [Boolean, Object] as PropType<boolean | GlassActionSweep>, default: false },
    material: { type: String as PropType<GlassMaterial>, default: 'clear' },
    size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md' },
    tint: { type: Number, default: undefined },
    disabled: { type: Boolean, default: false },
    type: { type: String as PropType<'button' | 'submit' | 'reset'>, default: 'button' },
  },
  setup(props, { attrs, slots }) {
    ensureStyle('liquid-glass-letters', LETTERS_CSS)

    const state = ref<GlassActionState>('idle')
    const failed = ref(false)
    const touched = ref(false)
    const labelWidth = ref<number | undefined>(undefined)
    const landed = ref(0)
    const sizer = ref<HTMLSpanElement | null>(null)
    let alive = true
    let runId = 0

    onMounted(() => {
      ensureStyle('liquid-glass-letters', LETTERS_CSS)
      alive = true
    })
    onBeforeUnmount(() => {
      alive = false
    })

    watch(
      sizer,
      (el, _, onCleanup) => {
        if (!el) return
        const ro = new ResizeObserver(() => {
          labelWidth.value = el.offsetWidth
        })
        ro.observe(el)
        onCleanup(() => ro.disconnect())
      },
      { flush: 'post', immediate: true },
    )

    watch(
      [state, () => props.resetAfter],
      ([cur, after], _, onCleanup) => {
        if (cur !== 'success' || !after) return
        const id = window.setTimeout(() => {
          state.value = 'idle'
        }, after)
        onCleanup(() => window.clearTimeout(id))
      },
      { flush: 'post' },
    )

    let lastKey = props.resetKey
    watch(
      () => props.resetKey,
      (next) => {
        if (Object.is(lastKey, next)) return
        lastKey = next
        runId++
        state.value = 'idle'
        failed.value = false
      },
    )

    const run = (host: HTMLButtonElement) => {
      if (state.value !== 'idle' || props.disabled) return
      const id = ++runId
      const current = () => alive && id === runId
      touched.value = true
      failed.value = false
      state.value = 'pending'
      const work = new Promise<unknown>((done) => done(props.onAction()))
      const land = () => {
        if (!current()) return
        state.value = 'success'
        landed.value += 1
      }
      const fail = (error: unknown) => {
        if (current()) {
          state.value = 'idle'
          failed.value = true
        }
        props.onActionError?.(error)
      }
      const turn = props.sweep === true ? {} : props.sweep || null
      if (!turn) {
        void work.then(land, fail)
        return
      }
      const change = async () => {
        land()
        const turned = await turn.change?.()
        await nextTick()
        return turned
      }
      const from = sweepFrom(host, turn.from)
      if (props.material === 'clear') from.under = null
      if (sweepPage({ ...from, colors: turn.colors, tune: turn.tune, work, change })) work.catch(fail)
      else work.then(change, fail)
    }

    return () => {
      const { className, style, rest } = splitAttrs(attrs)
      const s = sizes[props.size]
      const defaultContent = slots.default?.()
      const idleText = extractPlainText(defaultContent)
      const pendingNode = slots.pendingLabel ? slots.pendingLabel() : props.pendingLabel
      const successNode = slots.successLabel ? slots.successLabel() : props.successLabel
      const errorNode = slots.errorLabel ? slots.errorLabel() : props.errorLabel

      const labelContent =
        state.value === 'pending'
          ? (pendingNode ?? defaultContent)
          : state.value === 'success'
            ? (successNode ?? defaultContent)
            : failed.value
              ? (errorNode ?? defaultContent)
              : defaultContent

      const plainLabel =
        typeof labelContent === 'string'
          ? labelContent
          : Array.isArray(labelContent)
            ? extractPlainText(labelContent as VNode[])
            : null
      const spelled = plainLabel !== null
      const swap = touched.value ? { 'data-glass-in': '' } : {}
      const entrance = !touched.value ? 0 : spelled ? LETTER.duration + LETTER.gap * Math.max(0, Array.from(plainLabel).length - 1) : RISE
      const swollen = Math.max(entrance, touched.value ? CHECK : 0) + SUCCESS_WAIT
      const idleIcon = slots.icon ? slots.icon() : props.icon

      return h(
        'button',
        {
          ...rest,
          type: props.type,
          'data-glass-host': '',
          'data-glass-tempo': 'quick',
          'data-state': state.value,
          'aria-label': (rest['aria-label'] as string | undefined) ?? (plainLabel || idleText || undefined),
          'aria-busy': state.value === 'pending' ? 'true' : undefined,
          'aria-disabled': state.value !== 'idle' ? 'true' : undefined,
          disabled: props.disabled,
          onClick: (event: MouseEvent) => run(event.currentTarget as HTMLButtonElement),
          style: [{ paddingRight: `${s.merged}px` }, style],
          class: `inline-flex shrink-0 cursor-pointer items-center rounded-full font-semibold whitespace-nowrap outline-none select-none focus-visible:ring-2 focus-visible:ring-[#3291FF] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 aria-disabled:cursor-default ${s.host} ${fallback[props.material]} ${className}`.trim(),
        },
        [
          h(GlassLayer, {
            material: props.material,
            ...(props.tint !== undefined ? { tint: props.tint } : {}),
            droplet: state.value === 'idle' ? 'apart' : 'merged',
            pulse: landed.value,
            pulseHold: swollen,
          }),
          h(
            'span',
            {
              'aria-hidden': 'true',
              class: `relative -m-4 box-content inline-flex overflow-hidden p-4 transition-[width] ${ease}`,
              style: [{ width: labelWidth.value !== undefined ? `${labelWidth.value}px` : undefined }, LABEL_MASK, BEND],
            },
            [
              h('span', { ref: sizer, class: 'invisible absolute' }, labelContent),
              spelled
                ? h(
                    'span',
                    { key: state.value },
                    Array.from(plainLabel, (char, i) =>
                      h(
                        'span',
                        {
                          key: i,
                          ...(touched.value ? { 'data-glass-letter': '' } : {}),
                          style: { '--glass-c': i } as CSSProperties,
                        },
                        char,
                      ),
                    ),
                  )
                : h('span', { key: state.value, ...swap }, labelContent),
            ],
          ),
          h('span', {
            'aria-hidden': 'true',
            class: `shrink-0 transition-[width] ${ease}`,
            style: { width: `${state.value === 'idle' ? s.apart - s.merged : 0}px` },
          }),
          state.value === 'idle'
            ? h('span', {
                'aria-hidden': 'true',
                'data-glass-fallback': '',
                class: 'pointer-events-none absolute inset-y-2 w-px bg-current opacity-20',
                style: { right: `${s.cap}px` },
              })
            : null,
          h(
            'span',
            {
              'aria-hidden': 'true',
              'data-glass-drop': '',
              class: `pointer-events-none absolute top-0 right-0 flex items-center justify-center transition-[translate] [&_svg]:shrink-0 ${ease} ${s.drop}`,
              style: { ...BEND, translate: state.value === 'idle' ? undefined : `${-MERGED_SHIFT}px` },
            },
            [
              h(
                'span',
                { key: state.value, class: 'flex', ...swap },
                state.value === 'pending' ? Spinner() : state.value === 'success' ? Check() : (idleIcon ?? Arrow()),
              ),
            ],
          ),
          h('span', { class: 'sr-only' }, idleText ?? defaultContent),
          h(
            'span',
            { role: 'status', class: 'sr-only' },
            state.value === 'pending'
              ? (pendingNode ?? '')
              : state.value === 'success'
                ? (successNode ?? '')
                : failed.value
                  ? (errorNode ?? '')
                  : '',
          ),
        ],
      )
    }
  },
})

export default GlassActionButton
