// GlassSelect — a select whose list is one body of liquid glass with its trigger: it swells out
// of the whole button, holds on by a neck that thins and snaps, and closes by the same motion
// played backwards (GlassPopup, `glass-popup.ts`).
//
// UI SDK owns the behaviour (keyboard, typeahead, focus, the top layer, positioning, ARIA); the
// kit's engine owns the material. Needs @ui-sdk/core and @ui-sdk/vue.
// Without WebGL2 it is a plain frosted list.

import { Select, SelectContent, SelectItem, SelectLabel, SelectList, SelectTrigger, SelectValue } from '@ui-sdk/vue/select'
import { defineComponent, h, type CSSProperties, type PropType, type VNode } from 'vue'

import type { GlassTempo } from './engine'
import { GlassPopupAnchor, GlassPopupSurface, useGlassPopup } from './glass-popup'
import { splitAttrs } from './vue-utils'

export type GlassSelectOption = { value: string; label: string | VNode; disabled?: boolean }

export type GlassSelectProps = {
  label?: string | VNode
  options: GlassSelectOption[]
  modelValue?: string | null
  value?: string | null
  defaultValue?: string | null
  onValueChange?: (value: string | null) => void
  placeholder?: string
  disabled?: boolean
  name?: string
  tempo?: GlassTempo
  class?: string
}

export const GlassSelect = defineComponent({
  name: 'GlassSelect',
  inheritAttrs: false,
  props: {
    label: { type: [String, Object] as PropType<string | VNode>, default: undefined },
    options: { type: Array as PropType<GlassSelectOption[]>, required: true },
    modelValue: { type: String as PropType<string | null>, default: undefined },
    value: { type: String as PropType<string | null>, default: undefined },
    defaultValue: { type: String as PropType<string | null>, default: undefined },
    onValueChange: { type: Function as PropType<(value: string | null) => void>, default: undefined },
    placeholder: { type: String, default: undefined },
    disabled: { type: Boolean, default: undefined },
    name: { type: String, default: undefined },
    tempo: { type: String as PropType<GlassTempo>, default: undefined },
  },
  emits: {
    'update:modelValue': (_value: string | null) => true,
    'update:value': (_value: string | null) => true,
    valueChange: (_value: string | null) => true,
  },
  setup(props, { attrs, emit, slots }) {
    const popup = useGlassPopup({ matchWidth: true, tempo: () => props.tempo })

    return () => {
      const { className, style } = splitAttrs(attrs)
      const labelContent = slots.label ? slots.label() : props.label
      const currentValue = props.value !== undefined ? props.value : props.modelValue

      return h(
        Select,
        {
          ...(currentValue !== undefined ? { value: currentValue } : {}),
          ...(props.defaultValue !== undefined ? { defaultValue: props.defaultValue } : {}),
          onValueChange: (next: unknown) => {
            const val = (next as string | null) ?? null
            props.onValueChange?.(val)
            emit('update:modelValue', val)
            emit('update:value', val)
            emit('valueChange', val)
          },
          placeholder: props.placeholder,
          disabled: props.disabled,
          name: props.name,
        },
        () => [
          h('div', { class: `flex w-64 flex-col gap-2 ${className}`.trim(), style }, [
            labelContent ? h(SelectLabel, { class: 'text-sm font-medium text-neutral-900 dark:text-white' }, () => labelContent) : null,
            h(
              SelectTrigger,
              {
                'data-glass-host': '',
                class:
                  'flex h-12 w-full cursor-pointer items-center justify-between rounded-full border border-black/10 bg-white/60 pr-4 pl-5 text-[15px] font-medium text-neutral-900 outline-none select-none focus-visible:ring-2 focus-visible:ring-[#3291FF] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/15 dark:bg-white/10 dark:text-white data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900',
              },
              () => [
                h(GlassPopupAnchor, { popup }),
                h(SelectValue),
                h(
                  'svg',
                  {
                    'aria-hidden': 'true',
                    viewBox: '0 0 24 24',
                    fill: 'none',
                    stroke: 'currentColor',
                    'stroke-width': '2',
                    'stroke-linecap': 'round',
                    'stroke-linejoin': 'round',
                    class: 'size-4 shrink-0 opacity-60',
                  },
                  [h('path', { d: 'm6 9 6 6 6-6' })],
                ),
              ],
            ),
          ]),
          h(
            SelectContent,
            {
              'data-glass-popup': '',
              'data-glass-skip': '',
              sideOffset: 12,
              class:
                'rounded-3xl p-1.5 text-[15px] text-neutral-900 outline-none data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900',
            },
            () => [
              h(GlassPopupSurface, { popup }),
              h(SelectList, { class: 'max-h-72 overflow-y-auto rounded-[18px] outline-none' }, () =>
                props.options.map((o, i) =>
                  h(
                    SelectItem,
                    {
                      key: o.value,
                      value: o.value,
                      disabled: o.disabled,
                      style: { '--glass-i': i } as CSSProperties,
                      class:
                        'relative flex h-10 cursor-pointer items-center rounded-2xl px-3.5 font-medium outline-none select-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40 data-[highlighted]:bg-black/8 data-[selected]:font-semibold dark:data-[highlighted]:bg-white/12',
                    },
                    () => o.label,
                  ),
                ),
              ),
            ],
          ),
        ],
      )
    }
  },
})

export default GlassSelect
