<script setup lang="ts">
import { ref } from 'vue'
import { GlassBadge } from '@/components/liquid-glass/glass-badge'

const count = ref(1)
</script>

<template>
  <div class="relative flex min-h-56 flex-wrap items-center justify-center gap-4 overflow-hidden rounded-2xl bg-[#f4f2ee] p-8 dark:bg-[#161513]">
    <div aria-hidden="true" class="pointer-events-none absolute inset-0 flex items-center justify-center gap-5">
      <div class="h-32 w-36 rounded-3xl bg-[#14b8a6]" />
      <div class="h-36 w-36 rounded-3xl bg-[#e11d48]" />
      <div class="h-28 w-32 rounded-3xl bg-[#eab308]" />
    </div>

    <div class="relative flex flex-wrap items-center justify-center gap-3">
      <GlassBadge size="md">WebGL2</GlassBadge>
      <GlassBadge size="lg" material="tinted" class="bg-[#0284c7] text-white">Vue 3.5</GlassBadge>
      <GlassBadge size="md" interactive @click="count += 1">
        Interactive · {{ count }}
      </GlassBadge>
    </div>
  </div>
</template>
