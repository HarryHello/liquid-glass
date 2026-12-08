// GlassButton — a button made of liquid glass. It swells under the pointer and grows when pressed.
// A pointer that holds it and drags away pulls it after itself, stretched like gel (`pull={false}`
// keeps it in its place).
//
//   <GlassButton>Get started</GlassButton>                                            // clear glass
//   <GlassButton material="tinted" class="bg-blue-500 text-white">Save</GlassButton>
//   <GlassButton as-child><a href="/docs">Read the docs</a></GlassButton>            // any element
//
// Clear glass bends the page behind it. Tinted glass takes its colour from the button's
// own CSS background, so you colour it with a normal class. With `asChild` the glass goes
// on your own element (a router link, an <a>) instead of a <button>.
//
// A label or an icon that changes (Save → Saved) comes in out of a blur, letter by letter for
// plain text: that is GlassSwap of glass-layer.ts, the same change Action Button makes.
//
// The button itself is UI SDK's: return a Promise from `onClick` / `@click` and it stays pending
// (no second press, announced to screen readers) until it settles. Needs @ui-sdk/core
// and @ui-sdk/vue. COPY VERBATIM. MIT.

import { Button, type ButtonActionDetails } from '@ui-sdk/vue/button'
import { defineComponent, h, mergeProps, type PropType, type VNode } from 'vue'

import type { GlassTempo } from './engine'
import { GlassLayer, GlassSwap, type GlassMaterial } from './glass-layer'
import { composeHandlers, flattenVNodes, normalizeClass, splitAttrs } from './vue-utils'

export type GlassButtonSize = 'sm' | 'md' | 'lg' | 'xl'

export type GlassButtonProps = {
  /** Glass look. Default `clear`. */
  material?: GlassMaterial
  size?: GlassButtonSize
  /** An icon element (or use `#icon` slot). */
  icon?: VNode
  iconPosition?: 'start' | 'end'
  /** Clear glass: how much tint covers the backdrop (0–1). */
  tint?: number
  /** Hold and drag: the button follows the pointer a little way, stretches along the pull and swings back when let go. Default `true`. */
  pull?: boolean
  /** Render the glass on the single child element (e.g. a router `<RouterLink>`) instead of a `<button>`. */
  asChild?: boolean
  /** `quick`: a label or an icon that changes comes in over 250 ms instead of about 400 (Emil Kowalski's timings). Default: the page's tempo (`setGlassTempo`), else `default`. */
  tempo?: GlassTempo
  disabled?: boolean
  focusableWhenDisabled?: boolean
  type?: 'button' | 'submit' | 'reset'
  pendingAnnouncement?: string
  onClick?: (event: MouseEvent, details: ButtonActionDetails) => unknown
  class?: string
}

const sizes: Record<GlassButtonSize, string> = {
  sm: 'h-8 gap-1.5 px-4 text-[13px] [&_svg]:size-3.5',
  md: 'h-10 gap-2 px-5 text-sm [&_svg]:size-4',
  lg: 'h-12 gap-2 px-6 text-[15px] [&_svg]:size-[18px]',
  xl: 'h-16 gap-2.5 px-8 text-lg [&_svg]:size-5',
}

// The look before the glass draws (first paint, and the permanent look without WebGL2).
const fallback: Record<GlassMaterial, string> = {
  clear:
    'border border-black/10 bg-white/60 text-neutral-900 shadow-sm backdrop-blur-md dark:border-white/15 dark:bg-white/10 dark:text-white data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900',
  tinted: '',
}

