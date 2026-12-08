<script setup lang="ts">
import { ref } from 'vue'
import { GlassSlideToConfirm } from '@/components/liquid-glass/glass-slide-to-confirm'

const status = ref('Waiting for confirmation')
const handleConfirm = async () => {
  status.value = 'Unlocking…'
  await new Promise((r) => setTimeout(r, 450))
  status.value = 'Confirmed at ' + new Date().toLocaleTimeString()
}
</script>

<template>
  <div class="relative flex min-h-60 flex-col items-center justify-center gap-5 overflow-hidden rounded-2xl bg-[#eef2f5] p-8 dark:bg-[#12161b]">
    <div aria-hidden="true" class="pointer-events-none absolute inset-0 flex items-center justify-center gap-6">
      <div class="h-24 w-40 rounded-full bg-[#22c55e]" />
      <div class="h-28 w-44 rounded-full bg-[#3b82f6]" />
      <div class="h-24 w-36 rounded-full bg-[#a855f7]" />
    </div>

    <GlassSlideToConfirm
      class="relative w-full max-w-sm"
      label="Slide to deploy"
      confirm-label="Deployed"
      reset-on-success
      :reset-delay="1800"
      :on-confirm="handleConfirm"
    />

    <p class="relative rounded-full bg-surface/90 px-3.5 py-1 text-caption text-muted-foreground">
      {{ status }}
    </p>
  </div>
</template>
