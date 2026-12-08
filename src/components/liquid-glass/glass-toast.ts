// GlassToast — news that arrives on the page. The page leans in towards the place the toast
// is about to stand, the toast comes up out of it, and a ripple runs out as the page lets go
// (glass-gather.ts). Toasts pile up behind the newest one. Press the pile and it opens into a
// list under a header of two glass buttons: one shows less (the list folds back into the pile),
// one clears it. Each toast is swiped away, closed from its corner, or leaves by itself.
//
// UI SDK owns the behaviour (the queue and its timers, the top layer, the stack's measures, the
// swipe, F6 and Escape, the announcements); the kit's engine owns the material.
// Needs @ui-sdk/core and @ui-sdk/vue. Without WebGL2 it is a plain frosted panel and the page stays still.
// COPY VERBATIM. MIT — https://github.com/bilalgursen/liquid-glass

import {
  Toast,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastRegion,
  ToastTitle,
  createToaster,
  toast as pageToaster,
  type ToastCloseProps,
  type ToastData,
  type ToastItem,
  type ToastRegionOptions,
} from '@ui-sdk/vue/toast'
import {
  Teleport,
  computed,
  defineComponent,
  h,
  inject,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  watch,
  type CSSProperties,
  type InjectionKey,
  type PropType,
  type VNode,
} from 'vue'

import { getGlassEngine } from './engine'
import { GlassButton } from './glass-button'
import { GATHER, canGather, gatherPage } from './glass-gather'
import { GLASS_REVEAL, GlassLayer, GlassReveal, type GlassOptics } from './glass-layer'
import { composeHandlers, splitAttrs } from './vue-utils'

export { createToaster, pageToaster as toast }
export type { ToastData as GlassToastData }

export type GlassToasterProps = {
  gather?: boolean
  offset?: number
  title?: string | VNode
  labels?: { less?: string; clear?: string }
  tint?: number
  blur?: number
  optics?: GlassOptics
  class?: string
  container?: Element | DocumentFragment | null
} & Pick<ToastRegionOptions, 'toaster' | 'side' | 'align' | 'maxVisible' | 'expanded' | 'shortcut' | 'pendingAnnouncement'>

export type GlassToastProps = {
  icon?: VNode | null
  class?: string
}

const TINT = 0.6
const BLUR = 10.25
const OPTICS: GlassOptics = {
  bendMode: 'radial',
  borderColor: '#000000',
  borderAlpha: 0.08,
  borderWidth: 0.3,
  frostMix: 0.89,
  frostEdge: 1.15,
  saturation: 1.5,
  refraction: 1,
  bendDepth: 0.7,
  bendCurve: 12,
  dispersion: 0,
  magnify: 0,
  light: 0,
  cursorLight: false,
  shadow: 0,
}
const DARK = { tintColor: '#000000', borderColor: '#ffffff', borderAlpha: 0.79 }
const SLACK = { x: 96, y: 240, fixedWidth: true }
const GAP = 10
const ROW = 44
const HEAD = ROW + 10

export const HAZE = { x: 40, top: 50, bottom: 40, rampX: 143, rampTop: 120, rampBottom: 0, layers: 4, peak: 2 }

function hazeLayers(blur: number, cut: { left: number; right: number }) {
  const n = Math.max(1, Math.round(HAZE.layers))
  const squares = (n * (n + 1) * (2 * n + 1)) / 6
  const most = Math.max(0, blur * HAZE.peak)
  return Array.from({ length: n }, (_, i) => {
    const at = (length: number, step: number, less = 0) => `${((Math.max(0, length) * step) / n - less).toFixed(1)}px`
    const across = `linear-gradient(to right, transparent ${at(HAZE.rampX, i, cut.left)}, #000 ${at(HAZE.rampX, i + 1, cut.left)}, #000 calc(100% - ${at(HAZE.rampX, i + 1, cut.right)}), transparent calc(100% - ${at(HAZE.rampX, i, cut.right)}))`
    const down = `linear-gradient(to bottom, transparent ${at(HAZE.rampTop, i)}, #000 ${at(HAZE.rampTop, i + 1)}, #000 calc(100% - ${at(HAZE.rampBottom, i + 1)}), transparent calc(100% - ${at(HAZE.rampBottom, i)}))`
    return { blur: `blur(${((most * (i + 1)) / Math.sqrt(squares)).toFixed(2)}px)`, mask: `${across}, ${down}` }
  })
}

export const ARRIVE = { wait: 0.5, from: 0.8, mass: 1, stiffness: 256, damping: 19.2, haze: 40 }
export const LEAVE = { time: 0.15, blur: 10, scale: 1.03 }
const LEAD = 48