export const GlassButton = defineComponent({
  name: 'GlassButton',
  inheritAttrs: false,
  props: {
    material: { type: String as PropType<GlassMaterial>, default: 'clear' },
    size: { type: String as PropType<GlassButtonSize>, default: 'md' },
    icon: { type: Object as PropType<VNode>, default: undefined },
    iconPosition: { type: String as PropType<'start' | 'end'>, default: 'end' },
    tint: { type: Number, default: undefined },
    pull: { type: Boolean, default: true },
    asChild: { type: Boolean, default: false },
    tempo: { type: String as PropType<GlassTempo>, default: undefined },
    disabled: { type: Boolean, default: undefined },
    focusableWhenDisabled: { type: Boolean, default: undefined },
    type: { type: String as PropType<'button' | 'submit' | 'reset'>, default: 'button' },
    pendingAnnouncement: { type: String, default: undefined },
    onClick: { type: [Function, Array] as PropType<((event: MouseEvent, details: ButtonActionDetails) => unknown) | ((event: MouseEvent, details: ButtonActionDetails) => unknown)[]> },
  },
  setup(props, { attrs, slots }) {
    const buildContent = (label: unknown) => {
      const iconNode = slots.icon ? slots.icon() : props.icon
      return [
        // The glass layer must be the host's first child.
        h(GlassLayer, { material: props.material, tint: props.tint, pull: props.pull }),
        iconNode && props.iconPosition === 'start' ? h(GlassSwap, null, () => iconNode) : null,
        h(GlassSwap, null, () => label as VNode[]),
        iconNode && props.iconPosition === 'end' ? h(GlassSwap, null, () => iconNode) : null,
      ]
    }

    return () => {
      const { className, style, rest } = splitAttrs(attrs)
      const slotNodes = flattenVNodes(slots.default?.(), { keepWhitespaceText: true })

      if (props.asChild) {
        const only = flattenVNodes(slots.default?.())[0]
        if (!only) return null
        const childClass = normalizeClass(only.props?.class)
        const own = `${childClass} ${className}`
        const corners = /(^|\s)!?rounded-/.test(own) ? '' : 'rounded-full'
        const classes = `inline-flex shrink-0 cursor-pointer items-center justify-center ${corners} font-semibold whitespace-nowrap select-none outline-none focus-visible:ring-2 focus-visible:ring-[#3291FF] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 aria-disabled:opacity-40 [&_svg]:shrink-0 ${sizes[props.size]} ${fallback[props.material]}`
        const childChildren = typeof only.children === 'object' && only.children && 'default' in only.children
          ? (only.children as { default?: () => VNode[] }).default?.()
          : only.children
        const onClick = composeHandlers<(event: MouseEvent, details: ButtonActionDetails) => unknown>(only.props?.onClick, props.onClick, rest.onClick)
        const { onClick: _ignored, ...restNoClick } = rest
        const merged = mergeProps(only.props ?? {}, {
          ...restNoClick,
          ...(onClick ? { onClick } : {}),
          ...(props.disabled !== undefined ? { disabled: props.disabled } : {}),
          'data-glass-host': '',
          'data-glass-tempo': props.tempo,
          class: `${classes} ${className}`.trim(),
          style,
        })
        const content = buildContent(childChildren)
        return h(
          only.type as string,
          merged,
          typeof only.type === 'string' ? content : { default: () => content },
        )
      }

      const corners = /(^|\s)!?rounded-/.test(className) ? '' : 'rounded-full'
      const classes = `inline-flex shrink-0 cursor-pointer items-center justify-center ${corners} font-semibold whitespace-nowrap select-none outline-none focus-visible:ring-2 focus-visible:ring-[#3291FF] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 aria-disabled:opacity-40 [&_svg]:shrink-0 ${sizes[props.size]} ${fallback[props.material]}`
      const { onClick: attrOnClick, ...restNoClick } = rest
      const onClick = composeHandlers<(event: MouseEvent, details: ButtonActionDetails) => unknown>(props.onClick, attrOnClick)

      return h(
        Button,
        {
          ...restNoClick,
          ...(onClick ? { onClick } : {}),
          ...(props.disabled !== undefined ? { disabled: props.disabled } : {}),
          ...(props.focusableWhenDisabled !== undefined ? { focusableWhenDisabled: props.focusableWhenDisabled } : {}),
          ...(props.pendingAnnouncement !== undefined ? { pendingAnnouncement: props.pendingAnnouncement } : {}),
          type: props.type,
          'data-glass-host': '',
          'data-glass-tempo': props.tempo,
          class: `${classes} ${className}`.trim(),
          style,
        },
        () => buildContent(slotNodes),
      )
    }
  },
})

export default GlassButton
