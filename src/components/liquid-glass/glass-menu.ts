// GlassMenu — a menu its button grows into. The button's glass is the menu: pressed, its outline
// pours towards where the menu lies (below, above or beside it), the label goes, and the items
// show as the glass opens over them. Closing runs the same path back, and a close turned round
// half way carries on from where it is (GlassPopup with `opening: 'grow'`, `glass-popup.ts`).
//
// UI SDK owns the behaviour (keyboard, typeahead, focus, submenus, the top layer, positioning,
// ARIA); the kit's engine owns the material. Needs @ui-sdk/core and @ui-sdk/vue.
// Without WebGL2 it is a plain frosted list.

import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuItemIndicator,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
  type MenuActionDetails,
  type MenuCheckboxItemProps,
  type MenuCheckedChangeDetails,
  type MenuContentProps,
  type MenuItemProps,
  type MenuOptions,
  type MenuRadioItemProps,
  type MenuSubTriggerProps,
  type MenuTriggerProps,
} from '@ui-sdk/vue/menu'
import { cloneVNode, defineComponent, h, inject, provide, type PropType } from 'vue'

import type { GlassTempo } from './engine'
import { GlassCard } from './glass-card'
import { GlassPopupAnchor, GlassPopupKey, GlassPopupSurface, SURFACE_CARD, useGlassPopup } from './glass-popup'
import { composeHandlers, flattenVNodes, splitAttrs } from './vue-utils'

export type GlassMenuProps = MenuOptions & { tempo?: GlassTempo }
export type GlassMenuTriggerProps = Omit<MenuTriggerProps, 'render'> & { asChild?: boolean; class?: string }
export type GlassMenuContentProps = Omit<MenuContentProps, 'render'> & { class?: string }
export type GlassMenuItemProps = Omit<MenuItemProps, 'render'> & { class?: string }
export type GlassMenuCheckboxItemProps = Omit<MenuCheckboxItemProps, 'render'> & { class?: string }
export type GlassMenuRadioItemProps = Omit<MenuRadioItemProps, 'render'> & { class?: string }
export type GlassMenuSubTriggerProps = Omit<MenuSubTriggerProps, 'render'> & { class?: string }

const ROW =
  'relative flex h-10 cursor-pointer items-center gap-2.5 rounded-2xl px-3.5 font-medium whitespace-nowrap outline-none select-none data-[disabled]:cursor-not-allowed data-[highlighted]:bg-current/10 [&_svg]:size-4 [&_svg]:shrink-0'
const SURFACE = 'min-w-44 rounded-3xl p-1.5 text-[15px] text-neutral-900 outline-none data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900'

const iconAttrs = { 'aria-hidden': 'true', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } as const

