// GlassSearch — a search field that looks in several layers at once (apps, files, people: whatever
// you name) and opens into its results, one body of liquid glass throughout.
//
// UI SDK's Command owns the behaviour (the listbox, the highlight and arrow keys, Enter, the
// announcements, ARIA); the kit's engine owns the material. Needs @ui-sdk/core and @ui-sdk/vue.
// Without WebGL2 it is a plain frosted field with round buttons at its end. COPY VERBATIM. MIT.

import { Command, CommandEmpty, CommandInput, CommandItem, CommandList, createCommandController } from '@ui-sdk/vue/command'
import { computed, defineComponent, h, onMounted, ref, watch, type CSSProperties, type PropType, type VNode } from 'vue'

import { getGlassEngine, stepSpring, type GlassTempo, type Spring } from './engine'
import { GlassLayer, useGlassTempo, type GlassMaterial, type GlassOptics } from './glass-layer'
import { ensureStyle, splitAttrs } from './vue-utils'

export type GlassSearchItem = {
  value: string
  label: string
  description?: string
  icon?: VNode
  keywords?: string[]
  disabled?: boolean
}

export type GlassSearchLayer = {
  value: string
  label: string
  icon: VNode
  items?: GlassSearchItem[]
  search?: (query: string, signal: AbortSignal) => Promise<GlassSearchItem[]>
}

export type GlassSearchProps = {
  layers: GlassSearchLayer[]
  label: string
  placeholder?: string
  onAction?: (item: GlassSearchItem, layer: GlassSearchLayer) => unknown
  onQueryChange?: (query: string) => void
  defaultLayer?: string | null
  onLayerChange?: (layer: string | null) => void
  layersAfter?: number
  arrive?: boolean
  empty?: string | VNode
  limit?: number
  material?: GlassMaterial
  tint?: number
  blur?: number
  optics?: GlassOptics
  tempo?: GlassTempo
  class?: string
}

const HEIGHT = 48
const DROPLETS = 4

export const SEARCH_QUICK = {
  opening: { mass: 1, stiffness: 545, damping: 47 },
  closing: { mass: 1, stiffness: 841, damping: 58 },
  rowMs: 250,
  rowBackMs: 200,
}

export const SEARCH = {
  gap: 8,
  bodyMin: 120,
  opening: { mass: 7, stiffness: 586, damping: 132 },
  closing: { mass: 4, stiffness: 307, damping: 132 },
  meltMs: 91,
  rowMs: 500,
  rowBackMs: 248,
  iconFrom: 0.7,
  iconTo: 0.99,
  iconScale: 0.4,
  iconBlur: 7,
  flowSpeed: 44,
  flowGap: 40,
  arriveMs: 149,
  arriveScale: 1.1,
}

const FLOW_FADE = 'linear-gradient(to right,transparent,#000 14px,#000 calc(100% - 14px),transparent)'
const FLOW_MASK: CSSProperties = { maskImage: FLOW_FADE, WebkitMaskImage: FLOW_FADE }

const ARRIVE_CSS = `
@keyframes glass-search-in{from{opacity:0;scale:var(--glass-search-from,1.1);filter:blur(4px)}}
[data-glass-arrive]{animation:glass-search-in var(--glass-search-ms,149ms) cubic-bezier(.2,.9,.3,1.12)}
@keyframes glass-search-fade{from{opacity:0}}
@media (prefers-reduced-motion:reduce){[data-glass-arrive]{animation:glass-search-fade .15s ease-out}}
`

const OPTICS: GlassOptics = {
  outlineColor: '#000000',
  outlineAlpha: 0.13,
  outlineWidth: 0.85,
  inner: 0.25,
  reflection: 0.25,
  caustic: 0.25,
  rim: 0.75,
  mirror: 0.25,
  saturation: 2,
  shadow: 1.74,
  shadowSoftness: 4.17,
  shadowOffset: 1.82,
  shadowFlush: true,
}

const fallback: Record<GlassMaterial, string> = {
  clear:
    'border border-black/10 bg-white/70 text-neutral-900 shadow-sm backdrop-blur-md dark:border-white/15 dark:bg-neutral-900/70 dark:text-white data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900',
  tinted: '',
}

const svgProps = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' } as const
const Lens = () =>
  h('svg', { ...svgProps, class: 'size-[18px] shrink-0 opacity-60' }, [
    h('circle', { cx: '11', cy: '11', r: '7' }),
    h('path', { d: 'm20 20-3.5-3.5' }),
  ])

