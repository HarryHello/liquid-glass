<script setup lang="ts">
import { ref } from 'vue'
import { GlassButton } from '@/components/liquid-glass/glass-button'

const saved = ref(false)
const toggleSaved = async () => {
  await new Promise((r) => setTimeout(r, 550))
  saved.value = !saved.value
}
</script>

<template>
  <div class="relative flex min-h-64 flex-col items-center justify-center gap-6 overflow-hidden rounded-2xl bg-[#f3f3f6] p-8 dark:bg-[#141519]">
    <div aria-hidden="true" class="pointer-events-none absolute inset-0 flex items-center justify-center gap-4 opacity-90">
      <div class="h-36 w-28 rounded-3xl bg-[#3b82f6]" />
      <div class="h-44 w-32 rounded-3xl bg-[#f59e0b]" />
      <div class="h-32 w-28 rounded-3xl bg-[#ec4899]" />
    </div>

    <div class="relative flex flex-wrap items-center justify-center gap-4">
      <GlassButton size="lg" :on-click="toggleSaved">
        {{ saved ? 'Saved' : 'Save changes' }}
      </GlassButton>

      <GlassButton material="tinted" size="lg" class="bg-[#2563eb] text-white">
        Tinted glass
      </GlassButton>

      <GlassButton as-child size="md">
        <a href="#install">Read guide</a>
      </GlassButton>
    </div>
  </div>
</template>
