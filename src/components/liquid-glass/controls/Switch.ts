// Behaviour (role, keyboard, the hidden input a form reads) comes from UI SDK's switch.
// Needs @ui-sdk/core and @ui-sdk/vue.

import { Switch as SwitchControl, type SwitchCheckedChangeReason } from '@ui-sdk/vue/switch'
import { computed, defineComponent, h, useId, type PropType } from 'vue'

import { drawTrack, scaleOptics } from './glass/draw'
import { PRESS, pressedLens, saturate, sliderOptics, stepSpring, type Spring } from './glass/physics'
import { useGlassCanvas } from './glass/useGlassCanvas'
import { focusRing, useSyncedState, type Theme } from './shared'

export type SwitchProps = {
  modelValue?: boolean
  checked?: boolean
  defaultChecked?: boolean
  onChange?: (checked: boolean) => void
  label?: string
  description?: string
  theme?: Theme
  /** Colour of the track while on: a hex, rgb() or named colour, not a CSS variable. Defaults to the kit's blue. */
  color?: string
  size?: 'sm' | 'md' | 'lg'
  labelSide?: 'left' | 'right'
  disabled?: boolean
  /** Submits with the form around it under this name while on. */
  name?: string
  /** Pressed lens size relative to the resting knob. */
  lensScale?: number
  refraction?: number
  knobBounce?: number
}

// Design units: a 60-unit-tall track with a 51-unit frosted knob (iOS proportions).
const TRACK = { w: 137, h: 60 }
const KNOB = { w: 81, h: 51 }
const PAD = (TRACK.h - KNOB.h) / 2
const MARGIN = { x: 60, top: 50, bottom: 130 }
const heights = { sm: 22, md: 28, lg: 36 }
const FLICK = { speed: 0.11, window: 80 }

