<script setup lang="ts">
import { ref } from 'vue'
import { GlassSelect } from '@/components/liquid-glass/glass-select'

const model = ref<string | null>('sonnet')
const options = [
  { value: 'opus', label: 'Opus 4.6' },
  { value: 'sonnet', label: 'Sonnet 4.6' },
  { value: 'gemini', label: 'Gemini 2.5 Pro' },
  { value: 'flash', label: 'Gemini 2.5 Flash' },
]
</script>

<template>
  <div class="relative flex min-h-64 flex-col items-center justify-center gap-4 overflow-hidden rounded-2xl bg-[#f2f2f6] p-8 dark:bg-[#14151a]">
    <div aria-hidden="true" class="pointer-events-none absolute inset-0 flex items-center justify-center gap-5">
      <div class="h-32 w-28 rounded-3xl bg-[#0ea5e9]" />
      <div class="h-36 w-36 rounded-3xl bg-[#8b5cf6]" />
      <div class="h-28 w-28 rounded-3xl bg-[#10b981]" />
    </div>

    <div class="relative">
      <GlassSelect v-model="model" label="Model" :options="options" placeholder="Choose a model" />
    </div>

    <p class="relative rounded-full bg-surface/90 px-3.5 py-1 text-caption text-muted-foreground">
      Selected: <span class="font-medium text-foreground">{{ model ?? 'None' }}</span>
    </p>
  </div>
</template>
