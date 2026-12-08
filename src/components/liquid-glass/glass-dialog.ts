// GlassDialog — a pane of glass that rises over the whole page. The page dims and waits behind
// it; the pane comes up in the middle of the screen, a little past its size, then settled, in
// Card's glass frosted further, so what is on it reads over a page of text, and bends the page it
// covers. Closing lets it sink back, faster than it came.
//
// UI SDK owns the behaviour (the top layer, the inert page, the focus trap, Escape, the outside
// press, ARIA); the kit's engine owns the material. Command-Period cancels, as Escape does. Needs @ui-sdk/core and @ui-sdk/vue.
// Without WebGL2 it is a plain frosted panel. COPY VERBATIM. MIT — https://github.com/bilalgursen/liquid-glass

import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
  type AlertDialogOptions,
} from '@ui-sdk/vue/alert-dialog'
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  type DialogCloseActionDetails,
  type DialogCloseProps,
  type DialogContentProps,
  type DialogOptions,
  type DialogTriggerProps,
} from '@ui-sdk/vue/dialog'
import { cloneVNode, computed, defineComponent, h, inject, provide, type CSSProperties, type InjectionKey, type PropType, type VNode } from 'vue'

import { GlassButton, type GlassButtonSize } from './glass-button'
import { GlassCard } from './glass-card'
import type { GlassMaterial, GlassOptics } from './glass-layer'
import { composeHandlers, flattenVNodes, splitAttrs } from './vue-utils'

export { createAlertDialogController, createConfirm } from '@ui-sdk/vue/alert-dialog'
export { createDialogController } from '@ui-sdk/vue/dialog'

export type GlassDialogProps = (Omit<DialogOptions, 'presentation'> & { alert?: false }) | (AlertDialogOptions & { alert: true })

export type GlassDialogTriggerProps = Omit<DialogTriggerProps, 'render'> & {
  asChild?: boolean
  material?: GlassMaterial
  size?: GlassButtonSize
  icon?: VNode
  iconPosition?: 'start' | 'end'
  tint?: number
  pull?: boolean
  class?: string
}

export type GlassDialogContentProps = Omit<DialogContentProps, 'render'> & {
  dim?: number
  tint?: number
  blur?: number
  optics?: GlassOptics
  class?: string
}

export type GlassDialogCloseProps = {
  variant?: 'quiet' | 'solid' | 'destructive'
  value?: string
  type?: 'button' | 'submit' | 'reset'
  action?: (event: MouseEvent, details: DialogCloseActionDetails) => unknown
  onAction?: (event: MouseEvent, details: DialogCloseActionDetails) => unknown
  class?: string
}

const DIM = 0.3
const TINT = 0.6
const BLUR = 10.25
const PANE: GlassOptics = { borderColor: '#000000', borderAlpha: 0.08, borderWidth: 0.3, frostMix: 0.89, frostEdge: 1.15, bendDepth: 0.7, bendCurve: 12 }
const PANE_DARK = { tintColor: '#000000', borderColor: '#ffffff', borderAlpha: 0.79 }
const MOTION =
  '[transition:opacity_.2s_ease-out,scale_.6s_linear(0,0.094,0.303,0.54,0.752,0.914,1.02,1.076,1.094,1.089,1.07,1.048,1.027,1.011,1,0.993,0.991,0.991,0.993,0.995,1)] data-[starting-style]:scale-[0.92] data-[starting-style]:opacity-0 data-[ending-style]:scale-[0.97] data-[ending-style]:opacity-0 data-[ending-style]:[transition:opacity_.15s_cubic-bezier(0.23,1,0.32,1),scale_.15s_cubic-bezier(0.23,1,0.32,1)] motion-reduce:scale-100!'
const PANE_LAYOUT = 'flex-col gap-4 rounded-[38px] px-[22px] pt-[23px] pb-3.5'
const WIDTH = { dialog: 'w-[min(28rem,calc(100%-2rem))]', alert: 'w-[min(20rem,calc(100%-2rem))]' }
const ACTION =
  'inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-[15px] font-semibold whitespace-nowrap outline-none transition-[background-color,scale] duration-150 select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3291FF] active:scale-[0.97] motion-reduce:active:scale-100 disabled:cursor-not-allowed disabled:opacity-40 data-[pending]:opacity-60 [&_svg]:size-4 [&_svg]:shrink-0'