export const GlassMenu = defineComponent({
  name: 'GlassMenu',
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
    tempo: { type: String as PropType<GlassTempo>, default: undefined },
  },
  emits: ['update:open', 'update:modelValue', 'openChange', 'openChangeComplete', 'dismissAttempt', 'payloadChange', 'checkedChange', 'valueChange'],
  setup(props, { emit, slots }) {
    const popup = useGlassPopup({ opening: 'grow', tempo: () => props.tempo })
    provide(GlassPopupKey, popup)

    return () => {
      const { tempo: _t, onAction, open, modelValue, ...options } = props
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

export const GlassMenuTrigger = defineComponent({
  name: 'GlassMenuTrigger',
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
      return h(
        MenuTrigger,
        {
          ...triggerProps,
          'data-glass-host': '',
          class: `inline-flex h-12 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border border-black/10 bg-white/60 px-5 text-[15px] font-medium whitespace-nowrap text-neutral-900 outline-none select-none focus-visible:ring-2 focus-visible:ring-[#3291FF] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/15 dark:bg-white/10 dark:text-white data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900 [&_svg]:size-4 [&_svg]:shrink-0 ${className}`.trim(),
          style,
        },
        () => [
          h(GlassPopupAnchor, { popup }),
          h('span', { class: 'inline-flex items-center gap-[inherit]' }, slots.default?.()),
        ],
      )
    }
  },
})

export const GlassMenuContent = defineComponent({
  name: 'GlassMenuContent',
  inheritAttrs: false,
  props: {
    side: { type: String as PropType<MenuContentProps['side']>, default: 'bottom' },
    align: { type: String as PropType<MenuContentProps['align']>, default: 'start' },
    sideOffset: { type: Number, default: 8 },
    alignOffset: { type: Number, default: undefined },
    collisionPadding: { type: Number, default: undefined },
    arrowPadding: { type: Number, default: undefined },
    anchor: { type: null as unknown as PropType<MenuContentProps['anchor']>, default: undefined },
    finalFocus: { type: null as unknown as PropType<MenuContentProps['finalFocus']>, default: undefined },
    keepMounted: { type: Boolean, default: undefined },
  },
  setup(props, { attrs, slots }) {
    const popup = inject(GlassPopupKey, null)
    // A submenu inside is a surface of its own, not this menu's.
    provide(GlassPopupKey, null)

    return () => {
      const { className, style, rest } = splitAttrs(attrs)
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
          side: props.side,
          align: props.align,
          sideOffset: props.sideOffset,
          class: `group/glass ${SURFACE} ${className}`.trim(),
          style,
        },
        () => [
          popup ? h(GlassPopupSurface, { popup }) : null,
          h('div', { 'data-glass-list': '', class: 'flex flex-col' }, slots.default?.()),
        ],
      )
    }
  },
})

export const GlassMenuItem = defineComponent({
  name: 'GlassMenuItem',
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
          class: `${ROW} data-[destructive]:text-red-600 group-data-[glass-tone=dark]/glass:data-[destructive]:text-red-400 ${className}`.trim(),
          style,
        },
        () => slots.default?.(),
      )
    }
  },
})

export const GlassMenuCheckboxItem = defineComponent({
  name: 'GlassMenuCheckboxItem',
  inheritAttrs: false,
  props: {
    value: { type: String, required: true },
    label: { type: String, default: undefined },
    disabled: { type: Boolean, default: undefined },
    checked: { type: Boolean, default: undefined },
    modelValue: { type: Boolean, default: undefined },
    defaultChecked: { type: Boolean, default: undefined },
    closeOnSelect: { type: Boolean, default: undefined },
  },
  emits: ['update:checked', 'update:modelValue', 'checkedChange'],
  setup(props, { attrs, emit, slots }) {
    return () => {
      const { className, style, rest } = splitAttrs(attrs)
      const checked = props.checked !== undefined ? props.checked : props.modelValue
      return h(
        MenuCheckboxItem,
        {
          ...rest,
          value: props.value,
          ...(props.label !== undefined ? { label: props.label } : {}),
          ...(props.disabled !== undefined ? { disabled: props.disabled } : {}),
          ...(checked !== undefined ? { checked } : {}),
          ...(props.defaultChecked !== undefined ? { defaultChecked: props.defaultChecked } : {}),
          ...(props.closeOnSelect !== undefined ? { closeOnSelect: props.closeOnSelect } : {}),
          onCheckedChange: (next: boolean, d: unknown) => {
            emit('checkedChange', next, d)
            if (!(d as { canceled?: boolean })?.canceled) {
              emit('update:checked', next)
              emit('update:modelValue', next)
            }
          },
          'data-glass-item': '',
          class: `${ROW} ${className}`.trim(),
          style,
        },
        () => [
          slots.default?.(),
          h(MenuItemIndicator, { class: 'ml-auto pl-4' }, () => [
            h('svg', { ...iconAttrs, 'stroke-width': 2.4 }, [h('path', { d: 'M5 12.5l4.5 4.5L19 7.5' })]),
          ]),
        ],
      )
    }
  },
})