export const Switch = defineComponent({
  name: 'Switch',
  props: {
    modelValue: { type: Boolean, default: undefined },
    checked: { type: Boolean, default: undefined },
    defaultChecked: { type: Boolean, default: false },
    onChange: { type: Function as PropType<(checked: boolean) => void>, default: undefined },
    label: { type: String, default: 'Notifications' },
    description: { type: String, default: undefined },
    theme: { type: String as PropType<Theme>, default: undefined },
    color: { type: String, default: undefined },
    size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md' },
    labelSide: { type: String as PropType<'left' | 'right'>, default: 'right' },
    disabled: { type: Boolean, default: false },
    name: { type: String, default: undefined },
    lensScale: { type: Number, default: 1.55 },
    refraction: { type: Number, default: 26 },
    knobBounce: { type: Number, default: 0.3 },
  },
  emits: {
    'update:modelValue': (_checked: boolean) => true,
    'update:checked': (_checked: boolean) => true,
    checkedChange: (_checked: boolean, _details: { reason: SwitchCheckedChangeReason; cancel: () => void }) => true,
  },
  setup(props, { emit }) {
    const id = useId()
    const source = computed(() => props.modelValue ?? props.checked ?? props.defaultChecked)
    const [on, setOn] = useSyncedState(
      () => source.value,
      (next) => {
        props.onChange?.(next)
        emit('update:modelValue', next)
        emit('update:checked', next)
      },
    )

    const travel = TRACK.w - KNOB.w - PAD * 2
    const unit = computed(() => heights[props.size] / TRACK.h)

    const sim = {
      pos: { x: on.value ? 1 : 0, v: 0 } as Spring,
      press: { x: 0, v: 0 } as Spring,
      pressed: false,
      dragPos: null as number | null,
    }
    let drag: { id: number; startX: number; startPos: number; moved: boolean; trail: { x: number; t: number }[] } | null = null
    let pointerToggled = false

    const { canvasRef, invalidate } = useGlassCanvas(() => {
      const u = unit.value
      const w = TRACK.w * u
      const hSize = TRACK.h * u
      const isOn = on.value
      return {
        width: (TRACK.w + MARGIN.x * 2) * u,
        height: (TRACK.h + MARGIN.top + MARGIN.bottom) * u,
        unit: u,
        cursorLight: true,
        step(dt, reduced) {
          const target = sim.dragPos ?? (isOn ? 1 : 0)
          if (reduced) {
            sim.pos = { x: target, v: 0 }
            sim.press = { x: sim.pressed ? 1 : 0, v: 0 }
            return false
          }
          const travelling = sim.dragPos === null && Math.abs(sim.pos.x - target) > 0.08
          const a = sim.dragPos !== null ? stepSpring(sim.pos, target, 40, 1, dt) : stepSpring(sim.pos, target, 15, 1 - props.knobBounce, dt)
          const b = stepSpring(sim.press, sim.pressed || travelling ? 1 : 0, PRESS.omega, PRESS.zeta, dt)
          return a || b
        },
        draw(bg, _fg, tokens) {
          drawTrack(bg, {
            x: MARGIN.x * u,
            y: (MARGIN.top + TRACK.h / 2) * u,
            length: w,
            height: hSize,
            fillEnd: (MARGIN.x + TRACK.w) * u,
            track: tokens.track,
            accent: props.color ?? tokens.accent,
            fillOpacity: saturate(sim.pos.x),
          })
          const k = (KNOB.h * props.lensScale) / 120
          const o = { ...scaleOptics(sliderOptics, k), refraction: props.refraction, cornerRadius: 999 }
          const lens = pressedLens(sim.press.x, KNOB, { w: KNOB.w * props.lensScale, h: KNOB.h * props.lensScale }, 1, o)
          return {
            ...lens,
            x: MARGIN.x + PAD + KNOB.w / 2 + sim.pos.x * travel,
            y: MARGIN.top + TRACK.h / 2,
            stretchX: 1,
            stretchY: 1,
            shiftX: 0,
            frostCenter: '#ffffff',
            frostEdge: '#e9ebef',
          }
        },
      }
    })

    const localX = (e: PointerEvent) => e.clientX - (e.currentTarget as HTMLElement).getBoundingClientRect().left
    const onPointerDown = (e: PointerEvent) => {
      if (props.disabled || e.button !== 0 || drag) return
      ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
      sim.pressed = true
      drag = { id: e.pointerId, startX: localX(e), startPos: on.value ? 1 : 0, moved: false, trail: [{ x: localX(e), t: e.timeStamp }] }
      invalidate()
    }
    const onPointerMove = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return
      drag.trail.push({ x: localX(e), t: e.timeStamp })
      while (drag.trail.length > 2 && e.timeStamp - drag.trail[0].t > FLICK.window) drag.trail.shift()
      const dx = localX(e) - drag.startX
      if (!drag.moved && Math.abs(dx) < 3) return
      drag.moved = true
      sim.dragPos = saturate(drag.startPos + dx / (travel * unit.value))
      invalidate()
    }
    const onPointerUp = (e: PointerEvent) => {
      const d = drag
      if (d && e.pointerId !== d.id) return
      drag = null
      sim.pressed = false
      if (!d) return
      if (e.type === 'pointercancel') {
        sim.dragPos = null
        invalidate()
        return
      }
      const first = d.trail[0]
      const span = e.timeStamp - first.t
      const speed = span > 0 && span <= FLICK.window * 2 ? (localX(e) - first.x) / span : 0
      const next = !d.moved ? !on.value : Math.abs(speed) >= FLICK.speed ? speed > 0 : (sim.dragPos ?? 0) > 0.5
      sim.dragPos = null
      pointerToggled = true
      setOn(next)
      invalidate()
    }

    return () => {
      const u = unit.value
      const w = TRACK.w * u
      const hSize = TRACK.h * u
      const control = h(
        SwitchControl,
        {
          id,
          checked: on.value,
          onCheckedChange: (next: boolean, details: { reason: SwitchCheckedChangeReason; cancel: () => void; canceled?: boolean }) => {
            emit('checkedChange', next, details)
            if (!pointerToggled) {
              if (!details.canceled) {
                setOn(next)
                invalidate()
              }
              return
            }
            pointerToggled = false
            details.cancel()
          },
          disabled: props.disabled,
          name: props.name,
          onPointerdown: onPointerDown,
          onPointermove: onPointerMove,
          onPointerup: onPointerUp,
          onPointercancel: onPointerUp,
          class: `relative shrink-0 cursor-pointer touch-none rounded-full disabled:cursor-not-allowed disabled:opacity-40 ${focusRing}`,
          style: { width: `${w}px`, height: `${hSize}px` },
        },
        () => [
          h('canvas', {
            ref: canvasRef,
            'aria-hidden': 'true',
            class: 'pointer-events-none absolute',
            style: {
              left: `${-MARGIN.x * u}px`,
              top: `${-MARGIN.top * u}px`,
              width: `${(TRACK.w + MARGIN.x * 2) * u}px`,
              height: `${(TRACK.h + MARGIN.top + MARGIN.bottom) * u}px`,
            },
          }),
        ],
      )

      if (!props.label) return h('span', { 'data-theme': props.theme, class: 'inline-flex' }, [control])

      return h(
        'div',
        { 'data-theme': props.theme, class: `inline-flex items-center gap-3 ${props.labelSide === 'left' ? 'flex-row-reverse' : ''}` },
        [
          control,
          h('label', { for: id, class: 'relative flex cursor-pointer flex-col select-none' }, [
            h('span', { class: 'text-[13px] font-medium text-neutral-900 dark:text-white' }, props.label),
            props.description ? h('span', { class: 'text-[12px] text-neutral-500' }, props.description) : null,
          ]),
        ],
      )
    }
  },
})

export default Switch
