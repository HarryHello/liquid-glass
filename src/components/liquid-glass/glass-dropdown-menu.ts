// GlassDropdownMenu — a menu of actions that is one body of liquid glass with the control that
// opens it: the list swells out of the control, holds on by a neck that thins and snaps, and
// closes by the same motion played backwards (GlassPopup, `glass-popup.ts`).
//
// UI SDK owns the behaviour (keyboard, typeahead, focus, the top layer, positioning, ARIA); the
// kit's engine owns the material. Needs @ui-sdk/core and @ui-sdk/vue.
// Without WebGL2 it is a plain frosted list.

import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  type MenuActionDetails,
  type MenuCheckedChangeDetails,
  type MenuContentProps,
  type MenuItemProps,
  type MenuOptions,
  type MenuTriggerProps,
} from '@ui-sdk/vue/menu'
import { cloneVNode, defineComponent, h, inject, provide, type CSSProperties, type InjectionKey, type PropType } from 'vue'

import type { GlassTempo } from './engine'
import { GlassPopupAnchor, GlassPopupKey, GlassPopupSurface, OVER_CENTER, OVER_EDGE, spellLabel, useGlassPopup } from './glass-popup'
import { composeHandlers, flattenVNodes, splitAttrs } from './vue-utils'

export type GlassDropdownMenuProps = MenuOptions & {
  over?: 'center' | 'edge'
  from?: 'top' | 'bottom'
  tempo?: GlassTempo
}

const OverKey: InjectionKey<() => 'center' | 'edge' | undefined> = Symbol('GlassDropdownMenuOver')

export type GlassDropdownMenuTriggerProps = Omit<MenuTriggerProps, 'render'> & {
  asChild?: boolean
  class?: string
}

export type GlassDropdownMenuContentProps = Omit<MenuContentProps, 'render'> & { class?: string }
export type GlassDropdownMenuItemProps = Omit<MenuItemProps, 'render'> & { class?: string }

export const GlassDropdownMenu = defineComponent({
  name: 'GlassDropdownMenu',
  props: {
    open: { type: Boolean, default: undefined },
    modelValue: { type: Boolean, default: undefined },
    defaultOpen: { type: Boolean, default: undefined },
    loop: { type: Boolean, default: undefined },
    delay: { type: Number, default: undefined },
    modal: { type: [Boolean, String] as PropType<MenuOptions['modal']>, default: undefined },
    presentation: { type: String as PropType<MenuOptions['presentation']>, default: undefined },
    controller: { type: Object as PropType<MenuOptions['controller']>, default: undefined },
    dismissible: { type: Boolean, default: undefined },
    pendingAnnouncement: { type: String, default: undefined },
    debug: { type: Boolean, default: undefined },
    container: { type: [Object, String] as PropType<MenuOptions['container']> },
    onAction: { type: [Function, Array] as PropType<((value: string, details: MenuActionDetails) => unknown) | ((value: string, details: MenuActionDetails) => unknown)[]> },
    over: { type: String as PropType<'center' | 'edge'>, default: undefined },
    from: { type: String as PropType<'top' | 'bottom'>, default: 'top' },
    tempo: { type: String as PropType<GlassTempo>, default: undefined },
  },
  emits: ['update:open', 'update:modelValue', 'openChange', 'openChangeComplete', 'dismissAttempt', 'payloadChange', 'checkedChange', 'valueChange'],
  setup(props, { emit, slots }) {
    const popup = useGlassPopup({
      opening: props.over ? 'morph' : 'stretch',
      from: props.from,
      tempo: () => props.tempo,
    })
    provide(OverKey, () => props.over)
    provide(GlassPopupKey, popup)

    return () => {
      const { over: _o, from: _f, tempo: _t, onAction, open, modelValue, ...options } = props
      const resolvedOpen = open !== undefined ? open : modelValue
      const composedAction = composeHandlers<(value: string, details: MenuActionDetails) => unknown>(onAction)
      return h(
        Menu,
        {
          ...options,
          ...(resolvedOpen !== undefined ? { open: resolvedOpen } : {}),
          ...(composedAction ? { onAction: composedAction } : {}),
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
          onCheckedChange: (checked: boolean, details: MenuCheckedChangeDetails) => emit('checkedChange', checked, details),
          onValueChange: (v: string, d: unknown) => emit('valueChange', v, d),
        },
        () => slots.default?.(),
      )
    }
  },
})

