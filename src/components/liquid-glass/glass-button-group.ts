// GlassButtonGroup — related actions in one body of liquid glass. The buttons share a single
// lens: point at any of them and the whole body swells, press one and it grows.
//
// The group is a toolbar: one tab stop for all of it, the arrow keys (Home and End too) move
// between its items, and a group nested in it is a `group` of the same toolbar. UI SDK owns
// that (the roving focus, disabled items that stay reachable, ARIA); the kit's engine owns the
// glass. Needs @ui-sdk/core and @ui-sdk/vue. COPY VERBATIM. MIT.

import { Toolbar, ToolbarButton, ToolbarGroup, ToolbarSeparator } from '@ui-sdk/vue/toolbar'
import {
  cloneVNode,
  computed,
  defineComponent,
  h,
  inject,
  onBeforeUnmount,
  provide,
  ref,
  type InjectionKey,
  type PropType,
} from 'vue'

import type { GlassTempo } from './engine'
import { GLASS_REVEAL, GlassLayer, GlassReveal, GlassSwap, followGlass, type GlassMaterial } from './glass-layer'
import { GlassPopupAnchor, GlassPopupKey } from './glass-popup'
import { composeHandlers, flattenVNodes, normalizeClass, splitAttrs } from './vue-utils'

export type GlassButtonGroupSize = 'sm' | 'md' | 'lg'
export type GlassButtonGroupOrientation = 'horizontal' | 'vertical'

export type GlassButtonGroupProps = {
  orientation?: GlassButtonGroupOrientation
  size?: GlassButtonGroupSize
  material?: GlassMaterial
  tint?: number
  disabled?: boolean
  loop?: boolean
  tempo?: GlassTempo
  class?: string
}

export type GlassButtonGroupItemProps = {
  asChild?: boolean
  reveal?: string
  type?: 'button' | 'submit' | 'reset'
  disabled?: boolean
  class?: string
}

type Group = { size: () => GlassButtonGroupSize; vertical: () => boolean }

const GroupKey: InjectionKey<Group> = Symbol('GlassButtonGroup')
const BarKey: InjectionKey<boolean> = Symbol('GlassButtonGroupBar')

const bodies: Record<GlassButtonGroupSize, { pad: string; stacked: string }> = {
  sm: { pad: 'p-0.5', stacked: 'rounded-[16px]' },
  md: { pad: 'p-1', stacked: 'rounded-[20px]' },
  lg: { pad: 'p-1', stacked: 'rounded-[24px]' },
}
const rules: Record<GlassButtonGroupSize, string> = { sm: 'h-3.5', md: 'h-4', lg: 'h-5' }
const items: Record<GlassButtonGroupSize, string> = {
  sm: 'h-7 min-w-7 gap-1.5 px-3 text-[13px] [&_svg]:size-3.5',
  md: 'h-8 min-w-8 gap-2 px-3.5 text-sm [&_svg]:size-4',
  lg: 'h-10 min-w-10 gap-2 px-4.5 text-[15px] [&_svg]:size-[18px]',
}
const pads: Record<GlassButtonGroupSize, number> = { sm: 12, md: 14, lg: 18 }
const gaps: Record<GlassButtonGroupSize, number> = { sm: 6, md: 8, lg: 8 }
const TOUCH_HOLD = 1200
const STACKED = { shadowOffset: 0.35, shadowSoftness: 0.35 }
const WHITE = 'bg-white text-neutral-900'

const fallback: Record<GlassMaterial, string> = {
  clear:
    'border border-black/10 bg-white/60 text-neutral-900 shadow-sm backdrop-blur-md dark:border-white/15 dark:bg-white/10 dark:text-white data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900',
  tinted: '',
}

const Frame = defineComponent({
  name: 'GlassButtonGroupFrame',
  inheritAttrs: false,
  props: {
    orientation: { type: String as PropType<GlassButtonGroupOrientation>, default: 'horizontal' },
    disabled: { type: Boolean, default: undefined },
    loop: { type: Boolean, default: undefined },
  },
  setup(props, { attrs, slots }) {
    const nested = inject(BarKey, false)
    if (!nested) provide(BarKey, true)

    return () => {
      if (nested) {
        return h(ToolbarGroup, { ...attrs, disabled: props.disabled }, () => slots.default?.())
      }
      return h(
        Toolbar,
        {
          ...attrs,
          orientation: props.orientation,
          disabled: props.disabled,
          loop: props.loop,
        },
        () => slots.default?.(),
      )
    }
  },
})

