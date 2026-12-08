// GlassPopover — a small surface its button unfolds into, right where the button is.
//
// UI SDK owns the behaviour (the top layer, positioning, focus, Escape, the outside press, ARIA);
// the kit's engine owns the material. Needs @ui-sdk/core and @ui-sdk/vue.
// Without WebGL2 it is a plain frosted panel.

import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
  type PopoverContentProps,
  type PopoverOptions,
  type PopoverTriggerProps,
} from '@ui-sdk/vue/popover'
import { defineComponent, h, inject, provide, type PropType } from 'vue'

import type { GlassTempo } from './engine'
import { GlassPopupAnchor, GlassPopupKey, GlassPopupSurface, OVER_CENTER, OVER_EDGE, spellLabel, useGlassPopup } from './glass-popup'
import { flattenVNodes, splitAttrs } from './vue-utils'

export type GlassPopoverProps = PopoverOptions & {
  from?: 'top' | 'bottom'
  tempo?: GlassTempo
}

export type GlassPopoverTriggerProps = Omit<PopoverTriggerProps, 'render'> & { class?: string }
export type GlassPopoverContentProps = Omit<PopoverContentProps, 'render' | 'side' | 'inline'> & {
  class?: string
  over?: 'center' | 'edge'
  side?: 'top' | 'bottom'
}
export type GlassPopoverCloseProps = {
  variant?: 'quiet' | 'solid'
  class?: string
}

const OVER = {
  center: OVER_CENTER,
  edge: OVER_EDGE,
}

export const GlassPopover = defineComponent({
  name: 'GlassPopover',
  props: {
    open: { type: Boolean, default: undefined },
    modelValue: { type: Boolean, default: undefined },
    defaultOpen: { type: Boolean, default: undefined },
    modal: { type: [Boolean, String] as PropType<PopoverOptions['modal']>, default: undefined },
    openOnHover: { type: Boolean, default: undefined },
    delay: { type: Number, default: undefined },
    closeDelay: { type: Number, default: undefined },
    presentation: { type: String as PropType<PopoverOptions['presentation']>, default: undefined },
    controller: { type: Object as PropType<PopoverOptions['controller']>, default: undefined },
    dismissible: { type: Boolean, default: undefined },
    debug: { type: Boolean, default: undefined },
    container: { type: [Object, String] as PropType<unknown>, default: undefined },
    from: { type: String as PropType<'top' | 'bottom'>, default: 'bottom' },
    tempo: { type: String as PropType<GlassTempo>, default: undefined },
  },
  emits: ['update:open', 'update:modelValue', 'openChange', 'openChangeComplete', 'dismissAttempt', 'payloadChange'],
  setup(props, { emit, slots }) {
    const popup = useGlassPopup({ opening: 'morph', from: props.from, tempo: () => props.tempo })
    provide(GlassPopupKey, popup)

    return () => {
      const { from: _f, tempo: _t, open, modelValue, ...options } = props
      const resolvedOpen = open !== undefined ? open : modelValue
      return h(
        Popover,
        {
          ...options,
          ...(resolvedOpen !== undefined ? { open: resolvedOpen } : {}),
          onOpenChange: (next: boolean, d: unknown) => {
            emit('openChange', next, d)
            if (!(d as { canceled?: boolean })?.canceled) {
              emit('update:open', next)
              emit('update:modelValue', next)
            }
          },
          onOpenChangeComplete: (next: boolean) => emit('openChangeComplete', next),
          onDismissAttempt: (d: unknown) => emit('dismissAttempt', d),
          onPayloadChange: (p: unknown, d: unknown) => emit('payloadChange', p, d),
        },
        () => slots.default?.(),
      )
    }
  },
})

export const GlassPopoverTrigger = defineComponent({
  name: 'GlassPopoverTrigger',
  inheritAttrs: false,
  props: {
    disabled: { type: Boolean, default: undefined },
    focusableWhenDisabled: { type: Boolean, default: undefined },
    payload: { type: null as unknown as PropType<unknown>, default: undefined },
    shortcut: { type: String, default: undefined },
    controller: { type: Object as PropType<PopoverTriggerProps['controller']>, default: undefined },
  },
  setup(props, { attrs, slots }) {
    const popup = inject(GlassPopupKey, null)

    return () => {
      const { className, style, rest } = splitAttrs(attrs)
      const slotNodes = flattenVNodes(slots.default?.(), { keepWhitespaceText: true })
      return h(
        PopoverTrigger,
        {
          ...rest,
          ...(props.disabled !== undefined ? { disabled: props.disabled } : {}),
          ...(props.focusableWhenDisabled !== undefined ? { focusableWhenDisabled: props.focusableWhenDisabled } : {}),
          ...(props.payload !== undefined ? { payload: props.payload } : {}),
          ...(props.shortcut !== undefined ? { shortcut: props.shortcut } : {}),
          ...(props.controller !== undefined ? { controller: props.controller } : {}),
          'data-glass-host': '',
          class: `inline-flex h-12 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border border-black/10 bg-white/60 px-5 text-[15px] font-medium whitespace-nowrap text-neutral-900 outline-none select-none focus-visible:ring-2 focus-visible:ring-[#3291FF] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/15 dark:bg-white/10 dark:text-white data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900 [&_svg]:size-4 [&_svg]:shrink-0 ${className}`.trim(),
          style,
        },
        () => [
          popup ? h(GlassPopupAnchor, { popup }) : null,
          h('span', { class: 'inline-flex items-center gap-[inherit]' }, spellLabel(slotNodes)),
        ],
      )
    }
  },
})

