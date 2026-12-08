<script setup lang="ts">
import { ref } from 'vue'
import { GlassTabs } from '@/components/liquid-glass/glass-tabs'

const view = ref('overview')
const options = [
  { value: 'overview', label: 'Overview' },
  { value: 'analytics', label: 'Analytics' },
  { value: 'releases', label: 'Releases' },
  { value: 'settings', label: 'Settings' },
]
</script>

<template>
  <div class="relative flex min-h-60 flex-col items-center justify-center gap-5 overflow-hidden rounded-2xl bg-[#f1f2f6] p-8 dark:bg-[#14161c]">
    <div aria-hidden="true" class="pointer-events-none absolute inset-x-10 top-6 flex justify-between opacity-90">
      <div class="h-20 w-24 rounded-2xl bg-[#0ea5e9]" />
      <div class="h-20 w-32 rounded-2xl bg-[#f97316]" />
      <div class="h-20 w-24 rounded-2xl bg-[#8b5cf6]" />
    </div>

    <GlassTabs v-model="view" :options="options" size="md" aria-label="Workspace sections" class="relative" />

    <p class="relative rounded-full bg-surface/90 px-3.5 py-1 text-caption font-medium text-muted-foreground">
      Active tab: <span class="text-foreground">{{ view }}</span>
    </p>
  </div>
</template>