export const GlassButtonGroup = defineComponent({
  name: 'GlassButtonGroup',
  inheritAttrs: false,
  props: {
    orientation: { type: String as PropType<GlassButtonGroupOrientation>, default: 'horizontal' },
    size: { type: String as PropType<GlassButtonGroupSize>, default: 'md' },
    material: { type: String as PropType<GlassMaterial>, default: 'tinted' },
    tint: { type: Number, default: undefined },
    disabled: { type: Boolean, default: undefined },
    loop: { type: Boolean, default: undefined },
    tempo: { type: String as PropType<GlassTempo>, default: undefined },
  },
  setup(props, { attrs, slots }) {
    const popup = inject(GlassPopupKey, null)
    const vertical = computed(() => props.orientation === 'vertical')
    provide(GroupKey, { size: () => props.size, vertical: () => vertical.value })

    return () => {
      const { className, style, rest } = splitAttrs(attrs)
      const slotNodes = flattenVNodes(slots.default?.(), { keepWhitespaceText: true })
      const hasNestedGroup = slotNodes.some((child) => child.type === GlassButtonGroup)

      if (hasNestedGroup) {
        return h(
          Frame,
          {
            ...rest,
            orientation: props.orientation,
            disabled: props.disabled,
            loop: props.loop,
            'data-glass-tempo': props.tempo,
            class: `inline-flex shrink-0 gap-2 ${vertical.value ? 'flex-col items-stretch' : 'items-center'} ${className}`.trim(),
            style,
          },
          () => slotNodes,
        )
      }

      const white = props.material === 'tinted' && !/(^|\s)!?bg-/.test(className) ? WHITE : ''
      const corners = /(^|\s)!?rounded-/.test(className) ? '' : vertical.value ? bodies[props.size].stacked : 'rounded-full'

      return h(
        Frame,
        {
          ...rest,
          orientation: props.orientation,
          disabled: props.disabled,
          loop: props.loop,
          'data-glass-host': '',
          'data-glass-tempo': props.tempo,
          'data-glass-fill': popup && props.material === 'tinted' ? '' : undefined,
          class: `inline-flex shrink-0 ${vertical.value ? 'flex-col items-stretch' : 'items-center'} ${corners} ${bodies[props.size].pad} font-semibold whitespace-nowrap select-none ${fallback[props.material]} ${white} ${className}`.trim(),
          style,
        },
        () => [
          // The glass layer must be the host's first child.
          popup
            ? h(GlassPopupAnchor, { popup })
            : h(GlassLayer, {
                material: props.material,
                tint: props.tint,
                optics: vertical.value ? STACKED : undefined,
              }),
          ...slotNodes,
        ],
      )
    }
  },
})

