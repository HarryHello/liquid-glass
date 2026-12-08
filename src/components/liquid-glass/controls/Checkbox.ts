// Behaviour (role, keyboard, the hidden input a form reads) comes from UI SDK's checkbox.
// Needs @ui-sdk/core and @ui-sdk/vue.

import { Checkbox as CheckboxControl, type CheckedState, type CheckboxCheckedChangeReason } from '@ui-sdk/vue/checkbox'
import { computed, defineComponent, h, useId, type PropType } from 'vue'

import { mergeRefs } from '../vue-utils'
import { roundRect, scaleOptics } from './glass/draw'
import { PRESS, pressedLens, saturate, sliderOptics, stepSpring, type Spring } from './glass/physics'
import type { GlassTokens } from './glass/tokens'
import { useGlassCanvas } from './glass/useGlassCanvas'
import { focusRing, useSyncedState, type Theme } from './shared'

export type CheckboxProps = {
  modelValue?: boolean
  checked?: boolean
  defaultChecked?: boolean
  onChange?: (checked: boolean) => void
  label?: string
  description?: string
  theme?: Theme
  /** Colour of the box while checked: a hex, rgb() or named colour, not a CSS variable. Defaults to the kit's blue. */
  color?: string
  shape?: 'rounded' | 'circle'
  size?: 'sm' | 'md' | 'lg'
  disabled?: boolean
  /** Submits with the form around it under this name while checked. */
  name?: string
  /** Lens swell while pressed. */
  swell?: number
}

const boxSizes = { sm: 18, md: 22, lg: 28 }
// A 100-unit glass cap over a recessed box.
const BOX = 100
const MARGIN = { x: 40, top: 40, bottom: 120 }
// The cap overhangs the box and bends it at rest too, so the glass always reads as glass.
const CAP = 1.2
const REST_BEND = 0.55

/** Shared by Checkbox and RadioGroup: a glass cap over a recessed box whose mark draws beneath it. */
export function useGlassCap(opts: {
  box: () => number
  radius: () => number
  on: () => boolean
  pressed: () => boolean
  swell: () => number
  color?: () => string | undefined
  drawMark: (ctx: CanvasRenderingContext2D, progress: number, cx: number, cy: number, box: number, tokens: GlassTokens) => void
}) {
  const sim = { fill: { x: opts.on() ? 1 : 0, v: 0 } as Spring, press: { x: 0, v: 0 } as Spring }

  const { canvasRef, invalidate } = useGlassCanvas(() => {
    const box = opts.box()
    const radius = opts.radius()
    const on = opts.on()
    const swell = opts.swell()
    const color = opts.color?.()
    const unit = box / BOX
    return {
      width: (BOX + MARGIN.x * 2) * unit,
      height: (BOX + MARGIN.top + MARGIN.bottom) * unit,
      unit,
      cursorLight: true,
      step(dt, reduced) {
        if (reduced) {
          sim.fill = { x: on ? 1 : 0, v: 0 }
          sim.press = { x: opts.pressed() ? 1 : 0, v: 0 }
          return false
        }
        const a = stepSpring(sim.fill, on ? 1 : 0, 18, 1, dt)
        const b = stepSpring(sim.press, opts.pressed() ? 1 : 0, PRESS.omega, PRESS.zeta, dt)
        return a || b
      },
      draw(bg, _fg, tokens) {
        const x = MARGIN.x * unit
        const y = MARGIN.top * unit
        const r = (radius / BOX) * box
        // Recessed box, accent fill, then the mark — all beneath the glass.
        roundRect(bg, x, y, box, box, r)
        bg.fillStyle = tokens.well
        bg.fill()
        const p = saturate(sim.fill.x)
        if (p > 0) {
          bg.save()
          bg.globalAlpha = p
          roundRect(bg, x, y, box, box, r)
          bg.fillStyle = color ?? tokens.accent
          bg.fill()
          opts.drawMark(bg, p, x + box / 2, y + box / 2, box, tokens)
          bg.restore()
        }
        const scaled = scaleOptics(sliderOptics, (BOX * CAP * swell) / 120)
        const o = { ...scaled, restRefraction: scaled.refraction * REST_BEND, cornerRadius: radius * CAP * swell }
        const lens = pressedLens(sim.press.x, { w: BOX * CAP, h: BOX * CAP }, { w: BOX * CAP * swell, h: BOX * CAP * swell }, 0, o)
        lens.radius = radius * (lens.hy / (BOX / 2))
        return { ...lens, x: MARGIN.x + BOX / 2, y: MARGIN.top + BOX / 2, stretchX: 1, stretchY: 1, shiftX: 0 }
      },
    }
  })

  const renderCanvas = () => {
    const box = opts.box()
    const unit = box / BOX
    return h('canvas', {
      ref: canvasRef,
      'aria-hidden': 'true',
      class: 'pointer-events-none absolute',
      style: {
        left: `${-MARGIN.x * unit}px`,
        top: `${-MARGIN.top * unit}px`,
        width: `${(BOX + MARGIN.x * 2) * unit}px`,
        height: `${(BOX + MARGIN.top + MARGIN.bottom) * unit}px`,
      },
    })
  }

  return { canvasRef, invalidate, renderCanvas }
}

