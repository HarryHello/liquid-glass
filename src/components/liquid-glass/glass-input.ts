// GlassInput — a text field of liquid glass whose clear button is a droplet of it.
//
// UI SDK's Input owns the behaviour (the native field, the form, the Field it is in, the reasons
// a value changes); the kit's engine draws the glass, Search's field glass, frosted, so a field
// and a search field side by side are one material. Needs @ui-sdk/core and @ui-sdk/vue.
// Without WebGL2 it is a plain frosted field with a clear button at its end. COPY VERBATIM. MIT.

import { FieldError, type FieldErrorProps } from '@ui-sdk/vue/field'
import { Input, InputGroup, createInputController, type InputController, type InputValueChangeReason } from '@ui-sdk/vue/input'
import { computed, defineComponent, h, markRaw, onBeforeUnmount, onMounted, ref, shallowRef, watch, type PropType, type VNode } from 'vue'

import { GlassLayer, type GlassMaterial, type GlassOptics } from './glass-layer'
import { mergeRefs, splitAttrs } from './vue-utils'

export type GlassInputSize = 'sm' | 'md' | 'lg'

export type GlassInputProps = {
  size?: GlassInputSize
  start?: string | VNode
  end?: string | VNode
  clearable?: boolean
  clearLabel?: string
  shake?: boolean
  material?: GlassMaterial
  tint?: number
  blur?: number
  optics?: GlassOptics
  class?: string
  inputClassName?: string
  controller?: InputController
  modelValue?: string
  value?: string
  defaultValue?: string
  onValueChange?: (value: string, details: { reason: InputValueChangeReason; event?: Event; cancel: () => void }) => void
  disabled?: boolean
  readOnly?: boolean
}

const sizes: Record<GlassInputSize, { h: number; pad: number; text: string; icon: string }> = {
  sm: { h: 32, pad: 12, text: 'text-[16px] sm:text-[13px]', icon: '[&_svg]:size-3.5' },
  md: { h: 40, pad: 16, text: 'text-[16px] sm:text-sm', icon: '[&_svg]:size-4' },
  lg: { h: 48, pad: 18, text: 'text-[16px]', icon: '[&_svg]:size-[18px]' },
}

const APART = 1.25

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

const ease = 'ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none'

export const INPUT_SHAKE = { x: [0, -2, 2, -2, 2, 0], ms: 200, ease: 'cubic-bezier(.42,0,1,1)' }

export const INPUT_ERROR = {
  from: { y: 20, scale: 0.9, blur: 4 },
  spring: { bounce: 0.2, visualDuration: 0.2 },
  hideAfter: 2000,
  leave: { y: -20, scale: 1.4, blur: 12, ms: 300, ease: 'cubic-bezier(0,0,.58,1)' },
}

function springCurve({ bounce, visualDuration }: { bounce: number; visualDuration: number }) {
  const omega = (2 * Math.PI) / (visualDuration * 1.2)
  const zeta = Math.min(1, Math.max(0.05, 1 - bounce))
  const damped = omega * Math.sqrt(Math.max(1e-6, 1 - zeta * zeta))
  const left = (t: number) => Math.exp(-zeta * omega * t) * (Math.cos(damped * t) + ((zeta * omega) / damped) * Math.sin(damped * t))
  const seconds = Math.log(1000 * Math.hypot(1, (zeta * omega) / damped)) / (zeta * omega)
  const steps = 48
  const points = Array.from({ length: steps + 1 }, (_, i) => (i === steps ? 1 : 1 - left((seconds * i) / steps)).toFixed(4))
  return { ms: Math.round(seconds * 1000), easing: `linear(${points.join(', ')})` }
}

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

function now(animation: Animation) {
  const time = document.timeline.currentTime
  if (time !== null) animation.startTime = time
  return animation
}

const Cross = () =>
  h('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.25, 'stroke-linecap': 'round', 'aria-hidden': 'true' }, [
    h('path', { d: 'M7 7l10 10M17 7 7 17' }),
  ])