export const GlassButtonGroupItem = defineComponent({
  name: 'GlassButtonGroupItem',
  inheritAttrs: false,
  props: {
    asChild: { type: Boolean, default: false },
    reveal: { type: String, default: undefined },
    type: { type: String as PropType<'button' | 'submit' | 'reset'>, default: 'button' },
    disabled: { type: Boolean, default: undefined },
  },
  setup(props, { attrs, slots }) {
    const group = inject(GroupKey, { size: () => 'md' as GlassButtonGroupSize, vertical: () => false })
    const bar = inject(BarKey, false)
    const open = ref(false)
    let closingTimer = 0
    onBeforeUnmount(() => window.clearTimeout(closingTimer))

    const turn = (el: Element, next: boolean, after = 0) => {
      window.clearTimeout(closingTimer)
      const go = () => {
        open.value = next
        followGlass(el.closest('[role="toolbar"]') ?? el.closest('[data-glass-host]') ?? el)
      }
      if (after) closingTimer = window.setTimeout(go, after)
      else go()
    }

    return () => {
      const size = group.size()
      const classes = `inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full ${items[size]} outline-none focus-visible:ring-2 focus-visible:ring-[#3291FF] disabled:pointer-events-none disabled:opacity-40 aria-disabled:pointer-events-none aria-disabled:opacity-40 [&_svg]:shrink-0`
      const { className, style, rest } = splitAttrs(attrs)
      const opening = props.reveal !== undefined && !props.asChild
      const shape = opening ? `transition-[padding] ${GLASS_REVEAL}` : ''

      const {
        onPointerenter,
        onPointerleave,
        onFocus,
        onBlur,
        ...plain
      } = rest

      const reachProps: Record<string, unknown> = opening
        ? {
            'aria-label': props.reveal,
            ...plain,
            style: [
              style,
              {
                '--glass-gap': `${gaps[size]}px`,
                paddingInline: `calc(${pads[size]}px * max(var(--glass-open, 0), ${open.value ? 1 : 0}))`,
              },
            ],
            onPointerenter: composeHandlers(onPointerenter, (event: PointerEvent) => turn(event.currentTarget as Element, true)),
            onPointerleave: composeHandlers(onPointerleave, (event: PointerEvent) =>
              turn(event.currentTarget as Element, false, event.pointerType === 'touch' ? TOUCH_HOLD : 0),
            ),
            onFocus: composeHandlers(onFocus, (event: FocusEvent) => {
              const target = event.currentTarget as Element
              if (target.matches(':focus-visible')) turn(target, true)
            }),
            onBlur: composeHandlers(onBlur, (event: FocusEvent) => turn(event.currentTarget as Element, false)),
          }
        : { ...rest, style }

      const slotNodes = flattenVNodes(slots.default?.(), { keepWhitespaceText: true })
      const face = () =>
        opening
          ? h(GlassReveal, { word: props.reveal, shown: open.value, keep: true }, () => slotNodes)
          : h(GlassSwap, null, () => slotNodes)

      if (bar) {
        if (props.asChild) {
          const only = flattenVNodes(slots.default?.())[0]
          if (!only) return null
          return h(
            ToolbarButton,
            {
              ...rest,
              ...(props.disabled !== undefined ? { disabled: props.disabled } : {}),
              type: props.type,
              class: `${classes} ${className}`.trim(),
              style,
            },
            {
              render: ({ props: p }: { props: Record<string, unknown> }) => {
                const childClass = normalizeClass(only.props?.class)
                return cloneVNode(only, {
                  ...p,
                  class: `${classes} ${childClass} ${className}`.trim(),
                })
              },
            },
          )
        }
        return h(
          ToolbarButton,
          {
            ...reachProps,
            ...(props.disabled !== undefined ? { disabled: props.disabled } : {}),
            type: props.type,
            class: `${classes} ${shape} ${className}`.trim(),
          },
          face,
        )
      }

      if (props.asChild) {
        const only = flattenVNodes(slots.default?.())[0]
        if (!only) return null
        const childClass = normalizeClass(only.props?.class)
        return cloneVNode(only, {
          ...rest,
          ...(props.disabled !== undefined ? { disabled: props.disabled } : {}),
          class: `${classes} ${childClass} ${className}`.trim(),
          style,
        })
      }

      return h(
        'button',
        {
          ...reachProps,
          ...(props.disabled !== undefined ? { disabled: props.disabled } : {}),
          type: props.type,
          class: `${classes} ${shape} ${className}`.trim(),
        },
        [face()],
      )
    }
  },
})

export const GlassButtonGroupSeparator = defineComponent({
  name: 'GlassButtonGroupSeparator',
  inheritAttrs: false,
  setup(_, { attrs }) {
    const group = inject(GroupKey, { size: () => 'md' as GlassButtonGroupSize, vertical: () => false })
    const bar = inject(BarKey, false)

    return () => {
      const { className, style, rest } = splitAttrs(attrs)
      const size = group.size()
      const vertical = group.vertical()
      const lineClass = `shrink-0 bg-current opacity-20 ${vertical ? 'mx-2.5 my-0.5 h-px' : `mx-0.5 ${rules[size]} w-px`} ${className}`.trim()

      if (bar) {
        return h(ToolbarSeparator, rest, {
          render: ({ props: p }: { props: Record<string, unknown> }) =>
            h('span', {
              ...p,
              role: 'separator',
              'aria-orientation': vertical ? 'horizontal' : 'vertical',
              class: lineClass,
              style,
            }),
        })
      }

      return h('span', {
        ...rest,
        role: 'separator',
        'aria-orientation': vertical ? 'horizontal' : 'vertical',
        class: lineClass,
        style,
      })
    }
  },
})

export const GlassButtonGroupText = defineComponent({
  name: 'GlassButtonGroupText',
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    const group = inject(GroupKey, { size: () => 'md' as GlassButtonGroupSize, vertical: () => false })

    return () => {
      const { className, style, rest } = splitAttrs(attrs)
      const size = group.size()
      return h(
        'span',
        {
          ...rest,
          class: `inline-flex shrink-0 items-center justify-center ${items[size]} font-medium opacity-70 ${className}`.trim(),
          style,
        },
        slots.default?.(),
      )
    }
  },
})

export default GlassButtonGroup