function springEasing({ mass, stiffness, damping }: { mass: number; stiffness: number; damping: number }) {
  const omega = Math.sqrt(Math.max(1, stiffness) / Math.max(0.05, mass))
  const zeta = Math.max(0.05, damping / (2 * Math.sqrt(Math.max(1, stiffness) * Math.max(0.05, mass))))
  const time = Math.min(3, Math.max(0.15, Math.log(500) / (Math.min(zeta, 1) * omega)))
  const at = (t: number) => {
    if (zeta < 1) {
      const wd = omega * Math.sqrt(1 - zeta * zeta)
      return 1 - Math.exp(-zeta * omega * t) * (Math.cos(wd * t) + ((zeta * omega) / wd) * Math.sin(wd * t))
    }
    return 1 - Math.exp(-omega * t) * (1 + omega * t)
  }
  const steps = 24
  const points = Array.from({ length: steps + 1 }, (_, i) => (i === steps ? 1 : Number(at((time * i) / steps).toFixed(3))))
  return { time, easing: `linear(${points.join(',')})` }
}

const FALLBACK =
  'border border-black/8 bg-white/(--glass-toast-tint) text-neutral-900 backdrop-blur-(--glass-toast-blur) backdrop-saturate-150 dark:border-white/8 dark:bg-black/(--glass-toast-tint) dark:text-white data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900'
const PLACE =
  'absolute inset-x-0 origin-bottom z-[calc(100-var(--glass-toast-index,var(--toast-index)))] h-[calc(var(--glass-toast-open)*var(--toast-height)+(1-var(--glass-toast-open))*var(--toast-front-height))] data-[front]:h-(--toast-height) [translate:var(--toast-swipe-x,0px)_calc(var(--y)+var(--toast-swipe-y,0px))] [scale:calc(1-(1-var(--glass-toast-open))*var(--glass-toast-index,var(--toast-index))*0.05)]'
const FROM_TOP =
  'top-0 [--y:calc(var(--glass-toast-open)*(var(--glass-toast-offset,var(--toast-offset))+var(--glass-toast-index,var(--toast-index))*var(--glass-toast-gap)+var(--glass-toast-head))+(1-var(--glass-toast-open))*var(--glass-toast-index,var(--toast-index))*10px)]'
const FROM_BOTTOM =
  'bottom-0 [--glass-toast-after:max(0,var(--glass-toast-count,var(--toast-count))-1-var(--glass-toast-index,var(--toast-index)))] [--y:calc(-1*(var(--glass-toast-open)*(var(--glass-toast-stack,var(--toast-stack-height))-var(--glass-toast-offset,var(--toast-offset))-var(--toast-height,0px)+var(--glass-toast-after)*var(--glass-toast-gap))+(1-var(--glass-toast-open))*var(--glass-toast-after)*10px))]'
const MOTION =
  '[transition:translate_.45s_cubic-bezier(.22,1,.36,1),scale_.45s_cubic-bezier(.22,1,.36,1),height_.45s_cubic-bezier(.22,1,.36,1),opacity_.25s_ease-out] data-[arriving]:[transition:opacity_.2s_ease-out_var(--glass-toast-wait),scale_var(--glass-toast-time,.6s)_var(--glass-toast-spring,linear(0,0.094,0.303,0.54,0.752,0.914,1.02,1.076,1.094,1.089,1.07,1.048,1.027,1.011,1,0.993,0.991,0.991,0.993,0.995,1))_var(--glass-toast-wait),translate_.45s_cubic-bezier(.22,1,.36,1),height_.45s_cubic-bezier(.22,1,.36,1)] data-[starting-style]:opacity-0 data-[starting-style]:[transition:none] data-[starting-style]:data-[front]:[scale:var(--glass-toast-from,0.8)] data-[ending-style]:opacity-0 motion-safe:data-[ending-style]:[scale:calc((1-(1-var(--glass-toast-open))*var(--glass-toast-index,var(--toast-index))*0.05)*var(--glass-toast-leave-scale,1.03))] data-[ending-style]:[transition:opacity_var(--glass-toast-leave,.15s)_ease-out,scale_var(--glass-toast-leave,.15s)_ease-out,translate_.3s_cubic-bezier(.32,.72,0,1)] data-[ending-style]:data-[swipe-direction=left]:[translate:-110%_var(--y)] data-[ending-style]:data-[swipe-direction=right]:[translate:110%_var(--y)] data-[ending-style]:data-[swipe-direction=up]:[translate:0_calc(var(--y)-100%)] data-[ending-style]:data-[swipe-direction=down]:[translate:0_calc(var(--y)+100%)] data-[swiping]:[transition:none] motion-reduce:[transition-property:opacity]! motion-reduce:[transition-delay:0s]!'
const BUTTON =
  'inline-flex h-8 shrink-0 cursor-pointer items-center justify-center rounded-full px-3.5 text-[13px] font-semibold whitespace-nowrap outline-none transition-[background-color,scale,opacity] duration-150 select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3291FF] active:scale-[0.97] motion-reduce:active:scale-100 data-[pending]:opacity-60'

