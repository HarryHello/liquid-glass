<script setup lang="ts">
import { ref } from 'vue'
import { GlassActionButton } from '@/components/liquid-glass/glass-action-button'

const resetKey = ref(0)
const withSweep = ref(false)

const publish = async () => {
  await new Promise((r) => setTimeout(r, 950))
}
</script>

<template>
  <div class="relative flex min-h-64 flex-col items-center justify-center gap-6 overflow-hidden rounded-2xl bg-[#eef1f8] p-8 dark:bg-[#13151b]">
    <div aria-hidden="true" class="pointer-events-none absolute inset-0 flex items-center justify-center gap-6">
      <div class="h-28 w-44 rounded-full bg-[#10b981]" />
      <div class="h-28 w-44 rounded-full bg-[#6366f1]" />
    </div>

    <div class="relative flex flex-col items-center gap-5">
      <GlassActionButton
        size="lg"
        :on-action="publish"
        pending-label="Publishing…"
        success-label="Published"
        :reset-key="resetKey"
        :sweep="withSweep"
      >
        Publish release
      </GlassActionButton>

      <div class="flex items-center gap-3 text-ui">
        <button
          type="button"
          class="rounded-full border border-border-strong bg-surface px-3.5 py-1.5 text-caption font-medium text-foreground press"
          @click="resetKey += 1"
        >
          Reset state
        </button>
        <label class="flex cursor-pointer items-center gap-2 rounded-full border border-border-strong bg-surface px-3.5 py-1.5 text-caption font-medium text-foreground">
          <input v-model="withSweep" type="checkbox" class="accent-brand" />
          Sweep page on success
        </label>
      </div>
    </div>
  </div>
</template>
