// GlassCard — a card made of liquid glass. Your content sits on it; its face frosts and
// tints whatever lies behind the card, so the text stays readable, and its rim pulls it
// towards the centre.
//
//   <GlassCard class="w-64 p-5">…</GlassCard>                              // frosted glass
//   <GlassCard live class="size-44 p-4">…</GlassCard>                      // something moves behind it
//   <GlassCard :blur="0" :tint="0.3" class="w-64 p-5">…</GlassCard>        // clearer glass
//   <GlassCard material="tinted" class="bg-sky-500 p-5 text-white">…</GlassCard>
//
// The glass takes the card's corners (rounded-[28px] unless you bring a `rounded-*` class)
// and stays still under the pointer: a card holds content, it is not a button. Size and
// padding are yours, with classes. COPY VERBATIM. MIT — https://github.com/bilalgursen/liquid-glass

import { computed, defineComponent, h, type CSSProperties, type PropType } from 'vue'

import { GlassLayer, type GlassMaterial, type GlassOptics } from './glass-layer'
import { splitAttrs } from './vue-utils'

export type GlassCardProps = {
  /** Glass look. Default `clear`: frosts and bends what is behind. `tinted` takes the card's own background colour. */
  material?: GlassMaterial
  /** Clear glass: how much tint covers the backdrop (0–1). Default: 0.85 of white on a light page, 0.62 of a dark grey on a dark one; yours applies to both. */
  tint?: number
  /** Clear glass: how much the backdrop is frosted, in px like CSS `blur()` (default 3). `0` shows it sharp. */
  blur?: number
  /** Repaint the backdrop every frame, for content that moves behind the card. It then draws while on screen. */
  live?: boolean
  /** Fine-tuning of the glass: tint colour, a rim line, frost mix, bend, light and shadow. Merged over the card's own. */
  optics?: GlassOptics
  class?: string
}

const CARD_OPTICS: GlassOptics = {
  bendMode: 'radial',
  borderColor: '#000000',
  borderAlpha: 0,
  borderWidth: 0.95,
  outlineColor: '#000000',
  outlineAlpha: 0,
  outlineWidth: 0.1,
  frostMix: 1,
  frostEdge: 1,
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
const SHADOW = '0 16.5px 36px rgba(0, 0, 0, 0.08), 0 26.4px 55.9px rgba(0, 0, 0, 0.08)'
const TINT = 0.85
/** Dark glass: its own tint colour and cover, a white line just inside the rim and a faint black outline on the very edge. */
const DARK = { tintColor: '#282828', tint: 0.62, borderColor: '#ffffff', borderAlpha: 0.45, outlineColor: '#000000', outlineAlpha: 0.17 }
const BLUR = 3

const fallback: Record<GlassMaterial, string> = {
  clear:
    'border border-transparent bg-white/(--glass-card-tint) text-neutral-900 backdrop-blur-(--glass-card-blur) backdrop-saturate-150 dark:border-white/45 dark:bg-[#282828]/(--glass-card-tint-dark) dark:text-white data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900',
  tinted: '',
}

export const GlassCard = defineComponent({
  name: 'GlassCard',
  inheritAttrs: false,
  props: {
    material: { type: String as PropType<GlassMaterial>, default: 'clear' },
    tint: { type: Number, default: undefined },
    blur: { type: Number, default: BLUR },
    live: { type: Boolean, default: false },
    optics: { type: Object as PropType<GlassOptics>, default: undefined },
  },
  setup(props, { attrs, slots }) {
    const glass = computed<GlassOptics>(() => ({
      ...CARD_OPTICS,
      ...props.optics,
      dark: {
        tintColor: DARK.tintColor,
        tint: props.tint ?? DARK.tint,
        borderColor: props.optics?.borderColor ?? DARK.borderColor,
        borderAlpha: props.optics?.borderAlpha ?? DARK.borderAlpha,
        outlineColor: props.optics?.outlineColor ?? DARK.outlineColor,
        outlineAlpha: props.optics?.outlineAlpha ?? DARK.outlineAlpha,
        ...props.optics?.dark,
      },
    }))

    return () => {
      const { className, style, rest } = splitAttrs(attrs)
      const corners = /(^|\s)!?rounded-/.test(className) ? '' : 'rounded-[28px]'
      const look = {
        '--glass-card-tint': `${Math.min(1, Math.max(0, props.tint ?? TINT)) * 100}%`,
        '--glass-card-tint-dark': `${Math.min(1, Math.max(0, props.tint ?? DARK.tint)) * 100}%`,
        '--glass-card-blur': `${Math.max(0, props.blur)}px`,
      } as CSSProperties

      return h(
        'div',
        {
          ...rest,
          'data-glass-host': '',
          class: `${corners} ${fallback[props.material]} ${className}`.trim(),
          style: [look, style],
        },
        [
          // The glass layer must be the host's first child.
          h(GlassLayer, {
            material: props.material,
            tint: props.tint ?? TINT,
            blur: props.blur,
            live: props.live,
            swell: false,
            optics: glass.value,
          }),
          // The drop shadow, under the glass: an outer box-shadow never paints inside its own box.
          h('span', {
            'aria-hidden': 'true',
            class: 'pointer-events-none absolute inset-0 rounded-[inherit]',
            style: { zIndex: -2, boxShadow: SHADOW },
          }),
          slots.default?.(),
        ],
      )
    }
  },
})

export default GlassCard
