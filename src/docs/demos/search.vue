<script setup lang="ts">
import { h, ref } from 'vue'
import { GlassSearch, type GlassSearchLayer } from '@/components/liquid-glass/glass-search'

const picked = ref('Search components')

const layers: GlassSearchLayer[] = [
  {
    value: 'components',
    label: 'Components',
    icon: h('span', { class: 'text-xs font-bold' }, 'C'),
    items: [
      { value: 'button', label: 'GlassButton', description: 'Press · Single glass trigger', keywords: ['press', 'cta'] },
      { value: 'tabs', label: 'GlassTabs', description: 'Travel · Segmented control', keywords: ['segmented'] },
      { value: 'dialog', label: 'GlassDialog', description: 'Rise · Modal & alert panel', keywords: ['modal'] },
      { value: 'toast', label: 'GlassToaster', description: 'Arrive · Stacked notifications', keywords: ['notify'] },
    ],
  },
  {
    value: 'controls',
    label: 'Controls',
    icon: h('span', { class: 'text-xs font-bold' }, 'UI'),
    items: [
      { value: 'slider', label: 'RangeSlider', description: 'Slide · Refractive droplet slider' },
      { value: 'switch', label: 'Switch', description: 'Flip · Tactile toggle switch' },
      { value: 'checkbox', label: 'Checkbox', description: 'Tick · Rounded or circular box' },
    ],
  },
]
</script>

<template>
  <div class="relative flex min-h-80 flex-col items-center justify-center gap-4 overflow-hidden rounded-2xl bg-[#f1f3f6] p-8 dark:bg-[#14151b]">
    <div aria-hidden="true" class="pointer-events-none absolute inset-0 flex items-center justify-center gap-6">
      <div class="h-44 w-32 rounded-3xl bg-[#3b82f6]" />
      <div class="h-48 w-36 rounded-3xl bg-[#10b981]" />
      <div class="h-40 w-32 rounded-3xl bg-[#f59e0b]" />
    </div>

    <div class="relative flex w-full justify-center">
      <GlassSearch
        label="Search kit"
        placeholder="Search components, controls…"
        :layers="layers"
        :on-action="(item, layer) => (picked = `${layer.label}: ${item.label}`)"
      />
    </div>

    <p class="relative rounded-full bg-surface/90 px-3.5 py-1 text-caption text-muted-foreground">
      Last selected: <span class="font-medium text-foreground">{{ picked }}</span>
    </p>
  </div>
</template>
