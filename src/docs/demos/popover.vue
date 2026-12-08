<script setup lang="ts">
import { ref } from 'vue'
import {
  GlassPopover,
  GlassPopoverClose,
  GlassPopoverContent,
  GlassPopoverDescription,
  GlassPopoverTitle,
  GlassPopoverTrigger,
} from '@/components/liquid-glass/glass-popover'

const opacity = ref(80)
</script>

<template>
  <div class="relative flex min-h-72 items-center justify-center overflow-hidden rounded-2xl bg-[#f1f2f5] p-8 dark:bg-[#14151a]">
    <div aria-hidden="true" class="pointer-events-none absolute inset-0 flex items-center justify-center gap-6">
      <div class="h-36 w-32 rounded-3xl bg-[#10b981]" />
      <div class="h-44 w-36 rounded-3xl bg-[#0284c7]" />
      <div class="h-32 w-28 rounded-3xl bg-[#a855f7]" />
    </div>

    <div class="relative">
      <GlassPopover>
        <GlassPopoverTrigger>Inspector</GlassPopoverTrigger>
        <GlassPopoverContent class="w-72 p-4">
          <div class="flex items-start justify-between gap-2">
            <div>
              <GlassPopoverTitle>Surface Optics</GlassPopoverTitle>
              <GlassPopoverDescription>Adjust frost density for this panel.</GlassPopoverDescription>
            </div>
            <GlassPopoverClose />
          </div>

          <label class="mt-4 block space-y-2 text-xs font-medium">
            <span class="flex justify-between opacity-75">
              <span>Opacity</span>
              <span>{{ opacity }}%</span>
            </span>
            <input v-model.number="opacity" type="range" min="20" max="100" class="w-full accent-brand" />
          </label>
        </GlassPopoverContent>
      </GlassPopover>
    </div>
  </div>
</template>
