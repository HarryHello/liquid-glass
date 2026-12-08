<script setup lang="ts">
import { ref } from 'vue'
import { GlassButton } from '@/components/liquid-glass/glass-button'
import { toast } from '@/components/liquid-glass/glass-toast'

const n = ref(1)

const notify = () => {
  const index = n.value++
  toast.success({
    title: `Snapshot #${index} saved`,
    description: 'Press the stack to expand notifications or swipe away.',
  })
}

const notifyPromise = () => {
  toast.promise(new Promise<string>((resolve) => setTimeout(() => resolve('v3.2.4'), 900)), {
    loading: { title: 'Checking upstream…', description: 'Inspecting pure-TS core files.' },
    success: (ver) => ({ title: `Synced with ${ver}`, description: 'All WebGL2 modules match.' }),
    error: { title: 'Check failed' },
  })
}
</script>

<template>
  <div class="relative flex min-h-60 items-center justify-center overflow-hidden rounded-2xl bg-[#f1f2f5] p-8 dark:bg-[#141519]">
    <div aria-hidden="true" class="pointer-events-none absolute inset-0 flex items-center justify-center gap-5">
      <div class="h-32 w-32 rounded-3xl bg-[#10b981]" />
      <div class="h-36 w-36 rounded-3xl bg-[#3b82f6]" />
      <div class="h-32 w-32 rounded-3xl bg-[#f59e0b]" />
    </div>

    <div class="relative flex flex-wrap items-center justify-center gap-3">
      <GlassButton size="lg" :on-click="notify">Push toast</GlassButton>
      <GlassButton size="lg" material="tinted" class="bg-[#2563eb] text-white" :on-click="notifyPromise">
        Promise toast
      </GlassButton>
    </div>
  </div>
</template>