type Glass = { tint: number; blur: number; optics: GlassOptics; side: 'top' | 'bottom'; gather: boolean; moved: (host: HTMLElement | null) => void; seen: (region: HTMLElement) => void }
const GlassKey: InjectionKey<() => Glass> = Symbol('GlassToastGlass')
const ReachingKey: InjectionKey<() => boolean> = Symbol('GlassToastReaching')

function useFollow() {
  const hosts = new Set<HTMLElement>()
  const placed = new WeakMap<HTMLElement, string>()
  const state = { running: false, still: 0, release: null as (() => void) | null }
  onBeforeUnmount(() => state.release?.())
  return (host: HTMLElement | null) => {
    if (host) hosts.add(host)
    state.still = 0
    if (state.running) return
    const engine = getGlassEngine()
    if (!engine) return
    state.running = true
    state.release = engine.drive((dt) => {
      let moved = false
      for (const el of hosts) {
        if (!el.isConnected) {
          hosts.delete(el)
          continue
        }
        const box = el.getBoundingClientRect()
        const at = `${box.left.toFixed(2)}|${box.top.toFixed(2)}|${box.width.toFixed(2)}|${box.height.toFixed(2)}`
        if (at === placed.get(el)) continue
        placed.set(el, at)
        el.dispatchEvent(new Event('glass-measure'))
        moved = true
      }
      state.still = moved ? 0 : state.still + dt
      state.running = state.still < 0.25
      return state.running
    })
  }
}

type Stand = { toaster: typeof pageToaster; place: string }
const stands = new Set<Stand>()
function useOneStand(getToaster: () => typeof pageToaster, getPlace: () => string) {
  watch(
    [getToaster, getPlace],
    ([toaster, place], _, onCleanup) => {
      const stand: Stand = { toaster, place }
      stands.add(stand)
      let seen = new Set(toaster.toasts().map((item) => item.id))
      const stop = toaster.subscribe(() => {
        const ids = toaster.toasts().map((item) => item.id)
        const arrived = ids.some((id) => !seen.has(id))
        seen = new Set(ids)
        if (!arrived) return
        for (const other of stands) {
          if (other.place !== place && other.toaster !== toaster && other.toaster.toasts().length) other.toaster.dismiss()
        }
      })
      onCleanup(() => {
        stop()
        stands.delete(stand)
      })
    },
    { immediate: true },
  )
}

const Face = defineComponent({
  name: 'GlassToastHeadFace',
  props: {
    word: { type: String, required: true },
    at: { type: String as PropType<'rest' | 'reach'>, required: true },
  },
  setup(props, { slots }) {
    const isReaching = inject(ReachingKey, () => false)
    return () => h(GlassReveal, { word: props.word, shown: isReaching() === (props.at === 'reach') }, () => slots.default?.())
  },
})