const LOOK = {
  quiet: 'bg-current/10 hover:bg-current/15',
  solid: 'bg-[#0088ff] text-white hover:brightness-95 group-data-[glass-tone=dark]/glass:bg-[#0091ff] group-data-[glass-tone=dark]/glass:hover:brightness-110',
  destructive:
    'bg-neutral-900/10 text-[#ff383c] hover:bg-neutral-900/15 group-data-[glass-tone=dark]/glass:bg-white/10 group-data-[glass-tone=dark]/glass:text-[#ff4245] group-data-[glass-tone=dark]/glass:hover:bg-white/15',
}

const DIALOG = { Trigger: DialogTrigger, Backdrop: DialogBackdrop, Content: DialogContent, Title: DialogTitle, Description: DialogDescription, Close: DialogClose }
const ALERT: typeof DIALOG = {
  Trigger: AlertDialogTrigger as typeof DialogTrigger,
  Backdrop: AlertDialogBackdrop,
  Content: AlertDialogContent as typeof DialogContent,
  Title: AlertDialogTitle,
  Description: AlertDialogDescription,
  Close: AlertDialogClose,
}
const PartsKey: InjectionKey<() => typeof DIALOG> = Symbol('GlassDialogParts')
const ModalKey: InjectionKey<() => DialogOptions['modal']> = Symbol('GlassDialogModal')

export const GlassDialog = defineComponent({
  name: 'GlassDialog',
  props: {
    alert: { type: Boolean, default: false },
    open: { type: Boolean, default: undefined },
    modelValue: { type: Boolean, default: undefined },
    defaultOpen: { type: Boolean, default: undefined },
    modal: { type: [Boolean, String] as PropType<DialogOptions['modal']>, default: true },
    closeOnOutsidePress: { type: Boolean, default: undefined },
    controller: { type: Object as PropType<unknown>, default: undefined },
    dismissible: { type: Boolean, default: undefined },
    persistentElements: { type: [Array, Function] as PropType<DialogOptions['persistentElements']>, default: undefined },
    pendingAnnouncement: { type: String, default: undefined },
    debug: { type: Boolean, default: undefined },
    container: { type: [Object, String] as PropType<unknown>, default: undefined },
  },
  emits: ['update:open', 'update:modelValue', 'openChange', 'openChangeComplete', 'payloadChange', 'dismissAttempt'],
  setup(props, { emit, slots }) {
    provide(PartsKey, () => (props.alert ? ALERT : DIALOG))
    provide(ModalKey, () => (props.alert ? true : props.modal))

    return () => {
      const resolvedOpen = props.open !== undefined ? props.open : props.modelValue
      const shared = {
        ...(resolvedOpen !== undefined ? { open: resolvedOpen } : {}),
        ...(props.defaultOpen !== undefined ? { defaultOpen: props.defaultOpen } : {}),
        ...(props.controller !== undefined ? { controller: props.controller } : {}),
        ...(props.dismissible !== undefined ? { dismissible: props.dismissible } : {}),
        ...(props.persistentElements !== undefined ? { persistentElements: props.persistentElements } : {}),
        ...(props.pendingAnnouncement !== undefined ? { pendingAnnouncement: props.pendingAnnouncement } : {}),
        ...(props.debug !== undefined ? { debug: props.debug } : {}),
        ...(props.container !== undefined ? { container: props.container } : {}),
        onOpenChange: (next: boolean, d: unknown) => {
          emit('openChange', next, d)
          if (!(d as { canceled?: boolean })?.canceled) {
            emit('update:open', next)
            emit('update:modelValue', next)
          }
        },
        onOpenChangeComplete: (next: boolean) => emit('openChangeComplete', next),
        onPayloadChange: (p: unknown, d: unknown) => emit('payloadChange', p, d),
        onDismissAttempt: (d: unknown) => emit('dismissAttempt', d),
      }
      if (props.alert) {
        return h(AlertDialog, shared, () => slots.default?.())
      }
      return h(
        Dialog,
        {
          ...shared,
          modal: props.modal,
          ...(props.closeOnOutsidePress !== undefined ? { closeOnOutsidePress: props.closeOnOutsidePress } : {}),
        },
        () => slots.default?.(),
      )
    }
  },
})