export const Checkbox = defineComponent({
  name: 'Checkbox',
  props: {
    modelValue: { type: Boolean, default: undefined },
    checked: { type: Boolean, default: undefined },
    defaultChecked: { type: Boolean, default: true },
    onChange: { type: Function as PropType<(checked: boolean) => void>, default: undefined },
    label: { type: String, default: 'Remember this device' },
    description: { type: String, default: undefined },
    theme: { type: String as PropType<Theme>, default: undefined },
    color: { type: String, default: undefined },
    shape: { type: String as PropType<'rounded' | 'circle'>, default: 'rounded' },
    size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md' },
    disabled: { type: Boolean, default: false },
    name: { type: String, default: undefined },
    swell: { type: Number, default: 1.18 },
  },
  emits: {
    'update:modelValue': (_checked: boolean) => true,
    'update:checked': (_checked: boolean) => true,
    checkedChange: (_checked: CheckedState, _details: { reason: CheckboxCheckedChangeReason; cancel: () => void }) => true,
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

    const box = computed(() => boxSizes[props.size])
    let pressed = false

    const cap = useGlassCap({
      box: () => box.value,
      radius: () => (props.shape === 'circle' ? BOX / 2 : 30),
      on: () => on.value,
      pressed: () => pressed,
      swell: () => props.swell,
      color: () => props.color,
      drawMark(ctx, progress, cx, cy, b) {
        if (progress <= 0.02) return
        const pts = [
          [-0.27, 0.02],
          [-0.08, 0.2],
          [0.29, -0.2],
        ].map(([px, py]) => [cx + px * b, cy + py * b])
        const l1 = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1])
        const l2 = Math.hypot(pts[2][0] - pts[1][0], pts[2][1] - pts[1][1])
        ctx.save()
        ctx.strokeStyle = '#ffffff'
        ctx.lineWidth = b * 0.13
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.setLineDash([l1 + l2, l1 + l2])
        ctx.lineDashOffset = (l1 + l2) * (1 - progress)
        ctx.beginPath()
        ctx.moveTo(pts[0][0], pts[0][1])
        ctx.lineTo(pts[1][0], pts[1][1])
        ctx.lineTo(pts[2][0], pts[2][1])
        ctx.stroke()
        ctx.restore()
      },
    })

    const setPressed = (val: boolean) => {
      pressed = val
      cap.invalidate()
    }

    return () => {
      const b = box.value
      return h('div', { 'data-theme': props.theme, class: 'inline-flex items-start gap-3' }, [
        h(
          CheckboxControl,
          {
            id,
            checked: on.value,
            onCheckedChange: (next: CheckedState, details: { reason: CheckboxCheckedChangeReason; cancel: () => void; canceled?: boolean }) => {
              emit('checkedChange', next, details)
              if (details.canceled) return
              setOn(next === true)
              cap.invalidate()
            },
            disabled: props.disabled,
            name: props.name,
            class: `relative shrink-0 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 ${focusRing}`,
            style: { width: `${b}px`, height: `${b}px`, borderRadius: `${props.shape === 'circle' ? b / 2 : b * 0.3}px` },
          },
          {
            render: ({ props: p }: { props: Record<string, unknown> }) =>
              h(
                'button',
                {
                  ...p,
                  ref: mergeRefs(p.ref),
                  onPointerdown: () => setPressed(true),
                  onPointerup: () => setPressed(false),
                  onPointerleave: () => setPressed(false),
                  onPointercancel: () => setPressed(false),
                },
                [cap.renderCanvas()],
              ),
          },
        ),
        props.label
          ? h('label', { for: id, class: 'relative flex cursor-pointer flex-col justify-center select-none', style: { minHeight: `${b}px` } }, [
              h('span', { class: 'text-[13px] leading-5 font-medium text-neutral-900 dark:text-white' }, props.label),
              props.description ? h('span', { class: 'text-[12px] text-neutral-500' }, props.description) : null,
            ])
          : null,
      ])
    }
  },
})

export default Checkbox
