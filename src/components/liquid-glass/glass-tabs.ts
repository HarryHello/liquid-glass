// GlassTabs — a segmented control whose selection slides as a liquid glass lens.
//
//   <GlassTabs
//     aria-label="Range"
//     v-model="view"
//     :options="[{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }]"
//   />
//
// Behaviour comes from UI SDK's segmented control: a radiogroup with one tab stop, arrow
// keys that move the selection, and a hidden radio per option so `name` submits with a
// form. Needs @ui-sdk/core and @ui-sdk/vue. Colours come from the classes below:
// change `highlightClassName` to recolour the lens. COPY VERBATIM. MIT.

import { SegmentedControl, SegmentedControlItem, type SegmentedControlValueChangeReason } from '@ui-sdk/vue/segmented-control'
import { computed, defineComponent, h, type PropType, type VNode } from 'vue'

import { GlassLens } from './glass-lens'
import { splitAttrs } from './vue-utils'

export type GlassTabOption<T extends string = string> = {
  value: T
  label: string | VNode
  icon?: VNode
  'aria-label'?: string
}

export type GlassTabsProps<T extends string = string> = {
  options: readonly GlassTabOption<T>[]
  modelValue?: T | null
  value?: T | null
  onValueChange?: (value: T) => void
  'aria-label'?: string
  /** Submits the selected value under this name with the form around it. */
  name?: string
  size?: 'sm' | 'md' | 'lg'
  /** Classes of the selected (resting) pill; its background colour is the lens colour. */
  highlightClassName?: string
  class?: string
}

const sizes = {
  sm: 'h-7 px-3 text-xs gap-1.5 [&_svg]:size-3.5',
  md: 'h-8 px-3.5 text-[13px] gap-1.5 [&_svg]:size-4',
  lg: 'h-10 px-4 text-sm gap-2 [&_svg]:size-4',
}

export const GlassTabs = defineComponent({
  name: 'GlassTabs',
  inheritAttrs: false,
  props: {
    options: { type: Array as PropType<readonly GlassTabOption<string>[]>, required: true },
    modelValue: { type: String as PropType<string | null>, default: undefined },
    value: { type: String as PropType<string | null>, default: undefined },
    onValueChange: { type: Function as PropType<(value: string) => void>, default: undefined },
    name: { type: String, default: undefined },
    size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md' },
    highlightClassName: { type: String, default: 'bg-white dark:bg-neutral-700' },
  },
  emits: {
    'update:modelValue': (_value: string) => true,
    'update:value': (_value: string) => true,
    valueChange: (_value: string) => true,
  },
  setup(props, { attrs, emit }) {
    const current = computed(() => (props.value !== undefined ? props.value : (props.modelValue ?? null)))

    return () => {
      const { className, style, rest } = splitAttrs(attrs)
      const val = current.value

      return h(
        SegmentedControl,
        {
          ...rest,
          value: val,
          onValueChange: (next: string | null, _details: { reason: SegmentedControlValueChangeReason; cancel: () => void }) => {
            if (next === null) return
            props.onValueChange?.(next)
            emit('update:modelValue', next)
            emit('update:value', next)
            emit('valueChange', next)
          },
          name: props.name,
          'data-glass-host': '',
          class: `relative isolate inline-flex items-center gap-1 rounded-full bg-black/[0.05] p-1 dark:bg-white/[0.08] ${className}`.trim(),
          style,
        },
        () => [
          h(GlassLens, { value: val }),
          ...props.options.map((o) => {
            const selected = o.value === val
            return h(
              SegmentedControlItem,
              {
                key: o.value,
                value: o.value,
                'aria-label': o['aria-label'],
                class: `relative inline-flex cursor-pointer items-center justify-center rounded-full font-semibold whitespace-nowrap transition-colors duration-200 outline-none [[data-glass-moving]_&]:transition-none select-none focus-visible:ring-2 focus-visible:ring-[#3291FF] [&_svg]:shrink-0 ${sizes[props.size]} ${
                  selected
                    ? 'text-neutral-900 dark:text-white [[data-glass-traveling]_&]:text-neutral-500 dark:[[data-glass-traveling]_&]:text-neutral-400'
                    : 'text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white'
                }`,
              },
              () => [
                selected
                  ? h('span', {
                      'aria-hidden': 'true',
                      'data-glass-highlight': '',
                      class: `absolute inset-0 rounded-full [[data-glass-moving]_&]:opacity-0 ${props.highlightClassName}`,
                    })
                  : null,
                o.icon ? h('span', { class: 'relative z-20 flex' }, [o.icon]) : null,
                o.label !== undefined && o.label !== null && o.label !== ''
                  ? h('span', { class: 'relative z-20' }, [o.label])
                  : null,
              ],
            )
          }),
        ],
      )
    }
  },
})

export default GlassTabs
