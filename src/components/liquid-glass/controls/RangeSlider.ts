// Behaviour (keyboard steps, the label, screen-reader gestures, the hidden input a form
// reads) comes from UI SDK's slider; the drag is the glass's own. Needs @ui-sdk/core and
// @ui-sdk/vue.

import { Field, FieldLabel } from '@ui-sdk/vue/field'
import { Slider, SliderThumb, SliderTrack, type SliderValueChangeDetails } from '@ui-sdk/vue/slider'
import { computed, defineComponent, h, type PropType } from 'vue'

import { mergeRefs } from '../vue-utils'
import { drawTrack } from './glass/draw'
import { PRESS, pressedLens, saturate, sliderOptics, stepSpring, type Spring } from './glass/physics'
import { useGlassCanvas } from './glass/useGlassCanvas'
import { Icon, type IconName } from './Icon'
import { useElementSize, useSyncedState, type Theme } from './shared'

export type RangeSliderProps = {
  modelValue?: number
  value?: number
  defaultValue?: number
  onChange?: (value: number) => void
  min?: number
  max?: number
  step?: number
  label?: string
  /** Submits the value with the form around it under this name. */
  name?: string
  disabled?: boolean
  readOnly?: boolean
  theme?: Theme
  /** Colour of the filled part of the track: a hex, rgb() or named colour, not a CSS variable. Defaults to the kit's blue. */
  color?: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
  startIcon?: IconName | 'none'
  endIcon?: IconName | 'none'
  showValue?: boolean
  /** At rest: 1 (default) = a flat white pill, 0 = clear glass. Held, it is always clear glass. */
  restFrost?: number
  refraction?: number
  dispersion?: number
  rimIntensity?: number
  magnification?: number
  motionStretch?: number
  motionSmoothing?: number
  pressSpeed?: number
  pressBounce?: number
}

const TRACK = 32
const LENS = { w: 245, h: 120 }
const REST = { w: 132, h: 68 }
const PRESS_LEAD = 22
const MARGIN = { x: 80, top: 80, bottom: 220 }
const trackHeights = { sm: 8, md: 12, lg: 18, xl: 26 }