export const GlassPopoverContent = defineComponent({
  name: 'GlassPopoverContent',
  inheritAttrs: false,
  props: {
    over: { type: String as PropType<'center' | 'edge'>, default: 'center' },
    side: { type: String as PropType<'top' | 'bottom'>, default: 'bottom' },
    align: { type: String as PropType<PopoverContentProps['align']>, default: 'center' },
    sideOffset: { type: Number, default: undefined },
    alignOffset: { type: Number, default: undefined },
    collisionPadding: { type: Number, default: undefined },
    arrowPadding: { type: Number, default: undefined },
    anchor: { type: null as unknown as PropType<PopoverContentProps['anchor']>, default: undefined },
    initialFocus: { type: null as unknown as PropType<PopoverContentProps['initialFocus']>, default: undefined },
    finalFocus: { type: null as unknown as PropType<PopoverContentProps['finalFocus']>, default: undefined },
    keepMounted: { type: Boolean, default: undefined },
  },
  setup(props, { attrs, slots }) {
    const popup = inject(GlassPopupKey, null)
    // A group or a menu of your own inside the popover is not this popover's anchor.
    provide(GlassPopupKey, null)

    return () => {
      const { className, style, rest } = splitAttrs(attrs)
      return h(
        PopoverContent,
        {
          ...rest,
          ...(props.alignOffset !== undefined ? { alignOffset: props.alignOffset } : {}),
          ...(props.collisionPadding !== undefined ? { collisionPadding: props.collisionPadding } : {}),
          ...(props.arrowPadding !== undefined ? { arrowPadding: props.arrowPadding } : {}),
          ...(props.anchor !== undefined ? { anchor: props.anchor } : {}),
          ...(props.initialFocus !== undefined ? { initialFocus: props.initialFocus } : {}),
          ...(props.finalFocus !== undefined ? { finalFocus: props.finalFocus } : {}),
          ...(props.keepMounted !== undefined ? { keepMounted: props.keepMounted } : {}),
          'data-glass-popup': '',
          'data-glass-skip': '',
          side: props.over === 'center' ? 'bottom' : props.side,
          align: props.align,
          sideOffset: props.sideOffset ?? 0,
          class: `group/glass w-72 max-w-[calc(100vw-1rem)] rounded-[26px] p-4 text-[15px] text-neutral-900 outline-none data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900 ${props.sideOffset === undefined ? OVER[props.over] : ''} ${className}`.trim(),
          style,
        },
        () => [
          popup ? h(GlassPopupSurface, { popup }) : null,
          h('div', { 'data-glass-list': '', class: 'flex flex-col gap-3' }, slots.default?.()),
        ],
      )
    }
  },
})

export const GlassPopoverTitle = defineComponent({
  name: 'GlassPopoverTitle',
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () => {
      const { className, style, rest } = splitAttrs(attrs)
      return h(
        PopoverTitle,
        { ...rest, class: `px-1 text-base font-semibold tracking-tight ${className}`.trim(), style },
        () => slots.default?.(),
      )
    }
  },
})

export const GlassPopoverDescription = defineComponent({
  name: 'GlassPopoverDescription',
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () => {
      const { className, style, rest } = splitAttrs(attrs)
      return h(
        PopoverDescription,
        { ...rest, class: `-mt-2 px-1 text-sm leading-relaxed opacity-70 ${className}`.trim(), style },
        () => slots.default?.(),
      )
    }
  },
})

export const GlassPopoverClose = defineComponent({
  name: 'GlassPopoverClose',
  inheritAttrs: false,
  props: {
    variant: { type: String as PropType<'quiet' | 'solid'>, default: 'quiet' },
  },
  setup(props, { attrs, slots }) {
    return () => {
      const { className, style, rest } = splitAttrs(attrs)
      const look =
        props.variant === 'solid'
          ? 'bg-neutral-900 text-white hover:bg-neutral-800 group-data-[glass-tone=dark]/glass:bg-white group-data-[glass-tone=dark]/glass:text-neutral-900 group-data-[glass-tone=dark]/glass:hover:bg-neutral-200'
          : 'bg-current/10 hover:bg-current/15'
      return h(
        PopoverClose,
        {
          ...rest,
          'data-glass-pick': '',
          class: `inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold whitespace-nowrap outline-none transition-[background-color,scale] duration-150 select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3291FF] active:scale-[0.97] motion-reduce:active:scale-100 [&_svg]:size-4 [&_svg]:shrink-0 ${look} ${className}`.trim(),
          style,
        },
        () => slots.default?.(),
      )
    }
  },
})

export default GlassPopover
