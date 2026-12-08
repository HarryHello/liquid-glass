<script setup lang="ts">
import { ref } from 'vue'
import { GlassButton } from '@/components/liquid-glass/glass-button'
import { sweepFrom, sweepPage } from '@/components/liquid-glass/glass-sweep'

const stage = ref<'aurora' | 'cobalt'>('aurora')

const triggerSweep = (event: MouseEvent) => {
  const el = event.currentTarget as Element
  const { at, keep, above } = sweepFrom(el, 'center')
  const next = stage.value === 'aurora' ? 'cobalt' : 'aurora'
  const played = sweepPage({
    at,
    keep,
    above,
    from: 'center',
    colors: next === 'cobalt' ? ['#2563eb', '#06b6d4', '#8b5cf6'] : ['#ec4899', '#f59e0b', '#10b981'],
    work: Promise.resolve(),
    change: () => {
      stage.value = next
    },
  })
  if (!played) stage.value = next
}
</script>

<template>
  <div
    class="relative flex min-h-64 flex-col items-center justify-center gap-4 overflow-hidden rounded-2xl p-8 transition-colors"
    :class="stage === 'aurora' ? 'bg-[#f4f1ea] dark:bg-[#191512]' : 'bg-[#eaf0f8] dark:bg-[#101724]'"
  >
    <div aria-hidden="true" class="pointer-events-none flex gap-4">
      <div class="h-12 w-12 rounded-2xl" :class="stage === 'aurora' ? 'bg-[#ec4899]' : 'bg-[#2563eb]'" />
      <div class="h-12 w-12 rounded-2xl" :class="stage === 'aurora' ? 'bg-[#f59e0b]' : 'bg-[#06b6d4]'" />
      <div class="h-12 w-12 rounded-2xl" :class="stage === 'aurora' ? 'bg-[#10b981]' : 'bg-[#8b5cf6]'" />
    </div>

    <GlassButton size="lg" :on-click="triggerSweep">
      Turn page ({{ stage }})
    </GlassButton>
  </div>
</template>