export const GlassInput = defineComponent({
  name: 'GlassInput',
  inheritAttrs: false,
  props: {
    size: { type: String as PropType<GlassInputSize>, default: 'md' },
    start: { type: [String, Object] as PropType<string | VNode>, default: undefined },
    end: { type: [String, Object] as PropType<string | VNode>, default: undefined },
    clearable: { type: Boolean, default: true },
    clearLabel: { type: String, default: 'Clear' },
    shake: { type: Boolean, default: true },
    material: { type: String as PropType<GlassMaterial>, default: 'clear' },
    tint: { type: Number, default: 0.74 },
    blur: { type: Number, default: 3.5 },
    optics: { type: Object as PropType<GlassOptics>, default: undefined },
    inputClassName: { type: String, default: '' },
    controller: { type: Object as PropType<InputController>, default: undefined },
    modelValue: { type: String, default: undefined },
    value: { type: String, default: undefined },
    defaultValue: { type: String, default: undefined },
    onValueChange: { type: Function as PropType<GlassInputProps['onValueChange']>, default: undefined },
    disabled: { type: Boolean, default: undefined },
    readOnly: { type: Boolean, default: undefined },
  },
  emits: ['update:modelValue', 'update:value', 'valueChange'],
  setup(props, { attrs, emit, slots }) {
    const glass = computed<GlassOptics>(() => ({ ...OPTICS, ...props.optics, dark: { ...OPTICS.dark, ...props.optics?.dark } }))
    const own = createInputController()
    const field = computed(() => props.controller ?? own)
    const typed = ref((props.defaultValue ?? '') !== '')
    const host = ref<HTMLDivElement | null>(null)

    const clear = (event: MouseEvent) => {
      field.value.clear({ reason: 'clear-press', event })
      field.value.focus()
    }

    watch(
      [host, () => props.shake],
      ([glassEl, shouldShake], _, onCleanup) => {
        const input = glassEl?.querySelector('input')
        const el = glassEl?.closest<HTMLElement>('[data-slot="field"]') ?? glassEl
        if (!el || !input || !shouldShake) return
        let running: Animation | undefined
        const play = () => {
          if (reduced()) return
          if (running?.playState === 'running' && Number(running.currentTime ?? 0) < 60) return
          running?.cancel()
          running = now(
            el.animate(
              INPUT_SHAKE.x.map((x) => ({ transform: `translateX(${x}px)`, easing: INPUT_SHAKE.ease })),
              { duration: INPUT_SHAKE.ms },
            ),
          )
        }
        let was = input.getAttribute('aria-invalid') === 'true'
        const watchInvalid = new MutationObserver(() => {
          const isNow = input.getAttribute('aria-invalid') === 'true'
          if (isNow && !was) play()
          was = isNow
        })
        watchInvalid.observe(input, { attributes: true, attributeFilter: ['aria-invalid'] })
        input.addEventListener('invalid', play)
        onCleanup(() => {
          watchInvalid.disconnect()
          input.removeEventListener('invalid', play)
          running?.cancel()
        })
      },
      { flush: 'post', immediate: true },
    )

    return () => {
      const s = sizes[props.size]
      const { className, style, rest } = splitAttrs(attrs)
      const currentValue = props.value !== undefined ? props.value : props.modelValue
      const filled = currentValue !== undefined ? currentValue !== '' : typed.value
      const out = props.clearable && filled && !props.disabled && !props.readOnly
      const width = /(^|\s)!?(w-|max-w-full)/.test(className) ? '' : 'w-72 max-w-full'
      const startNode = slots.start ? slots.start() : props.start
      const endNode = slots.end ? slots.end() : props.end

      return h(
        InputGroup,
        {
          'data-glass-host': '',
          style: [{ height: `${s.h}px`, paddingLeft: `${s.pad}px`, paddingRight: `${s.pad}px` }, style],
          class: `group/glass relative inline-flex shrink-0 cursor-text items-center gap-2 rounded-full has-[input:disabled]:cursor-not-allowed has-[input:disabled]:opacity-40 ${s.text} ${s.icon} ${width} ${fallback[props.material]} ${className}`.trim(),
        },
        {
          render: ({ props: p }: { props: Record<string, unknown> }) =>
            h(
              'div',
              {
                ...p,
                ref: mergeRefs(p.ref, host),
              },
              [
                h(GlassLayer, {
                  material: props.material,
                  tint: props.tint,
                  blur: props.blur,
                  swell: false,
                  droplet: props.clearable ? (out ? 'apart' : 'merged') : 'none',
                  optics: glass.value,
                }),
                startNode ? h('span', { class: 'flex shrink-0 items-center whitespace-nowrap opacity-60 select-none' }, startNode) : null,
                h(Input, {
                  ...rest,
                  controller: field.value,
                  ...(currentValue !== undefined ? { value: currentValue } : {}),
                  ...(props.defaultValue !== undefined ? { defaultValue: props.defaultValue } : {}),
                  ...(props.disabled !== undefined ? { disabled: props.disabled } : {}),
                  ...(props.readOnly !== undefined ? { readOnly: props.readOnly } : {}),
                  onValueChange: (next: string, details: { reason: InputValueChangeReason; event?: Event; cancel: () => void; canceled?: boolean }) => {
                    props.onValueChange?.(next, details)
                    emit('valueChange', next, details)
                    if (!details.canceled) {
                      emit('update:modelValue', next)
                      emit('update:value', next)
                    }
                    queueMicrotask(() => {
                      typed.value = field.value.getValue() !== ''
                    })
                  },
                  class: `h-full min-w-0 flex-1 bg-transparent font-medium outline-none placeholder:font-normal placeholder:text-current/50 disabled:cursor-not-allowed ${props.inputClassName}`.trim(),
                }),
                endNode ? h('span', { class: 'flex shrink-0 items-center whitespace-nowrap opacity-60 select-none' }, endNode) : null,
                props.clearable
                  ? [
                      h('span', {
                        'aria-hidden': 'true',
                        class: `-ml-2 shrink-0 transition-[width] duration-300 ${ease}`,
                        style: { width: `${out ? s.h * APART - s.pad / 2 : 0}px` },
                      }),
                      h(
                        'button',
                        {
                          type: 'button',
                          'data-glass-drop': '',
                          'aria-label': props.clearLabel,
                          'aria-hidden': !out ? 'true' : undefined,
                          tabindex: out ? 0 : -1,
                          onClick: clear,
                          style: { width: `${s.h}px`, height: `${s.h}px` },
                          class: `absolute top-1/2 -translate-y-1/2 ${props.material === 'clear' ? '-right-px' : 'right-0'} grid cursor-pointer place-items-center rounded-full outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3291FF] ${out ? '' : 'pointer-events-none'}`,
                        },
                        [
                          h(
                            'span',
                            {
                              'aria-hidden': 'true',
                              class: `grid place-items-center transition-[opacity,scale,filter] ${ease} ${out ? 'scale-100 opacity-70 blur-none delay-150 duration-300' : 'scale-[.4] opacity-0 blur-[6px] duration-150 motion-reduce:scale-100 motion-reduce:blur-none'}`,
                            },
                            [Cross()],
                          ),
                        ],
                      ),
                    ]
                  : null,
              ],
            ),
        },
      )
    }
  },
})