export const RangeSlider = defineComponent({
  name: 'RangeSlider',
  props: {
    modelValue: { type: Number, default: undefined },
    value: { type: Number, default: undefined },
    defaultValue: { type: Number, default: 50 },
    onChange: { type: Function as PropType<(value: number) => void>, default: undefined },
    min: { type: Number, default: 0 },
    max: { type: Number, default: 100 },
    step: { type: Number, default: 1 },
    label: { type: String, default: 'Volume' },
    name: { type: String, default: undefined },
    disabled: { type: Boolean, default: false },
    readOnly: { type: Boolean, default: false },
    theme: { type: String as PropType<Theme>, default: undefined },
    color: { type: String, default: undefined },
    size: { type: String as PropType<'sm' | 'md' | 'lg' | 'xl'>, default: 'md' },
    startIcon: { type: String as PropType<IconName | 'none'>, default: 'none' },
    endIcon: { type: String as PropType<IconName | 'none'>, default: 'none' },
    showValue: { type: Boolean, default: true },
    restFrost: { type: Number, default: 1 },
    refraction: { type: Number, default: 37 },
    dispersion: { type: Number, default: 0.12 },
    rimIntensity: { type: Number, default: 0.55 },
    magnification: { type: Number, default: 0 },
    motionStretch: { type: Number, default: 3 },
    motionSmoothing: { type: Number, default: 30 },
    pressSpeed: { type: Number, default: PRESS.omega },
    pressBounce: { type: Number, default: 1 - PRESS.zeta },
  },
  emits: {
    'update:modelValue': (_value: number) => true,
    'update:value': (_value: number) => true,
    valueChange: (_value: number | number[], _details: SliderValueChangeDetails) => true,
  },
  setup(props, { emit }) {
    const source = computed(() => props.modelValue ?? props.value ?? props.defaultValue)
    const [current, setCurrent] = useSyncedState(
      () => source.value,
      (next) => {
        props.onChange?.(next)
        emit('update:modelValue', next)
        emit('update:value', next)
      },
    )
    const [areaRef, areaSize] = useElementSize<HTMLDivElement>()

    const unit = computed(() => trackHeights[props.size] / TRACK)
    const length = computed(() => Math.max(areaSize.value.width / unit.value, 1))
    const areaH = computed(() => REST.h * unit.value + 8)
    const fraction = computed(() => (props.max > props.min ? saturate((current.value - props.min) / (props.max - props.min)) : 0))

    const sim = { value: { x: fraction.value, v: 0 } as Spring, press: { x: 0, v: 0 } as Spring, stretch: 0, pressed: false }
    let drag: { id: number; startX: number; startFraction: number; before: number; moved: boolean } | null = null

    const getOptics = () => ({
      ...sliderOptics,
      refraction: props.refraction,
      dispersion: props.dispersion,
      rimIntensity: props.rimIntensity,
      magnification: props.magnification,
    })

    const glassCenter = () => {
      const lens = pressedLens(sim.press.x, REST, LENS, props.restFrost, getOptics())
      const pc = saturate(sim.press.x)
      const inset = lens.hx * (1 - 0.44 * pc)
      return { lens, x: Math.min(length.value - inset, Math.max(inset, sim.value.x * length.value - PRESS_LEAD * pc)) }
    }

    const { canvasRef, invalidate } = useGlassCanvas(() => {
      const u = unit.value
      const areaW = areaSize.value.width
      const len = length.value
      const frac = fraction.value
      return {
        width: areaW + MARGIN.x * 2 * u,
        height: (MARGIN.top + MARGIN.bottom) * u,
        unit: u,
        cursorLight: true,
        step(dt, reduced) {
          const pressTarget = sim.pressed ? 1 : 0
          if (reduced) {
            sim.value = { x: frac, v: 0 }
            sim.press = { x: pressTarget, v: 0 }
            sim.stretch = 0
            return false
          }
          const moving = stepSpring(sim.value, frac, Math.max(props.motionSmoothing, 0.01), 1, dt)
          const speed = sim.value.v * len
          const stretch = Math.max(-0.04, Math.min(0.04, speed * 3e-5 * props.motionStretch))
          sim.stretch += (stretch - sim.stretch) * Math.min(1, dt * 18)
          const zeta = Math.min(1, Math.max(0.05, 1 - props.pressBounce))
          const pressing = stepSpring(sim.press, pressTarget, Math.max(props.pressSpeed, 0.01), zeta, dt)
          return moving || pressing || Math.abs(sim.stretch) > 1e-4
        },
        draw(bg, _fg, tokens) {
          drawTrack(bg, {
            x: MARGIN.x * u,
            y: MARGIN.top * u,
            length: areaW,
            height: TRACK * u,
            fillEnd: (MARGIN.x + sim.value.x * len) * u,
            track: tokens.track,
            accent: props.color ?? tokens.accent,
          })
          const { lens, x } = glassCenter()
          return {
            ...lens,
            x: MARGIN.x + x,
            y: MARGIN.top,
            stretchX: 1 + Math.abs(sim.stretch),
            stretchY: 1 - Math.abs(sim.stretch) * 0.45,
            shiftX: sim.stretch * -60,
            frostCenter: '#ffffff',
            frostEdge: '#e9ebef',
          }
        },
      }
    })

    const setFraction = (f: number) => {
      const raw = props.min + saturate(f) * (props.max - props.min)
      setCurrent(Math.min(props.max, Math.max(props.min, Math.round(raw / props.step) * props.step)))
      invalidate()
    }
    const localX = (e: PointerEvent) => e.clientX - (e.currentTarget as HTMLElement).getBoundingClientRect().left

    const onPointerDown = (e: PointerEvent) => {
      if (props.disabled || props.readOnly || e.button !== 0 || drag) return
      ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
      sim.pressed = true
      const x = localX(e)
      const { lens, x: gx } = glassCenter()
      let start = fraction.value
      const areaW = areaSize.value.width
      if (areaW > 0 && Math.abs(x / unit.value - gx) > lens.hx + 8) {
        start = x / areaW
        setFraction(start)
      }
      drag = { id: e.pointerId, startX: x, startFraction: start, before: current.value, moved: false }
      e.preventDefault()
      invalidate()
    }
    const onPointerMove = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return
      const areaW = areaSize.value.width
      if (areaW <= 0) return
      const dx = localX(e) - drag.startX
      if (Math.abs(dx) > 3) drag.moved = true
      setFraction(drag.startFraction + dx / areaW)
    }
    const onPointerUp = (e: PointerEvent) => {
      const d = drag
      if (d && e.pointerId !== d.id) return
      if (d && e.type === 'pointercancel' && !d.moved) setCurrent(d.before)
      drag = null
      sim.pressed = false
      invalidate()
    }

    return () => {
      const u = unit.value
      const areaW = areaSize.value.width
      const hVal = areaH.value
      return h(Field, { 'data-theme': props.theme, class: 'flex w-full max-w-md flex-col gap-2' }, () => [
        props.label || props.showValue
          ? h('div', { class: 'flex items-center justify-between px-1 text-[13px] font-medium' }, [
              h(FieldLabel, { class: 'text-neutral-900 dark:text-white' }, () => props.label),
              props.showValue ? h('span', { class: 'text-neutral-500 tabular-nums' }, String(Math.round(current.value))) : null,
            ])
          : null,
        h(
          Slider,
          {
            value: current.value,
            onValueChange: (next: number | number[], details: SliderValueChangeDetails) => {
              emit('valueChange', next, details)
              if (details.canceled) return
              setCurrent(next as number)
              invalidate()
            },
            min: props.min,
            max: props.max,
            step: props.step,
            largeStep: (props.max - props.min) / 10,
            name: props.name,
            disabled: props.disabled,
            readOnly: props.readOnly,
            class: 'flex items-center gap-4 text-neutral-500',
          },
          () => [
            props.startIcon !== 'none' ? h(Icon, { name: props.startIcon, size: Math.max(14, trackHeights[props.size] + 4), class: 'relative z-10' }) : null,
            h(
              SliderTrack,
              {
                class:
                  'relative flex-1 cursor-grab touch-pan-y [-webkit-tap-highlight-color:transparent] rounded-full select-none active:cursor-grabbing has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-[#3291FF]',
                style: { height: `${hVal}px` },
              },
              {
                render: ({ props: p }: { props: Record<string, unknown> }) =>
                  h(
                    'div',
                    {
                      ...p,
                      ref: mergeRefs(p.ref, areaRef),
                      onPointerdown: onPointerDown,
                      onPointermove: onPointerMove,
                      onPointerup: onPointerUp,
                      onPointercancel: onPointerUp,
                    },
                    [
                      h('canvas', {
                        ref: canvasRef,
                        'aria-hidden': 'true',
                        class: 'pointer-events-none absolute',
                        style: {
                          left: `${-MARGIN.x * u}px`,
                          top: `${hVal / 2 - MARGIN.top * u}px`,
                          width: `${areaW + MARGIN.x * 2 * u}px`,
                          height: `${(MARGIN.top + MARGIN.bottom) * u}px`,
                        },
                      }),
                      h(SliderThumb, { class: 'pointer-events-none size-px' }),
                    ],
                  ),
              },
            ),
            props.endIcon !== 'none' ? h(Icon, { name: props.endIcon, size: Math.max(14, trackHeights[props.size] + 4), class: 'relative z-10' }) : null,
          ],
        ),
      ])
    }
  },
})

export default RangeSlider
