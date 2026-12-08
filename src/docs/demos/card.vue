<script setup lang="ts">
import { GlassCard } from '@/components/liquid-glass/glass-card'
</script>

<template>
  <div class="relative flex min-h-72 items-center justify-center overflow-hidden rounded-2xl bg-[#f2f1f6] p-8 dark:bg-[#141418]">
    <div aria-hidden="true" class="pointer-events-none absolute inset-0 flex items-center justify-center gap-5">
      <div class="h-44 w-28 rounded-3xl bg-[#ef4444]" />
      <div class="h-52 w-32 rounded-3xl bg-[#3b82f6]" />
      <div class="h-40 w-28 rounded-3xl bg-[#eab308]" />
      <div class="h-48 w-32 rounded-3xl bg-[#10b981]" />
    </div>

    <GlassCard :blur="8" :tint="0.65" hover class="relative w-full max-w-sm rounded-3xl p-6 text-foreground">
      <p class="text-micro font-semibold tracking-wider uppercase opacity-70">Surface Glass</p>
      <h3 class="mt-1.5 text-lg font-semibold">Refracted Card</h3>
      <p class="mt-2 text-sm leading-relaxed opacity-85">
        Edges bend the bright shapes behind the card while the frosted interior keeps copy crisp.
      </p>
    </GlassCard>
  </div>
</template>