export const GlassDialogTrigger = defineComponent({
  name: 'GlassDialogTrigger',
  inheritAttrs: false,
  props: {
    asChild: { type: Boolean, default: false },
    material: { type: String as PropType<GlassMaterial>, default: undefined },
    size: { type: String as PropType<GlassButtonSize>, default: undefined },
    icon: { type: Object as PropType<VNode>, default: undefined },
    iconPosition: { type: String as PropType<'start' | 'end'>, default: undefined },
    tint: { type: Number, default: undefined },
    pull: { type: Boolean, default: undefined },
    disabled: { type: Boolean, default: undefined },
    focusableWhenDisabled: { type: Boolean, default: undefined },
    payload: { type: null as unknown as PropType<unknown>, default: undefined },
    shortcut: { type: String, default: undefined },
    controller: { type: Object as PropType<DialogTriggerProps['controller']>, default: undefined },
  },
  setup(props, { attrs, slots }) {
    const getParts = inject(PartsKey, () => DIALOG)

    return () => {
      const { Trigger } = getParts()
      const { className, style, rest } = splitAttrs(attrs)
      const triggerProps = {
        ...rest,
        ...(props.disabled !== undefined ? { disabled: props.disabled } : {}),
        ...(props.focusableWhenDisabled !== undefined ? { focusableWhenDisabled: props.focusableWhenDisabled } : {}),
        ...(props.payload !== undefined ? { payload: props.payload } : {}),
        ...(props.shortcut !== undefined ? { shortcut: props.shortcut } : {}),
        ...(props.controller !== undefined ? { controller: props.controller } : {}),
      }
      if (props.asChild) {
        const only = flattenVNodes(slots.default?.())[0]
        if (!only) return null
        return h(Trigger, triggerProps, {
          render: ({ props: p }: { props: Record<string, unknown> }) => cloneVNode(only, p),
        })
      }
      return h(Trigger, triggerProps, {
        render: ({ props: p }: { props: Record<string, unknown> }) =>
          h(
            GlassButton,
            {
              ...p,
              material: props.material,
              size: props.size,
              icon: props.icon,
              iconPosition: props.iconPosition,
              tint: props.tint,
              pull: props.pull,
              class: className,
              style,
            },
            () => slots.default?.(),
          ),
      })
    }
  },
})

export const GlassDialogContent = defineComponent({
  name: 'GlassDialogContent',
  inheritAttrs: false,
  props: {
    dim: { type: Number, default: DIM },
    tint: { type: Number, default: TINT },
    blur: { type: Number, default: BLUR },
    optics: { type: Object as PropType<GlassOptics>, default: undefined },
    inline: { type: Boolean, default: false },
    initialFocus: { type: null as unknown as PropType<DialogContentProps['initialFocus']>, default: undefined },
    finalFocus: { type: null as unknown as PropType<DialogContentProps['finalFocus']>, default: undefined },
    keepMounted: { type: Boolean, default: undefined },
    container: { type: [Object, String] as PropType<unknown>, default: undefined },
  },
  setup(props, { attrs, slots }) {
    const getModal = inject(ModalKey, () => true)
    const getParts = inject(PartsKey, () => DIALOG)

    const glass = computed<GlassOptics>(() => ({
      ...PANE,
      ...props.optics,
      dark: {
        ...PANE_DARK,
        ...(props.optics?.borderColor ? { borderColor: props.optics.borderColor } : null),
        ...(props.optics?.borderAlpha !== undefined ? { borderAlpha: props.optics.borderAlpha } : null),
        ...props.optics?.dark,
      },
    }))

    return () => {
      const parts = getParts()
      const modal = getModal()
      const { Backdrop, Content } = parts
      const { className, style, rest } = splitAttrs(attrs)
      const { onKeydown, ...restClean } = rest
      const place = props.inline ? 'absolute z-50' : 'fixed'
      const within = props.inline ? 'max-h-[calc(100%-2rem)]' : 'max-h-[calc(100dvh-2rem)]'

      return [
        modal !== false && props.dim > 0
          ? h(Backdrop, {
              'data-glass-skip': '',
              class: `${place} inset-0 m-0 size-auto border-0 bg-black/(--glass-dialog-dim) p-0 transition-opacity duration-200 ease-out data-[ending-style]:opacity-0 data-[ending-style]:duration-150 data-[starting-style]:opacity-0`,
              style: { '--glass-dialog-dim': `${Math.min(1, props.dim) * 100}%` } as CSSProperties,
            })
          : null,
        h(
          Content,
          {
            ...restClean,
            ...(props.initialFocus !== undefined ? { initialFocus: props.initialFocus } : {}),
            ...(props.finalFocus !== undefined ? { finalFocus: props.finalFocus } : {}),
            ...(props.keepMounted !== undefined ? { keepMounted: props.keepMounted } : {}),
            ...(props.container !== undefined ? { container: props.container } : {}),
            'data-glass-skip': '',
            inline: props.inline,
          },
          {
            render: ({ props: p }: { props: Record<string, unknown> }) =>
              h(
                GlassCard,
                {
                  ...p,
                  onKeydown: composeHandlers(p.onKeydown, onKeydown, (event: KeyboardEvent) => {
                    if (event.metaKey && event.key === '.') {
                      event.preventDefault()
                      ;(event.currentTarget as Element).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }))
                    }
                  }),
                  tint: props.tint,
                  blur: props.blur,
                  optics: glass.value,
                  class: `group/glass ${place} inset-0 m-auto flex h-fit ${within} ${WIDTH[parts === ALERT ? 'alert' : 'dialog']} ${PANE_LAYOUT} overflow-visible! text-[15px] outline-none ${MOTION} ${className}`.trim(),
                  style,
                },
                () => [
                  h('span', {
                    'aria-hidden': 'true',
                    class: 'pointer-events-none absolute inset-0 -z-[3] rounded-[inherit] shadow-[0_28px_70px_rgb(0_0_0/0.16)]',
                  }),
                  slots.default?.(),
                ],
              ),
          },
        ),
      ]
    }
  },
})