const ToastHead = defineComponent({
  name: 'GlassToastHead',
  props: {
    shown: { type: Boolean, required: true },
    side: { type: String as PropType<'top' | 'bottom'>, required: true },
    lift: { type: String },
    title: { type: [String, Object, Array] as PropType<string | VNode | VNode[]> },
    less: { type: String },
    clear: { type: String, required: true },
    moved: { type: Function as PropType<(host: HTMLElement | null) => void>, required: true },
    onLess: { type: Function as PropType<() => void>, required: true },
    onClear: { type: Function as PropType<() => void>, required: true },
  },
  setup(props) {
    const row = ref<HTMLDivElement | null>(null)
    const getGlass = inject(GlassKey)
    const reach = Math.max(0, HAZE.x)
    const cut = ref({ left: 0, right: 0 })
    const clearing = ref(false)
    provide(ReachingKey, () => clearing.value)

    watch(
      row,
      (el, _, onCleanup) => {
        if (!el) return
        const measure = () => {
          const box = el.getBoundingClientRect()
          const left = Math.max(0, Math.ceil(reach - box.left))
          const right = Math.max(0, Math.ceil(reach - (document.documentElement.clientWidth - box.right)))
          if (cut.value.left !== left || cut.value.right !== right) cut.value = { left, right }
        }
        measure()
        window.addEventListener('resize', measure)
        onCleanup(() => window.removeEventListener('resize', measure))
      },
      { flush: 'post', immediate: true },
    )

    watch(
      [row, () => props.moved],
      ([el, moved], _, onCleanup) => {
        if (!el) return
        const follow = () => el.querySelectorAll<HTMLElement>('[data-glass-host]').forEach(moved)
        follow()
        el.addEventListener('transitionrun', follow)
        onCleanup(() => el.removeEventListener('transitionrun', follow))
      },
      { flush: 'post', immediate: true },
    )

    watch(
      () => props.shown,
      (shown) => {
        if (!shown) clearing.value = false
      },
    )

    const iconProps = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', class: 'pointer-events-none size-3' } as const
    const pill = `gap-0! transition-[padding] ${GLASS_REVEAL}`

    return () => {
      const blur = getGlass?.().blur ?? BLUR
      const haze = hazeLayers(blur, cut.value)
      const fade = `transition-opacity duration-300 ease-out ${props.shown ? 'opacity-100' : 'opacity-0'}`

      return h(
        'div',
        {
          ref: row,
          inert: !props.shown || undefined,
          class: `absolute inset-x-0 h-11 transition-[translate] duration-300 ease-out motion-reduce:transition-none ${props.side === 'top' ? 'top-0' : 'bottom-0'} ${props.shown ? '' : `pointer-events-none ${props.lift ? '' : 'translate-y-2'}`}`,
          style: props.lift ? { translate: `0 calc(${props.lift} + ${props.shown ? 0 : 8}px)` } : undefined,
        },
        [
          h(
            'span',
            {
              'aria-hidden': 'true',
              class: 'pointer-events-none absolute',
              style: { top: `${-HAZE.top}px`, bottom: `${-HAZE.bottom}px`, left: `${cut.value.left - reach}px`, right: `${cut.value.right - reach}px` },
            },
            haze.map((layer, i) =>
              h('span', {
                key: i,
                class: `absolute inset-0 ${fade}`,
                style: {
                  backdropFilter: layer.blur,
                  WebkitBackdropFilter: layer.blur,
                  maskImage: layer.mask,
                  WebkitMaskImage: layer.mask,
                  maskComposite: 'intersect',
                  WebkitMaskComposite: 'source-in',
                },
              }),
            ),
          ),
          h(
            'div',
            {
              class: `relative flex h-full items-center gap-2 pr-1.5 pl-4 group-has-[[data-glass-toast][data-glass-tone=dark]]/toaster:text-white group-has-[[data-glass-toast][data-glass-tone=light]]/toaster:text-neutral-900 ${fade}`,
            },
            [
              h('span', { class: 'min-w-0 flex-1 truncate text-[15px] font-semibold' }, props.title as VNode),
              props.less !== undefined
                ? h(
                    GlassButton,
                    {
                      size: 'sm',
                      tint: 1,
                      pull: false,
                      'aria-label': props.less,
                      onClick: props.onLess,
                      class: `${pill} ${clearing.value ? 'px-2.5!' : 'px-3.5!'}`,
                    },
                    () =>
                      h(Face, { word: props.less!, at: 'rest' }, () =>
                        h('svg', iconProps, [h('path', { d: props.side === 'top' ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6' })]),
                      ),
                  )
                : null,
              h(
                GlassButton,
                {
                  size: 'sm',
                  tint: 1,
                  pull: false,
                  'aria-label': props.clear,
                  onClick: props.onClear,
                  onPointerenter: () => {
                    clearing.value = true
                  },
                  onPointerleave: () => {
                    clearing.value = false
                  },
                  onFocus: (event: FocusEvent) => {
                    if ((event.target as Element).matches(':focus-visible')) clearing.value = true
                  },
                  onBlur: () => {
                    clearing.value = false
                  },
                  class: `${pill} ${clearing.value ? 'px-3.5!' : 'px-2.5!'}`,
                },
                () =>
                  h(Face, { word: props.clear, at: 'reach' }, () =>
                    h('svg', iconProps, [h('path', { d: 'M6 6l12 12M18 6L6 18' })]),
                  ),
              ),
            ],
          ),
        ],
      )
    }
  },
})

export const GlassToaster = defineComponent({
  name: 'GlassToaster',
  inheritAttrs: false,
  props: {
    gather: { type: Boolean, default: true },
    offset: { type: Number, default: 16 },
    title: { type: [String, Object] as PropType<string | VNode>, default: undefined },
    labels: { type: Object as PropType<{ less?: string; clear?: string }>, default: undefined },
    tint: { type: Number, default: TINT },
    blur: { type: Number, default: BLUR },
    optics: { type: Object as PropType<GlassOptics>, default: undefined },
    toaster: { type: Object as PropType<ToastRegionOptions['toaster']>, default: undefined },
    side: { type: String as PropType<'top' | 'bottom'>, default: 'top' },
    align: { type: String as PropType<'start' | 'center' | 'end'>, default: 'end' },
    maxVisible: { type: Number, default: undefined },
    expanded: { type: Boolean, default: false },
    shortcut: { type: String as PropType<string | null>, default: undefined },
    pendingAnnouncement: { type: String, default: undefined },
    container: { type: [Object, String] as PropType<unknown>, default: undefined },
  },
  setup(props, { attrs, slots }) {
    const moved = useFollow()
    useOneStand(() => props.toaster ?? pageToaster, () => `${props.side} ${props.align}`)
    const listed = ref(false)
    const region = ref<HTMLElement | null>(null)
    const count = ref(0)
    const staying = ref(0)
    const open = computed(() => props.expanded || (listed.value && count.value > 1))
    const held = { stack: 0, count: 1 }

    watch(
      region,
      (reg, _, onCleanup) => {
        const list = reg?.querySelector('[data-slot="toast-list"]')
        if (!reg || !list) return
        const read = () => {
          const stay = list.querySelectorAll(':scope > :not([data-ending-style])').length
          count.value = list.children.length
          staying.value = stay
          const stack = parseFloat(reg.style.getPropertyValue('--toast-stack-height'))
          if (stay > 1 && stack > 0 && Number(reg.style.getPropertyValue('--toast-count')) === stay) {
            held.stack = stack
            held.count = stay
          }
        }
        read()
        const observer = new MutationObserver(read)
        observer.observe(list, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-ending-style'] })
        observer.observe(reg, { attributes: true, attributeFilter: ['style'] })
        onCleanup(() => observer.disconnect())
      },
      { flush: 'post', immediate: true },
    )

    watch(count, (n) => {
      if (n < 2) listed.value = false
    })

    const kept = ref(false)
    watch(
      count,
      (n, _, onCleanup) => {
        if (n > 1) {
          kept.value = true
          return
        }
        const timer = window.setTimeout(() => {
          kept.value = false
        }, 320)
        onCleanup(() => window.clearTimeout(timer))
      },
      { immediate: true },
    )

    const glass = computed<Glass>(() => ({
      tint: props.tint,
      blur: props.blur,
      side: props.side,
      gather: props.gather,
      moved,
      seen: (reg) => {
        if (region.value !== reg) region.value = reg
      },
      optics: {
        ...OPTICS,
        ...props.optics,
        dark: {
          ...DARK,
          ...(props.optics?.borderColor ? { borderColor: props.optics.borderColor } : null),
          ...(props.optics?.borderAlpha !== undefined ? { borderAlpha: props.optics.borderAlpha } : null),
          ...props.optics?.dark,
        },
      },
    }))

    provide(GlassKey, () => glass.value)

    let down = { x: 0, y: 0 }
    const press = (event: MouseEvent) => {
      if (open.value || count.value < 2) return
      if ((event.target as Element).closest('button, a, input, textarea, select')) return
      if (Math.hypot(event.clientX - down.x, event.clientY - down.y) > 6) return
      listed.value = true
    }
    const onFocus = (event: FocusEvent) => {
      if (!open.value && count.value > 1 && (event.target as Element).matches(':focus-visible')) listed.value = true
    }

    return () => {
      const { className, style, rest } = splitAttrs(attrs)
      const head = open.value && count.value > 1
      const headed = head && staying.value > 1
      const lift =
        props.side === 'bottom'
          ? headed
            ? `calc(-1 * (var(--toast-stack-height, 0px) + (var(--toast-count, 1) - 1) * ${GAP}px + ${HEAD - ROW}px))`
            : `${-(held.stack + (held.count - 1) * GAP + HEAD - ROW)}px`
          : undefined

      const edge = `${Math.max(0, props.offset)}px`
      const place: Record<string, string | number> = {
        inset: 'auto',
        [props.side]: props.side === 'top' ? `calc(env(safe-area-inset-top, 0px) + ${edge})` : `calc(var(--keyboard-inset, 0px) + env(safe-area-inset-bottom, 0px) + ${edge})`,
        ...(props.align === 'center'
          ? { left: '50%', translate: '-50% 0' }
          : props.align === 'start'
            ? { insetInlineStart: `calc(env(safe-area-inset-left, 0px) + ${edge})` }
            : { insetInlineEnd: `calc(env(safe-area-inset-right, 0px) + ${edge})` }),
        '--glass-toast-gap': `${GAP}px`,
        '--glass-toast-open': open.value ? 1 : 0,
        '--glass-toast-head': head ? `${HEAD}px` : '0px',
        '--glass-toast-behind': open.value ? 'visible' : 'hidden',
        '--glass-toast-tint': `${Math.min(1, Math.max(0, props.tint)) * 100}%`,
        '--glass-toast-blur': `${Math.max(0, props.blur)}px`,
      }

      return [
        h(
          ToastRegion,
          {
            ...rest,
            'data-glass-skip': '',
            'data-listed': open.value ? '' : undefined,
            toaster: props.toaster,
            side: props.side,
            align: props.align,
            ...(props.maxVisible !== undefined ? { maxVisible: props.maxVisible } : {}),
            expanded: open.value,
            ...(props.shortcut !== undefined ? { shortcut: props.shortcut } : {}),
            ...(props.pendingAnnouncement !== undefined ? { pendingAnnouncement: props.pendingAnnouncement } : {}),
            ...(props.container !== undefined ? { container: props.container } : {}),
            style: [place as CSSProperties, style],
            onPointerdown: (event: PointerEvent) => {
              down = { x: event.clientX, y: event.clientY }
            },
            onClick: press,
            onFocus,
            class: `group/toaster m-0 h-(--toast-front-height) [contain:layout] [-webkit-tap-highlight-color:transparent] [interpolate-size:numeric-only] w-[min(22.5rem,calc(100vw-2rem))] overflow-visible border-0 bg-transparent p-0 text-inherit data-[listed]:h-[calc(var(--toast-stack-height)+(var(--toast-count)-1)*var(--glass-toast-gap)+var(--glass-toast-head))] ${className}`.trim(),
          },
          {
            default: ({ toast, item }: { toast: ToastData<unknown>; item: ToastItem<unknown> }) =>
              slots.default
                ? slots.default({ toast, item })
                : h(GlassToast, null, () => [
                    h('div', { class: 'flex min-w-0 flex-1 flex-col gap-0.5 py-0.5' }, [h(GlassToastTitle), h(GlassToastDescription)]),
                    toast.cancel ? h(GlassToastClose, { action: toast.cancel.onCancel }, () => toast.cancel!.label) : null,
                    h(GlassToastAction),
                  ]),
          },
        ),
        region.value && (count.value > 1 || kept.value)
          ? h(Teleport, { to: region.value }, [
              h(ToastHead, {
                shown: headed,
                side: props.side,
                ...(lift !== undefined ? { lift } : {}),
                ...(slots.title ? { title: slots.title() } : props.title !== undefined ? { title: props.title } : {}),
                ...(!props.expanded ? { less: props.labels?.less ?? 'Show less' } : {}),
                clear: props.labels?.clear ?? 'Clear',
                moved,
                onLess: () => {
                  listed.value = false
                },
                onClear: () => (props.toaster ?? pageToaster).dismiss(),
              }),
            ])
          : null,
      ]
    }
  },
})

export const GlassToast = defineComponent({
  name: 'GlassToast',
  inheritAttrs: false,
  props: {
    icon: { type: [Object, null] as PropType<VNode | null>, default: undefined },
  },
  setup(props, { attrs, slots }) {
    const getGlass = inject(GlassKey)
    if (!getGlass) throw new Error('GlassToast must be used inside <GlassToaster>.')
    const inner = ref<HTMLDivElement | null>(null)
    const arriving = ref(true)

    onMounted(() => {
      const glass = getGlass()
      const { side, gather, moved, seen } = glass
      const host = inner.value?.parentElement
      if (!host) return
      moved(host)
      const follow = () => moved(host)
      const drag = (event: PointerEvent) => {
        if (event.buttons) moved(host)
      }
      host.addEventListener('transitionrun', follow)
      host.addEventListener('pointerdown', follow)
      host.addEventListener('pointermove', drag)

      const region = host.closest<HTMLElement>('[data-slot="toast-region"]')
      let stood = { index: '', offset: '', count: '', stack: '' }
      let frame = 0
      const remember = () => {
        frame = 0
        if (host.hasAttribute('data-ending-style')) return
        stood = {
          index: host.style.getPropertyValue('--toast-index'),
          offset: host.style.getPropertyValue('--toast-offset'),
          count: region?.style.getPropertyValue('--toast-count') ?? '',
          stack: region?.style.getPropertyValue('--toast-stack-height') ?? '',
        }
      }
      const watchHost = new MutationObserver(() => {
        if (!host.hasAttribute('data-ending-style')) {
          frame ||= requestAnimationFrame(remember)
          return
        }
        if (!stood.index || host.style.getPropertyValue('--glass-toast-index')) return
        host.style.setProperty('--glass-toast-index', stood.index)
        host.style.setProperty('--glass-toast-offset', stood.offset || '0px')
        if (stood.count) host.style.setProperty('--glass-toast-count', stood.count)
        if (stood.stack) host.style.setProperty('--glass-toast-stack', stood.stack)
      })
      watchHost.observe(host, { attributes: true, attributeFilter: ['style', 'data-ending-style'] })
      if (region) watchHost.observe(region, { attributes: true, attributeFilter: ['style'] })
      remember()

      if (region) seen(region)
      const met = gather && !!region && host.hasAttribute('data-front') && !host.hasAttribute('data-ending-style') && canGather()
      const begin = window.setTimeout(() => {
        if (!met || !region || !host.isConnected || host.hasAttribute('data-ending-style')) return
        const box = region.getBoundingClientRect()
        const height = host.offsetHeight
        const behind = Math.max(0, (Number(region.style.getPropertyValue('--toast-count')) || 1) - 1)
        const y = side === 'top' ? box.top + height / 2 : region.hasAttribute('data-listed') ? box.top + HEAD + height / 2 : box.bottom - behind * 10 - height / 2
        gatherPage({ x: box.left + box.width / 2, y }, { skip: (el) => el === region, haze: ARRIVE.haze })
      }, LEAD)

      const wait = met ? LEAD + Math.round(GATHER.in * ARRIVE.wait) : 0
      const spring = springEasing(ARRIVE)
      host.style.setProperty('--glass-toast-wait', `${wait}ms`)
      host.style.setProperty('--glass-toast-from', String(ARRIVE.from))
      host.style.setProperty('--glass-toast-time', `${spring.time.toFixed(3)}s`)
      host.style.setProperty('--glass-toast-spring', spring.easing)
      host.style.setProperty('--glass-toast-leave', `${LEAVE.time}s`)
      host.style.setProperty('--glass-toast-leave-blur', `${LEAVE.blur}px`)
      host.style.setProperty('--glass-toast-leave-scale', String(LEAVE.scale))
      const timer = window.setTimeout(() => {
        arriving.value = false
      }, wait + spring.time * 1000 + 50)

      onBeforeUnmount(() => {
        window.clearTimeout(timer)
        window.clearTimeout(begin)
        cancelAnimationFrame(frame)
        watchHost.disconnect()
        host.removeEventListener('transitionrun', follow)
        host.removeEventListener('pointerdown', follow)
        host.removeEventListener('pointermove', drag)
      })
    })

    return () => {
      const glass = getGlass()
      const { className, style, rest } = splitAttrs(attrs)
      const corners = /(^|\s)!?rounded-/.test(className) ? '' : 'rounded-[22px]'
      const iconNode = slots.icon ? slots.icon() : props.icon

      return h(
        Toast,
        {
          ...rest,
          'data-glass-host': '',
          'data-glass-toast': '',
          'data-arriving': arriving.value ? '' : undefined,
          class: `group/toast ${glass.side === 'top' ? FROM_TOP : FROM_BOTTOM} ${PLACE} ${MOTION} ${corners} ${FALLBACK} text-sm outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3291FF] ${className}`.trim(),
          style,
        },
        () => [
          h(GlassLayer, { material: 'clear', tint: glass.tint, blur: glass.blur, swell: false, slack: SLACK, optics: glass.optics }),
          h('span', { 'aria-hidden': 'true', class: 'pointer-events-none absolute inset-0 rounded-[inherit] shadow-[0_10px_30px_rgb(0_0_0/0.1)]', style: { zIndex: -2 } }),
          h(
            'div',
            {
              ref: inner,
              class:
                'flex h-full items-center gap-3 overflow-hidden rounded-[inherit] py-3 pr-3 pl-4 transition-opacity duration-200 group-[:not([data-front])]/toast:opacity-(--glass-toast-open) group-[:not([data-front])]/toast:[transition-delay:calc((1-var(--glass-toast-open))*300ms)] motion-safe:group-data-[ending-style]/toast:[filter:blur(var(--glass-toast-leave-blur,10px))] motion-safe:group-data-[ending-style]/toast:[transition:filter_var(--glass-toast-leave,.15s)_linear(0.2,0.55,0.8,0.93,1)]',
            },
            [
              iconNode === undefined ? TypeIcon() : iconNode,
              slots.default
                ? slots.default()
                : [
                    h('div', { class: 'flex min-w-0 flex-1 flex-col gap-0.5 py-0.5' }, [h(GlassToastTitle), h(GlassToastDescription)]),
                    h(GlassToastAction),
                  ],
            ],
          ),
          ToastCorner(),
        ],
      )
    }
  },
})

export const GlassToastTitle = defineComponent({
  name: 'GlassToastTitle',
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () => {
      const { className, style, rest } = splitAttrs(attrs)
      return h(ToastTitle, { ...rest, class: `leading-snug font-semibold ${className}`.trim(), style }, slots.default ? () => slots.default?.() : undefined)
    }
  },
})

export const GlassToastDescription = defineComponent({
  name: 'GlassToastDescription',
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () => {
      const { className, style, rest } = splitAttrs(attrs)
      return h(ToastDescription, { ...rest, class: `leading-snug opacity-70 ${className}`.trim(), style }, slots.default ? () => slots.default?.() : undefined)
    }
  },
})

export const GlassToastAction = defineComponent({
  name: 'GlassToastAction',
  inheritAttrs: false,
  props: {
    dismiss: { type: Boolean, default: undefined },
    onAction: { type: [Function, Array] as PropType<ToastCloseProps['action'] | ToastCloseProps['action'][]> },
  },
  setup(props, { attrs, slots }) {
    return () => {
      const { className, style, rest } = splitAttrs(attrs)
      const { onAction: attrAction, ...restClean } = rest
      const onAction = composeHandlers<NonNullable<ToastCloseProps['action']>>(props.onAction, attrAction)
      return h(
        ToastAction,
        {
          ...restClean,
          ...(props.dismiss !== undefined ? { dismiss: props.dismiss } : {}),
          ...(onAction ? { onAction } : {}),
          'data-glass-pick': '',
          class: `${BUTTON} bg-current/10 hover:bg-current/15 ${className}`.trim(),
          style,
        },
        slots.default ? () => slots.default?.() : undefined,
      )
    }
  },
})

export const GlassToastClose = defineComponent({
  name: 'GlassToastClose',
  inheritAttrs: false,
  props: {
    action: { type: [Function, Array] as PropType<ToastCloseProps['action'] | ToastCloseProps['action'][]> },
    onAction: { type: [Function, Array] as PropType<ToastCloseProps['action'] | ToastCloseProps['action'][]> },
  },
  setup(props, { attrs, slots }) {
    return () => {
      const { className, style, rest } = splitAttrs(attrs)
      const { onAction: attrAction, ...restClean } = rest
      const composedAction = composeHandlers<NonNullable<ToastCloseProps['action']>>(props.action, props.onAction, attrAction)
      return h(
        ToastClose,
        {
          ...restClean,
          ...(composedAction ? { action: composedAction } : {}),
          'data-glass-pick': '',
          class: `${BUTTON} -mx-1.5 px-2.5 opacity-70 hover:opacity-100 ${className}`.trim(),
          style,
        },
        slots.default ? () => slots.default?.() : undefined,
      )
    }
  },
})

function ToastCorner() {
  return h(
    ToastClose,
    {
      'aria-label': 'Close',
      class:
        'absolute -top-1.5 -left-1.5 z-[1] grid size-5.5 cursor-pointer place-items-center rounded-full bg-white text-neutral-600 opacity-0 shadow-[0_0_0_0.5px_rgb(0_0_0/0.12),0_2px_6px_rgb(0_0_0/0.12)] outline-none transition-[opacity,scale] duration-150 group-hover/toast:opacity-100 group-focus-visible/toast:opacity-100 group-has-[:focus-visible]/toast:opacity-100 hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3291FF] active:scale-[0.92] motion-reduce:active:scale-100 group-[:not([data-front])]/toast:[visibility:var(--glass-toast-behind)] group-data-[ending-style]/toast:invisible! group-data-[glass-tone=dark]/toast:bg-neutral-800 group-data-[glass-tone=dark]/toast:text-neutral-300 group-data-[glass-tone=dark]/toast:shadow-[0_0_0_0.5px_rgb(255_255_255/0.2),0_2px_6px_rgb(0_0_0/0.3)] group-data-[glass-tone=dark]/toast:hover:text-white [@media(hover:none)]:opacity-100',
    },
    () => [
      h(
        'svg',
        { 'aria-hidden': 'true', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.75, 'stroke-linecap': 'round', class: 'pointer-events-none size-2.5' },
        [h('path', { d: 'M6 6l12 12M18 6L6 18' })],
      ),
    ],
  )
}

function TypeIcon() {
  const show = 'hidden size-5 shrink-0'
  const stroke = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' } as const
  return [
    h('svg', { ...stroke, class: `${show} group-data-[type=success]/toast:block` }, [
      h('circle', { cx: '12', cy: '12', r: '9', opacity: '0.35' }),
      h('path', { 'data-glass-draw': '', d: 'M8 12.5l2.75 2.75L16 9.5' }),
    ]),
    h('svg', { ...stroke, class: `${show} group-data-[type=info]/toast:block` }, [
      h('circle', { cx: '12', cy: '12', r: '9', opacity: '0.35' }),
      h('path', { d: 'M12 11v5.5M12 7.75v.01' }),
    ]),
    h('svg', { ...stroke, class: `${show} group-data-[type=warning]/toast:block` }, [
      h('path', { d: 'M12 4.5l8.5 14.5h-17z', opacity: '0.35' }),
      h('path', { d: 'M12 10.5v3.75M12 16.9v.01' }),
    ]),
    h('svg', { ...stroke, class: `${show} group-data-[type=error]/toast:block` }, [
      h('circle', { cx: '12', cy: '12', r: '9', opacity: '0.35' }),
      h('path', { d: 'M9 9l6 6M15 9l-6 6' }),
    ]),
    h('svg', { ...stroke, 'data-glass-spin': '', class: `${show} group-data-[type=loading]/toast:block` }, [
      h('circle', { cx: '12', cy: '12', r: '9', opacity: '0.2' }),
      h('path', { d: 'M21 12a9 9 0 0 0-9-9' }),
    ]),
  ]
}

export default GlassToaster