export const GlassMenuRadioGroup = defineComponent({
  name: 'GlassMenuRadioGroup',
  inheritAttrs: false,
  props: {
    name: { type: String, default: undefined },
    value: { type: String, default: undefined },
    modelValue: { type: String, default: undefined },
    defaultValue: { type: String, default: undefined },
  },
  emits: ['update:value', 'update:modelValue', 'valueChange'],
  setup(props, { attrs, emit, slots }) {
    return () => {
      const { className, style, rest } = splitAttrs(attrs)
      const value = props.value !== undefined ? props.value : props.modelValue
      return h(
        MenuRadioGroup,
        {
          ...rest,
          ...(props.name !== undefined ? { name: props.name } : {}),
          ...(value !== undefined ? { value } : {}),
          ...(props.defaultValue !== undefined ? { defaultValue: props.defaultValue } : {}),
          onValueChange: (next: string, d: unknown) => {
            emit('valueChange', next, d)
            if (!(d as { canceled?: boolean })?.canceled) {
              emit('update:value', next)
              emit('update:modelValue', next)
            }
          },
          class: `flex flex-col ${className}`.trim(),
          style,
        },
        () => slots.default?.(),
      )
    }
  },
})

export const GlassMenuRadioItem = defineComponent({
  name: 'GlassMenuRadioItem',
  inheritAttrs: false,
  props: {
    value: { type: String, required: true },
    label: { type: String, default: undefined },
    disabled: { type: Boolean, default: undefined },
    closeOnSelect: { type: Boolean, default: undefined },
  },
  setup(props, { attrs, slots }) {
    return () => {
      const { className, style, rest } = splitAttrs(attrs)
      return h(
        MenuRadioItem,
        {
          ...rest,
          value: props.value,
          ...(props.label !== undefined ? { label: props.label } : {}),
          ...(props.disabled !== undefined ? { disabled: props.disabled } : {}),
          ...(props.closeOnSelect !== undefined ? { closeOnSelect: props.closeOnSelect } : {}),
          'data-glass-item': '',
          class: `${ROW} ${className}`.trim(),
          style,
        },
        () => [
          slots.default?.(),
          h(MenuItemIndicator, { class: 'ml-auto pl-4' }, () => [h('span', { 'aria-hidden': 'true', class: 'block size-2 rounded-full bg-current' })]),
        ],
      )
    }
  },
})

export const GlassMenuGroup = defineComponent({
  name: 'GlassMenuGroup',
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () => {
      const { className, style, rest } = splitAttrs(attrs)
      return h(MenuGroup, { ...rest, class: `flex flex-col ${className}`.trim(), style }, () => slots.default?.())
    }
  },
})

export const GlassMenuLabel = defineComponent({
  name: 'GlassMenuLabel',
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () => {
      const { className, style, rest } = splitAttrs(attrs)
      return h(
        MenuGroupLabel,
        { ...rest, class: `px-3.5 pt-2 pb-1 text-xs font-medium opacity-55 select-none ${className}`.trim(), style },
        () => slots.default?.(),
      )
    }
  },
})

export const GlassMenuShortcut = defineComponent({
  name: 'GlassMenuShortcut',
  inheritAttrs: false,
  props: {
    shortcut: { type: String, default: undefined },
  },
  setup(props, { attrs, slots }) {
    return () => {
      const { className, style, rest } = splitAttrs(attrs)
      return h(
        MenuShortcut,
        {
          ...rest,
          ...(props.shortcut !== undefined ? { shortcut: props.shortcut } : {}),
          class: `ml-auto pl-6 text-[13px] font-normal tracking-wide opacity-50 ${className}`.trim(),
          style,
        },
        () => slots.default?.(),
      )
    }
  },
})

export const GlassMenuSeparator = defineComponent({
  name: 'GlassMenuSeparator',
  inheritAttrs: false,
  setup(_, { attrs }) {
    return () => {
      const { className, style, rest } = splitAttrs(attrs)
      return h(MenuSeparator, { ...rest, class: `mx-3.5 my-1 h-px shrink-0 bg-current/15 ${className}`.trim(), style })
    }
  },
})