export const GlassDialogIcon = defineComponent({
  name: 'GlassDialogIcon',
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () => {
      const { className, style, rest } = splitAttrs(attrs)
      return h(
        'div',
        {
          ...rest,
          'aria-hidden': 'true',
          class: `-mb-1 flex size-12 shrink-0 items-center justify-center rounded-full bg-current/8 [&_svg]:size-6 [&_svg]:shrink-0 ${className}`.trim(),
          style,
        },
        slots.default?.(),
      )
    }
  },
})

export const GlassDialogTitle = defineComponent({
  name: 'GlassDialogTitle',
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    const getParts = inject(PartsKey, () => DIALOG)
    return () => {
      const { Title } = getParts()
      const { className, style, rest } = splitAttrs(attrs)
      return h(Title, { ...rest, class: `text-[17px] leading-[22px] font-semibold text-pretty ${className}`.trim(), style }, () => slots.default?.())
    }
  },
})

export const GlassDialogDescription = defineComponent({
  name: 'GlassDialogDescription',
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    const getParts = inject(PartsKey, () => DIALOG)
    return () => {
      const { Description } = getParts()
      const { className, style, rest } = splitAttrs(attrs)
      return h(Description, { ...rest, class: `-mt-2.5 text-[15px] leading-5 text-pretty opacity-70 ${className}`.trim(), style }, () => slots.default?.())
    }
  },
})

export const GlassDialogFooter = defineComponent({
  name: 'GlassDialogFooter',
  inheritAttrs: false,
  props: {
    stack: { type: Boolean, default: undefined },
  },
  setup(props, { attrs, slots }) {
    return () => {
      const { className, style, rest } = splitAttrs(attrs)
      const nodes = flattenVNodes(slots.default?.())
      const stacked = props.stack ?? nodes.length > 2
      const layout = stacked ? 'flex-col-reverse' : 'flex-wrap-reverse *:grow *:basis-[calc(50%-5px)]'
      return h('div', { ...rest, class: `-mx-2 mt-2.5 flex gap-2.5 ${layout} ${className}`.trim(), style }, nodes)
    }
  },
})

export const GlassDialogClose = defineComponent({
  name: 'GlassDialogClose',
  inheritAttrs: false,
  props: {
    variant: { type: String as PropType<'quiet' | 'solid' | 'destructive'>, default: 'quiet' },
    value: { type: String, default: undefined },
    type: { type: String as PropType<'button' | 'submit' | 'reset'>, default: undefined },
    action: { type: [Function, Array] as PropType<DialogCloseProps['action'] | DialogCloseProps['action'][]> },
    onAction: { type: [Function, Array] as PropType<DialogCloseProps['action'] | DialogCloseProps['action'][]> },
  },
  setup(props, { attrs, slots }) {
    const getParts = inject(PartsKey, () => DIALOG)

    return () => {
      const { Close } = getParts()
      const { className, style, rest } = splitAttrs(attrs)
      const look = `${ACTION} ${LOOK[props.variant]} ${className}`.trim()
      if (props.type === 'submit') {
        return h('button', { ...rest, 'data-glass-pick': '', type: 'submit', class: look, style }, slots.default?.())
      }
      const { onAction: attrAction, ...restClean } = rest
      const composedAction = composeHandlers<NonNullable<DialogCloseProps['action']>>(props.action, props.onAction, attrAction)
      return h(
        Close,
        {
          ...restClean,
          ...(props.value !== undefined ? { value: props.value } : {}),
          ...(composedAction ? { action: composedAction } : {}),
          'data-glass-pick': '',
          class: look,
          style,
        },
        () => slots.default?.(),
      )
    }
  },
})

export default GlassDialog