export type GlassInputErrorProps = {
  match?: FieldErrorProps['match']
  hideAfter?: number
  onShownChange?: (shown: boolean) => void
  class?: string
}

type Pill = { key: number; content: VNode[]; leaving: boolean }

const ErrorCarrier = defineComponent({
  name: 'GlassInputErrorCarrier',
  inheritAttrs: false,
  props: {
    divProps: { type: Object as PropType<Record<string, unknown>>, required: true },
    onPresent: { type: Function as PropType<() => void>, required: true },
    onAbsent: { type: Function as PropType<() => void>, required: true },
  },
  setup(props, { slots }) {
    onMounted(() => props.onPresent())
    onBeforeUnmount(() => props.onAbsent())
    return () => h('div', { ...props.divProps, class: 'sr-only' }, slots.default?.())
  },
})

const ErrorPill = defineComponent({
  name: 'GlassInputErrorPill',
  props: {
    content: { type: Array as PropType<VNode[]>, required: true },
    leaving: { type: Boolean, required: true },
    pillClass: { type: String, default: '' },
    onGone: { type: Function as PropType<() => void>, required: true },
  },
  setup(props) {
    const el = ref<HTMLSpanElement | null>(null)
    let arrival: Animation | null = null

    onMounted(() => {
      const node = el.value
      if (!node) return
      const { from, spring } = INPUT_ERROR
      const curve = springCurve(spring)
      arrival = reduced()
        ? node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: 'ease-out' })
        : now(
            node.animate(
              [
                { opacity: 0, transform: `translateY(${from.y}px) scale(${from.scale})`, filter: `blur(${from.blur}px)` },
                { opacity: 1, transform: 'translateY(0px) scale(1)', filter: 'blur(0px)' },
              ],
              { duration: curve.ms, easing: curve.easing },
            ),
          )
    })

    watch(
      () => props.leaving,
      (isLeaving, _, onCleanup) => {
        const node = el.value
        if (!isLeaving || !node) return
        const { leave } = INPUT_ERROR
        if (arrival && arrival.playState !== 'finished') arrival.commitStyles()
        arrival?.cancel()
        const out = reduced()
          ? node.animate([{ opacity: 0 }], { duration: 150, easing: 'ease-out', fill: 'forwards' })
          : now(
              node.animate(
                [{ opacity: 0, transform: `translateY(${leave.y}px) scale(${leave.scale})`, filter: `blur(${leave.blur}px)` }],
                { duration: leave.ms, easing: leave.ease, fill: 'forwards' },
              ),
            )
        out.onfinish = () => props.onGone()
        onCleanup(() => out.cancel())
      },
      { flush: 'post', immediate: true },
    )

    return () =>
      h(
        'span',
        {
          ref: el,
          class: `[grid-area:1/1] rounded-full bg-[#CE2C3C1F] px-3.5 py-1.5 text-sm leading-5 tracking-[0.02em] whitespace-nowrap text-[#A12D39] backdrop-blur-[3px] dark:bg-[#FF5C6C29] dark:text-[#FFA3AC] ${props.pillClass}`.trim(),
        },
        props.content,
      )
  },
})