export const GlassDropdownMenuTrigger = defineComponent({
  name: 'GlassDropdownMenuTrigger',
  inheritAttrs: false,
  props: {
    asChild: { type: Boolean, default: false },
    disabled: { type: Boolean, default: undefined },
    focusableWhenDisabled: { type: Boolean, default: undefined },
    payload: { type: null as unknown as PropType<unknown>, default: undefined },
    shortcut: { type: String, default: undefined },
    controller: { type: Object as PropType<MenuTriggerProps['controller']>, default: undefined },
  },
  setup(props, { attrs, slots }) {
    const popup = inject(GlassPopupKey, null)
    const getOver = inject(OverKey, () => undefined)

    return () => {
      const { className, style, rest } = splitAttrs(attrs)
      const triggerProps = {
        ...rest,
        ...(props.disabled !== undefined ? { disabled: props.disabled } : {}),
        ...(props.focusableWhenDisabled !== undefined ? { focusableWhenDisabled: props.focusableWhenDisabled } : {}),
        ...(props.payload !== undefined ? { payload: props.payload } : {}),
        ...(props.shortcut !== undefined ? { shortcut: props.shortcut } : {}),
        ...(props.controller !== undefined ? { controller: props.controller } : {}),
      }
      if (props.asChild || !popup) {
        const only = flattenVNodes(slots.default?.())[0]
        if (!only) return null
        return h(MenuTrigger, triggerProps, {
          render: ({ props: p }: { props: Record<string, unknown> }) => cloneVNode(only, p),
        })
      }
      const over = getOver()
      const slotNodes = flattenVNodes(slots.default?.(), { keepWhitespaceText: true })
      return h(
        MenuTrigger,
        {
          ...triggerProps,
          'data-glass-host': '',
          class: `inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border border-black/10 bg-white/60 px-5 text-sm font-semibold whitespace-nowrap text-neutral-900 outline-none select-none focus-visible:ring-2 focus-visible:ring-[#3291FF] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/15 dark:bg-white/10 dark:text-white data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900 [&_svg]:size-4 [&_svg]:shrink-0 ${className}`.trim(),
          style,
        },
        () => [
          h(GlassPopupAnchor, { popup }),
          h('span', { class: 'inline-flex items-center gap-[inherit]' }, over ? spellLabel(slotNodes) : slotNodes),
        ],
      )
    }
  },
})