export const GlassMenuSub = defineComponent({
  name: 'GlassMenuSub',
  props: {
    open: { type: Boolean, default: undefined },
    modelValue: { type: Boolean, default: undefined },
    defaultOpen: { type: Boolean, default: undefined },
    delay: { type: Number, default: undefined },
    loop: { type: Boolean, default: undefined },
    controller: { type: Object as PropType<unknown>, default: undefined },
    debug: { type: Boolean, default: undefined },
  },
  emits: ['update:open', 'update:modelValue', 'openChange', 'openChangeComplete'],
  setup(props, { emit, slots }) {
    return () => {
      const { open, modelValue, ...rest } = props
      const resolvedOpen = open !== undefined ? open : modelValue
      return h(
        MenuSub,
        {
          ...rest,
          ...(resolvedOpen !== undefined ? { open: resolvedOpen } : {}),
          onOpenChange: (next: boolean, d: unknown) => {
            emit('openChange', next, d)
            if (!(d as { canceled?: boolean })?.canceled) {
              emit('update:open', next)
              emit('update:modelValue', next)
            }
          },
          onOpenChangeComplete: (next: boolean) => emit('openChangeComplete', next),
        },
        () => slots.default?.(),
      )
    }
  },
})

export const GlassMenuSubTrigger = defineComponent({
  name: 'GlassMenuSubTrigger',
  inheritAttrs: false,
  props: {
    disabled: { type: Boolean, default: undefined },
  },
  setup(props, { attrs, slots }) {
    return () => {
      const { className, style, rest } = splitAttrs(attrs)
      return h(
        MenuSubTrigger,
        {
          ...rest,
          ...(props.disabled !== undefined ? { disabled: props.disabled } : {}),
          'data-glass-item': '',
          class: `${ROW} data-[open]:bg-current/10 ${className}`.trim(),
          style,
        },
        () => [
          slots.default?.(),
          h('svg', { ...iconAttrs, class: 'ml-auto opacity-50 rtl:-scale-x-100' }, [h('path', { d: 'M9 6l6 6-6 6' })]),
        ],
      )
    }
  },
})

export const GlassMenuSubContent = defineComponent({
  name: 'GlassMenuSubContent',
  inheritAttrs: false,
  props: {
    side: { type: String as PropType<MenuContentProps['side']>, default: undefined },
    align: { type: String as PropType<MenuContentProps['align']>, default: undefined },
    sideOffset: { type: Number, default: 14 },
    alignOffset: { type: Number, default: -6 },
    collisionPadding: { type: Number, default: undefined },
    arrowPadding: { type: Number, default: undefined },
    anchor: { type: null as unknown as PropType<MenuContentProps['anchor']>, default: undefined },
    finalFocus: { type: null as unknown as PropType<MenuContentProps['finalFocus']>, default: undefined },
    keepMounted: { type: Boolean, default: undefined },
  },
  setup(props, { attrs, slots }) {
    const tone = 'data-[glass-tone=dark]:[&_[data-destructive]]:text-red-400'
    return () => {
      const { className, style, rest } = splitAttrs(attrs)
      return h(
        MenuSubContent,
        {
          ...rest,
          ...(props.side !== undefined ? { side: props.side } : {}),
          ...(props.align !== undefined ? { align: props.align } : {}),
          ...(props.collisionPadding !== undefined ? { collisionPadding: props.collisionPadding } : {}),
          ...(props.arrowPadding !== undefined ? { arrowPadding: props.arrowPadding } : {}),
          ...(props.anchor !== undefined ? { anchor: props.anchor } : {}),
          ...(props.finalFocus !== undefined ? { finalFocus: props.finalFocus } : {}),
          ...(props.keepMounted !== undefined ? { keepMounted: props.keepMounted } : {}),
          'data-glass-skip': '',
          sideOffset: props.sideOffset,
          alignOffset: props.alignOffset,
        },
        {
          render: ({ props: p }: { props: Record<string, unknown> }) =>
            h(
              GlassCard,
              {
                ...p,
                ...SURFACE_CARD,
                class: `${SURFACE} overflow-visible! origin-(--transform-origin) transition-[opacity,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] data-[ending-style]:duration-100 data-[ending-style]:scale-[0.97] data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0 motion-reduce:scale-100! ${tone} ${className}`.trim(),
                style,
              },
              () => [h('div', { class: 'flex flex-col' }, slots.default?.())],
            ),
        },
      )
    }
  },
})

export default GlassMenu