export const GlassInputError = defineComponent({
  name: 'GlassInputError',
  inheritAttrs: false,
  props: {
    match: { type: [Boolean, String] as PropType<FieldErrorProps['match']>, default: undefined },
    hideAfter: { type: Number, default: INPUT_ERROR.hideAfter },
    onShownChange: { type: Function as PropType<(shown: boolean) => void>, default: undefined },
  },
  emits: ['shownChange'],
  setup(props, { attrs, emit, slots }) {
    const anchor = ref<HTMLDivElement | null>(null)
    const pills = shallowRef<Pill[]>([])
    let count = 0
    let born = -Infinity

    const replace = (next?: VNode[]) => {
      if (next !== undefined) born = performance.now()
      pills.value = [
        ...pills.value.map((p) => (p.leaving ? p : { ...p, leaving: true })),
        ...(next !== undefined ? [{ key: ++count, content: markRaw(next), leaving: false }] : []),
      ]
    }

    const onPresent = () => {
      if (performance.now() - born > 150) replace(slots.default?.() ?? [])
    }

    const onAbsent = () => {
      replace()
    }

    watch(
      anchor,
      (el, _, onCleanup) => {
        const control = el?.closest('[data-slot="field"]')?.querySelector<HTMLInputElement>('input, textarea, select')
        if (!control) return
        const onInvalid = () => {
          const m = props.match
          const mine = m === undefined ? !control.validity.valid : typeof m === 'string' ? control.validity[m] : false
          if (mine && performance.now() - born > 100) replace(slots.default?.() ?? [])
        }
        control.addEventListener('invalid', onInvalid)
        onCleanup(() => control.removeEventListener('invalid', onInvalid))
      },
      { flush: 'post', immediate: true },
    )

    const newest = computed(() => [...pills.value].reverse().find((p) => !p.leaving))
    watch(
      [newest, () => props.hideAfter],
      ([target, after], _, onCleanup) => {
        if (!target || !after) return
        const id = window.setTimeout(() => {
          pills.value = pills.value.map((p) => (p.key === target.key ? { ...p, leaving: true } : p))
        }, after)
        onCleanup(() => window.clearTimeout(id))
      },
      { flush: 'post' },
    )

    const shown = computed(() => pills.value.some((p) => !p.leaving))
    let told = false
    watch(
      shown,
      (next) => {
        if (next === told) return
        told = next
        props.onShownChange?.(next)
        emit('shownChange', next)
      },
      { flush: 'post' },
    )

    onBeforeUnmount(() => {
      pills.value = []
    })

    return () => {
      const { className } = splitAttrs(attrs)
      return h('div', { ref: anchor, class: 'relative h-0' }, [
        h(
          FieldError,
          ...(props.match !== undefined ? [{ match: props.match }] : [{}]),
          {
            render: ({ props: p, children }: { props: Record<string, unknown>; children?: unknown }) =>
              h(
                ErrorCarrier,
                { divProps: p, onPresent, onAbsent },
                children ? { default: () => [typeof children === 'function' ? h(children as () => VNode[]) : (children as VNode)] } : undefined,
              ),
          },
        ),
        h(
          'div',
          { 'aria-hidden': 'true', class: 'pointer-events-none absolute inset-x-0 top-1 z-10 grid justify-items-center' },
          pills.value.map((p) =>
            h(ErrorPill, {
              key: p.key,
              content: p.content,
              leaving: p.leaving,
              pillClass: className,
              onGone: () => {
                pills.value = pills.value.filter((q) => q.key !== p.key)
              },
            }),
          ),
        ),
      ])
    }
  },
})

export default GlassInput