const fold = (text: string) =>
  text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i')
    .toLowerCase()

function rank(item: GlassSearchItem, typed: string) {
  if (!typed) return 1
  const text = fold(item.label)
  if (text.startsWith(typed)) return 5
  if (text.split(/[\s\-_./]+/).some((word) => word.startsWith(typed))) return 4
  if (text.includes(typed)) return 3
  if (item.keywords?.some((word) => fold(word).includes(typed))) return 2
  return 0
}

type Row = { key: string; item: GlassSearchItem; layer: GlassSearchLayer; score: number }

export const GlassSearch = defineComponent({
  name: 'GlassSearch',
  inheritAttrs: false,
  props: {
    layers: { type: Array as PropType<GlassSearchLayer[]>, required: true },
    label: { type: String, required: true },
    placeholder: { type: String, default: undefined },
    onAction: { type: Function as PropType<GlassSearchProps['onAction']>, default: undefined },
    onQueryChange: { type: Function as PropType<GlassSearchProps['onQueryChange']>, default: undefined },
    defaultLayer: { type: String as PropType<string | null>, default: null },
    onLayerChange: { type: Function as PropType<GlassSearchProps['onLayerChange']>, default: undefined },
    layersAfter: { type: Number, default: 2000 },
    arrive: { type: Boolean, default: false },
    empty: { type: [String, Object] as PropType<string | VNode>, default: 'No results' },
    limit: { type: Number, default: 50 },
    material: { type: String as PropType<GlassMaterial>, default: 'clear' },
    tint: { type: Number, default: 0.74 },
    blur: { type: Number, default: 3.5 },
    optics: { type: Object as PropType<GlassOptics>, default: undefined },
    tempo: { type: String as PropType<GlassTempo>, default: undefined },
  },
  emits: ['queryChange', 'layerChange', 'action'],
  setup(props, { attrs, emit }) {
    if (props.arrive) ensureStyle('liquid-glass-search', ARRIVE_CSS)
    onMounted(() => {
      if (props.arrive) ensureStyle('liquid-glass-search', ARRIVE_CSS)
    })

    const { gap: GAP, bodyMin: BODY_MIN, meltMs: MELT_MS } = SEARCH
    const tempoRef = useGlassTempo(() => props.tempo)
    const quick = computed(() => tempoRef.value === 'quick')
    const time = computed(() => (quick.value ? SEARCH_QUICK : SEARCH))
    const glass = computed<GlassOptics>(() => ({ ...OPTICS, ...props.optics, dark: { ...OPTICS.dark, ...props.optics?.dark } }))

    const controller = createCommandController()
    const query = ref('')
    const layer = ref<string | null>(props.defaultLayer)
    const chosen = computed(() => props.layers.find((l) => l.value === layer.value) ?? null)
    const active = computed(() => query.value !== '' || chosen.value !== null)

    const pick = (next: string | null) => {
      layer.value = next
      props.onLayerChange?.(next)
      emit('layerChange', next)
      controller.focus()
    }
    const type = (next: string) => {
      query.value = next
      props.onQueryChange?.(next)
      emit('queryChange', next)
    }

    const remote = ref<Record<string, GlassSearchItem[]>>({})
    const waiting = ref(0)

    watch(
      [query, layer, active],
      ([q, lVal, isActive], _, onCleanup) => {
        if (!isActive) {
          remote.value = {}
          return
        }
        const asked = props.layers.filter((l) => l.search && (!lVal || l.value === lVal))
        if (!asked.length) return
        const abort = new AbortController()
        let live = true
        waiting.value = asked.length
        for (const l of asked) {
          Promise.resolve()
            .then(() => l.search!(q, abort.signal))
            .then(
              (items) => {
                if (live) remote.value = { ...remote.value, [l.value]: items }
              },
              () => {},
            )
            .finally(() => {
              if (live) waiting.value -= 1
            })
        }
        onCleanup(() => {
          live = false
          abort.abort()
          waiting.value = 0
        })
      },
      { immediate: true },
    )

    const searchResult = computed<{ rows: Row[]; answered: Set<GlassSearchLayer> }>(() => {
      if (!active.value) return { rows: [], answered: new Set() }
      const typed = fold(query.value.trim())
      const seen = new Set<string>()
      const found: Row[] = []
      for (const l of props.layers) {
        if (chosen.value && l !== chosen.value) continue
        const own = (l.items ?? []).map((item) => ({ item, score: rank(item, typed) }))
        const sent = (remote.value[l.value] ?? []).map((item) => ({ item, score: Math.max(1, rank(item, typed)) }))
        for (const { item, score } of [...own, ...sent]) {
          const key = `${l.value}:${item.value}`
          if (score <= 0 || seen.has(key)) continue
          seen.add(key)
          found.push({ key, item, layer: l, score })
        }
      }
      return {
        rows: found.sort((a, b) => b.score - a.score).slice(0, Math.max(1, props.limit)),
        answered: new Set(found.map((row) => row.layer)),
      }
    })

    const rows = computed(() => searchResult.value.rows)
    const answered = computed(() => searchResult.value.answered)
    const chips = computed(() => (chosen.value ? [] : props.layers.filter((l) => answered.value.has(l))))
    const top = computed(() => rows.value[0])
    const completion = computed(() => {
      const t = top.value
      const q = query.value
      return t && q && q.length < 32 && t.item.label.length > q.length && fold(t.item.label.slice(0, q.length)) === fold(q) ? t.item.label.slice(q.length) : ''
    })

    const loading = computed(() => waiting.value > 0)
    const open = computed(() => active.value && (rows.value.length > 0 || !loading.value))
    const leaving = ref(false)
    let lastShown: { rows: Row[]; chips: GlassSearchLayer[]; root: boolean } = { rows: [], chips: [], root: true }

    watch(
      open,
      (isOpen) => {
        leaving.value = !isOpen
      },
      { flush: 'sync' },
    )

    const body = ref<HTMLDivElement | null>(null)
    const bodyHeight = ref(0)
    const width = ref(0)
    watch(
      body,
      (el, _, onCleanup) => {
        const hostEl = el?.closest<HTMLElement>('[data-glass-host]')
        if (!el || !hostEl) return
        const ro = new ResizeObserver(() => {
          bodyHeight.value = el.offsetHeight
          width.value = hostEl.offsetWidth
        })
        ro.observe(el)
        ro.observe(hostEl)
        onCleanup(() => ro.disconnect())
      },
      { flush: 'post', immediate: true },
    )

    const focused = ref(false)
    const hovered = ref(false)
    const rested = ref(false)
    const fit = computed(() => Math.min(DROPLETS, Math.floor((width.value - BODY_MIN) / (HEIGHT + GAP))))
    const droplets = computed(() => (props.layers.length > 1 && fit.value > 1 ? props.layers.slice(0, fit.value) : []))
    const waitable = computed(() => (focused.value || hovered.value) && !active.value && droplets.value.length > 0)

    watch(
      [waitable, () => props.layersAfter],
      ([canWait, after], _, onCleanup) => {
        if (!canWait) {
          rested.value = false
          return
        }
        const id = window.setTimeout(() => {
          rested.value = true
        }, Math.max(0, after))
        onCleanup(() => window.clearTimeout(id))
      },
      { immediate: true },
    )

    const apart = computed(() => waitable.value && rested.value)
    const room = computed(() => droplets.value.length * (HEIGHT + GAP))
    const focusExpr = `(var(--glass-drop-out, 1) - ${SEARCH.iconFrom}) / ${Math.max(0.01, SEARCH.iconTo - SEARCH.iconFrom)}`

    const melting = ref(false)
    watch(
      apart,
      (isApart) => {
        melting.value = !isApart
      },
      { flush: 'sync' },
    )
    watch(
      melting,
      (isMelting, _, onCleanup) => {
        if (!isMelting) return
        const id = window.setTimeout(() => {
          melting.value = false
        }, MELT_MS)
        onCleanup(() => window.clearTimeout(id))
      },
      { immediate: true },
    )

    const host = ref<HTMLDivElement | null>(null)
    const clip = ref<HTMLDivElement | null>(null)
    const tall: Spring = { x: HEIGHT, v: 0 }
    const goal = computed(() => HEIGHT + (open.value && !melting.value ? bodyHeight.value : 0))

    watch(
      [host, clip, goal, open, time],
      ([el, inside, targetH, isOpen, timing], _, onCleanup) => {
        if (!el || !inside) return
        const land = () => {
          tall.x = targetH
          tall.v = 0
          el.style.height = inside.style.height = `${targetH}px`
          el.dispatchEvent(new Event('glass-measure'))
          if (!isOpen) leaving.value = false
        }
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
          land()
          return
        }
        const growing = Math.abs(tall.v) > 0.5
        if (isOpen && !growing && tall.x > HEIGHT + 0.5) {
          land()
          return
        }
        const advance = (dt: number) => {
          const { mass, stiffness, damping } = isOpen ? timing.opening : timing.closing
          const m = Math.max(0.05, mass)
          const k = Math.max(1, stiffness)
          const moving = stepSpring(tall, targetH, { omega: Math.sqrt(k / m), zeta: Math.max(0.05, damping) / (2 * Math.sqrt(k * m)) }, Math.min(dt, 1 / 30))
          inside.style.height = el.style.height
          el.style.height = `${Math.max(HEIGHT * 0.85, tall.x).toFixed(2)}px`
          el.dispatchEvent(new Event('glass-measure'))
          if (!moving) land()
          return moving
        }
        let done = false
        const engine = getGlassEngine()
        if (engine) {
          const release = engine.drive((dt) => !done && advance(dt))
          onCleanup(() => {
            done = true
            release()
          })
          return
        }
        let raf = 0
        let last = 0
        const tick = (nowTime: number) => {
          const dt = last ? (nowTime - last) / 1000 : 1 / 60
          last = nowTime
          if (advance(dt)) raf = requestAnimationFrame(tick)
        }
        raf = requestAnimationFrame(tick)
        onCleanup(() => cancelAnimationFrame(raf))
      },
      { flush: 'post', immediate: true },
    )

    const room2 = ref<HTMLDivElement | null>(null)
    const sizer = ref<HTMLSpanElement | null>(null)
    const flow = ref(0)
    watch(
      [room2, sizer],
      ([box, text], _, onCleanup) => {
        if (!box || !text) return
        const measure = () => {
          flow.value = text.offsetWidth > box.clientWidth + 0.5 ? text.offsetWidth : 0
        }
        const ro = new ResizeObserver(measure)
        ro.observe(box)
        ro.observe(text)
        onCleanup(() => ro.disconnect())
      },
      { flush: 'post', immediate: true },
    )

    const onKeyDown = (e: KeyboardEvent) => {
      const input = e.currentTarget as HTMLInputElement
      const q = query.value
      const atEnd = input.selectionStart === q.length && input.selectionEnd === q.length
      if (completion.value && top.value && ((e.key === 'Tab' && !e.shiftKey) || (e.key === 'ArrowRight' && atEnd))) {
        e.preventDefault()
        type(top.value.item.label)
      } else if (e.key === 'Backspace' && !q && chosen.value) {
        e.preventDefault()
        pick(null)
      } else if (e.key === 'Escape' && (q || chosen.value)) {
        e.preventDefault()
        if (q) type('')
        else pick(null)
      }
    }

    const onPointerDown = (e: PointerEvent) => {
      if (e.target instanceof Element && e.target.closest('button, input, [role="option"]')) return
      e.preventDefault()
      controller.focus()
    }

    const line = (row: Row, rootList: boolean) => [
      h('span', { 'aria-hidden': 'true', class: 'grid size-7 shrink-0 place-items-center [&_svg]:size-5' }, [row.item.icon ?? row.layer.icon]),
      h('span', { class: 'min-w-0 flex-1' }, [
        h('span', { class: 'block truncate text-[15px] leading-5 font-medium' }, row.item.label),
        row.item.description ? h('span', { class: 'block truncate text-xs leading-4 opacity-60' }, row.item.description) : null,
      ]),
      rootList ? h('span', { class: 'shrink-0 pr-1 text-xs opacity-50' }, row.layer.label) : null,
    ]
    const rowClass =
      'flex min-h-11 cursor-pointer items-center gap-3 rounded-2xl px-2.5 py-1.5 outline-none select-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40 data-[highlighted]:bg-current/10 data-[pending]:opacity-60'

    return () => {
      const { className, style } = splitAttrs(attrs)
      const isOpen = open.value
      if (isOpen) lastShown = { rows: rows.value, chips: chips.value, root: !chosen.value }
      const shown = isOpen ? { rows: rows.value, chips: chips.value, root: !chosen.value } : lastShown

      return h(
        Command,
        {
          controller,
          query: query.value,
          onQueryChange: type,
          filter: false,
          status: loading.value ? 'loading' : 'idle',
          onAction: (value: string) => {
            const row = rows.value.find((r) => r.key === value)
            if (!row) return
            emit('action', row.item, row.layer)
            const result = props.onAction?.(row.item, row.layer)
            Promise.resolve(result).then(
              () => type(''),
              () => {},
            )
            return result
          },
          onFocus: () => {
            focused.value = true
          },
          onBlur: (e: FocusEvent) => {
            if (!(e.currentTarget as Element).contains(e.relatedTarget as Node | null)) focused.value = false
          },
          onPointerenter: (e: PointerEvent) => {
            if (e.pointerType === 'mouse') hovered.value = true
          },
          onPointerleave: () => {
            hovered.value = false
          },
          'data-glass-arrive': props.arrive ? '' : undefined,
          style: [props.arrive ? ({ '--glass-search-from': SEARCH.arriveScale, '--glass-search-ms': `${SEARCH.arriveMs}ms` } as CSSProperties) : undefined, style],
          class: `relative h-12 w-80 max-w-full ${isOpen || leaving.value ? 'z-20' : ''} ${className}`.trim(),
        },
        () => [
          h(
            'div',
            {
              ref: host,
              'data-glass-host': '',
              'data-state': isOpen ? 'open' : 'closed',
              onPointerdown: onPointerDown,
              class: `group/glass absolute inset-x-0 top-0 h-12 cursor-text rounded-[24px] text-[16px] ${fallback[props.material]}`,
            },
            [
              h(GlassLayer, {
                material: props.material,
                tint: props.tint,
                blur: props.blur,
                swell: false,
                droplet: apart.value ? 'apart' : 'merged',
                restHeight: HEIGHT,
                optics: glass.value,
              }),
              h('div', { ref: clip, class: 'absolute inset-x-0 top-0 h-12 overflow-hidden rounded-[inherit]' }, [
                h(
                  'div',
                  {
                    class: 'flex h-12 items-center gap-2.5 pl-4 transition-[padding] ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none',
                    style: {
                      paddingRight: `${apart.value ? room.value + 8 : 14}px`,
                      transitionDuration: `${apart.value ? time.value.rowMs : time.value.rowBackMs}ms`,
                    },
                  },
                  [
                    Lens(),
                    chosen.value
                      ? h(
                          'button',
                          {
                            type: 'button',
                            'aria-label': chosen.value.label,
                            'aria-pressed': 'true',
                            onClick: () => pick(null),
                            class:
                              'inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-current/10 pr-2.5 pl-2 text-[13px] font-medium outline-none select-none hover:bg-current/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3291FF] [&_svg]:size-3.5 [&_svg]:shrink-0',
                          },
                          [chosen.value.icon, chosen.value.label],
                        )
                      : null,
                    h('div', { ref: room2, class: 'relative h-full min-w-0 flex-1' }, [
                      h(
                        CommandInput,
                        {
                          'aria-label': props.label,
                          placeholder: props.placeholder,
                          onKeydown: onKeyDown,
                          autocomplete: 'off',
                          autocorrect: 'off',
                          spellcheck: false,
                          enterkeyhint: 'search',
                          class: 'relative h-full w-full bg-transparent font-medium outline-none placeholder:text-transparent',
                        },
                        {
                          render: ({ props: p }: { props: Record<string, unknown> }) =>
                            h('input', {
                              ...p,
                              'aria-expanded': isOpen ? 'true' : 'false',
                            }),
                        },
                      ),
                      props.placeholder
                        ? h(
                            'span',
                            {
                              'aria-hidden': 'true',
                              class: 'pointer-events-none absolute inset-0 flex items-center overflow-hidden whitespace-pre text-current/50',
                              style: flow.value && !query.value ? FLOW_MASK : undefined,
                            },
                            [
                              h('span', { ref: sizer, class: 'invisible absolute' }, props.placeholder),
                              query.value
                                ? null
                                : flow.value
                                  ? h(
                                      'span',
                                      {
                                        'data-glass-marquee': '',
                                        class: 'flex w-max',
                                        style: { '--glass-marquee-duration': `${((flow.value + SEARCH.flowGap) / Math.max(1, SEARCH.flowSpeed)).toFixed(2)}s` } as CSSProperties,
                                      },
                                      [0, 1].map((half) => h('span', { key: half, style: { paddingRight: `${SEARCH.flowGap}px` } }, props.placeholder)),
                                    )
                                  : props.placeholder,
                            ],
                          )
                        : null,
                      completion.value
                        ? h('span', { 'aria-hidden': 'true', class: 'pointer-events-none absolute inset-0 flex items-center overflow-hidden font-medium whitespace-pre' }, [
                            h('span', { class: 'invisible' }, query.value),
                            h('span', { class: 'rounded-[5px] bg-current/15' }, completion.value),
                            h('span', { class: 'truncate font-normal opacity-50' }, ` — ${top.value?.layer.label ?? ''}`),
                          ])
                        : null,
                    ]),
                    isOpen && top.value && !melting.value
                      ? h('span', { key: top.value.key, 'aria-hidden': 'true', class: 'grid size-6 shrink-0 place-items-center [&_svg]:size-5' }, [
                          top.value.item.icon ?? top.value.layer.icon,
                        ])
                      : null,
                  ],
                ),
                h('div', { ref: body }, [
                  isOpen || leaving.value ? h('div', { 'aria-hidden': 'true', class: 'mx-4 h-px bg-current/10' }) : null,
                  (isOpen || leaving.value) && shown.chips.length > 1
                    ? h(
                        'div',
                        { class: 'flex gap-1.5 overflow-x-auto px-3 pt-2.5 [scrollbar-width:none]' },
                        shown.chips.map((l) =>
                          h(
                            'button',
                            {
                              key: l.value,
                              type: 'button',
                              'data-glass-pick': '',
                              'aria-pressed': 'false',
                              tabindex: isOpen ? 0 : -1,
                              onClick: () => pick(l.value),
                              class:
                                'inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-current/10 pr-2.5 pl-2 text-[13px] font-medium whitespace-nowrap outline-none select-none hover:bg-current/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3291FF] [&_svg]:size-3.5 [&_svg]:shrink-0',
                            },
                            [l.icon, l.label],
                          ),
                        ),
                      )
                    : null,
                  h(
                    CommandList,
                    { class: `max-h-[min(20rem,60vh)] overflow-y-auto overscroll-contain outline-none ${isOpen && rows.value.length ? 'p-1.5' : ''}` },
                    () =>
                      isOpen
                        ? rows.value.map((row) =>
                            h(
                              CommandItem,
                              {
                                key: row.key,
                                value: row.key,
                                label: row.item.label,
                                disabled: row.item.disabled,
                                'data-glass-item': '',
                                class: rowClass,
                              },
                              () => line(row, shown.root),
                            ),
                          )
                        : [],
                  ),
                  leaving.value && shown.rows.length > 0
                    ? h(
                        'div',
                        { 'aria-hidden': 'true', class: 'max-h-[min(20rem,60vh)] overflow-hidden p-1.5' },
                        shown.rows.map((row, i) =>
                          h('div', { key: row.key, 'data-highlighted': i === 0 ? '' : undefined, class: rowClass }, line(row, shown.root)),
                        ),
                      )
                    : null,
                  isOpen && !loading.value && rows.value.length === 0
                    ? h(CommandEmpty, { class: 'px-4 py-6 text-center text-sm opacity-60' }, () => props.empty)
                    : null,
                ]),
              ]),
              ...droplets.value.map((l, i) =>
                h(
                  'button',
                  {
                    key: l.value,
                    type: 'button',
                    'data-glass-drop': '',
                    'aria-label': l.label,
                    title: l.label,
                    'aria-pressed': 'false',
                    'aria-hidden': !apart.value ? 'true' : undefined,
                    tabindex: apart.value ? 0 : -1,
                    onClick: () => pick(l.value),
                    style: {
                      right: `${(droplets.value.length - 1 - i) * (HEIGHT + GAP)}px`,
                      translate: 'var(--glass-drop-x, 0px) 0',
                      scale: 'var(--glass-drop-size, 1)',
                    },
                    class: `absolute top-0 grid size-12 cursor-pointer place-items-center rounded-full outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3291FF] [&_svg]:size-5 ${apart.value ? '' : 'pointer-events-none [[data-glass-host]:not([data-glass-ready])_&]:opacity-0'}`,
                  },
                  [
                    h('span', {
                      'aria-hidden': 'true',
                      'data-glass-fallback': '',
                      class: 'absolute inset-0 -z-10 rounded-full border border-black/10 bg-white/70 backdrop-blur-md dark:border-white/15 dark:bg-neutral-900/70',
                    }),
                    h(
                      'span',
                      {
                        'aria-hidden': 'true',
                        class: 'grid place-items-center',
                        style: {
                          opacity: `clamp(0, ${focusExpr}, 1)`,
                          scale: `calc(${SEARCH.iconScale} + ${1 - SEARCH.iconScale} * clamp(0, ${focusExpr}, 1))`,
                          filter: `blur(calc((1 - clamp(0, ${focusExpr}, 1)) * ${SEARCH.iconBlur}px))`,
                        },
                      },
                      [l.icon],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ],
      )
    }
  },
})

export default GlassSearch