export const GlassDropdownMenuContent = defineComponent({
  name: 'GlassDropdownMenuContent',
  inheritAttrs: false,
  props: {
    side: { type: String as PropType<MenuContentProps['side']>, default: undefined },
    align: { type: String as PropType<MenuContentProps['align']>, default: 'center' },
    sideOffset: { type: Number, default: undefined },
    alignOffset: { type: Number, default: undefined },
    collisionPadding: { type: Number, default: undefined },
    arrowPadding: { type: Number, default: undefined },
    anchor: { type: null as unknown as PropType<MenuContentProps['anchor']>, default: undefined },
    finalFocus: { type: null as unknown as PropType<MenuContentProps['finalFocus']>, default: undefined },
    keepMounted: { type: Boolean, default: undefined },
  },
  setup(props, { attrs, slots }) {
    const popup = inject(GlassPopupKey, null)
    const getOver = inject(OverKey, () => undefined)

    return () => {
      const { className, style, rest } = splitAttrs(attrs)
      const over = getOver()
      const centered = over === 'center'
      const slotNodes = flattenVNodes(slots.default?.(), { keepWhitespaceText: true })

      return h(
        MenuContent,
        {
          ...rest,
          ...(props.alignOffset !== undefined ? { alignOffset: props.alignOffset } : {}),
          ...(props.collisionPadding !== undefined ? { collisionPadding: props.collisionPadding } : {}),
          ...(props.arrowPadding !== undefined ? { arrowPadding: props.arrowPadding } : {}),
          ...(props.anchor !== undefined ? { anchor: props.anchor } : {}),
          ...(props.finalFocus !== undefined ? { finalFocus: props.finalFocus } : {}),
          ...(props.keepMounted !== undefined ? { keepMounted: props.keepMounted } : {}),
          'data-glass-popup': '',
          'data-glass-skip': '',
          sideOffset: props.sideOffset ?? (over ? 0 : 12),
          align: props.align,
          ...(centered ? { side: 'bottom' as const } : props.side !== undefined ? { side: props.side } : {}),
          class: `group/glass min-w-44 rounded-3xl p-1.5 text-[15px] text-neutral-900 outline-none data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900 ${over && props.sideOffset === undefined ? (centered ? OVER_CENTER : OVER_EDGE) : ''} ${className}`.trim(),
          style,
        },
        () => [
          popup ? h(GlassPopupSurface, { popup }) : null,
          h(
            'div',
            { 'data-glass-list': '', class: 'flex flex-col' },
            slotNodes.map((child, i) => cloneVNode(child, { style: [{ '--glass-i': i } as CSSProperties, child.props?.style] })),
          ),
        ],
      )
    }
  },
})

export const GlassDropdownMenuItem = defineComponent({
  name: 'GlassDropdownMenuItem',
  inheritAttrs: false,
  props: {
    value: { type: String, default: undefined },
    label: { type: String, default: undefined },
    disabled: { type: Boolean, default: undefined },
    shortcut: { type: String, default: undefined },
    closeOnSelect: { type: Boolean, default: undefined },
    destructive: { type: Boolean, default: undefined },
    onSelect: { type: [Function, Array] as PropType<unknown>, default: undefined },
  },
  setup(props, { attrs, slots }) {
    return () => {
      const { className, style, rest } = splitAttrs(attrs)
      const { onSelect: attrSelect, ...restClean } = rest
      const onSelect = composeHandlers<(event: Event) => unknown>(props.onSelect, attrSelect)
      return h(
        MenuItem,
        {
          ...restClean,
          ...(props.value !== undefined ? { value: props.value } : {}),
          ...(props.label !== undefined ? { label: props.label } : {}),
          ...(props.disabled !== undefined ? { disabled: props.disabled } : {}),
          ...(props.shortcut !== undefined ? { shortcut: props.shortcut } : {}),
          ...(props.closeOnSelect !== undefined ? { closeOnSelect: props.closeOnSelect } : {}),
          ...(props.destructive !== undefined ? { destructive: props.destructive } : {}),
          ...(onSelect ? { onSelect } : {}),
          class: `relative flex h-10 cursor-pointer items-center gap-2.5 rounded-2xl px-3.5 font-medium whitespace-nowrap outline-none select-none data-[disabled]:cursor-not-allowed data-[highlighted]:bg-current/10 data-[destructive]:text-red-600 group-data-[glass-tone=dark]/glass:data-[destructive]:text-red-400 [&_svg]:size-4 [&_svg]:shrink-0 ${className}`.trim(),
          style,
        },
        () => slots.default?.(),
      )
    }
  },
})

export const GlassDropdownMenuSeparator = defineComponent({
  name: 'GlassDropdownMenuSeparator',
  inheritAttrs: false,
  setup(_, { attrs }) {
    return () => {
      const { className, style, rest } = splitAttrs(attrs)
      return h(MenuSeparator, {
        ...rest,
        'data-glass-item': '',
        style,
        class: `mx-3.5 my-1 h-px shrink-0 bg-current/15 ${className}`.trim(),
      })
    }
  },
})

export default GlassDropdownMenu
