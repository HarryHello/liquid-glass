<script setup lang="ts">
import { ref } from 'vue'
import { RangeSlider } from '@/components/liquid-glass/controls/RangeSlider'

const volume = ref(64)
const brightness = ref(42)
</script>

<template>
  <div class="flex min-h-60 flex-col items-center justify-center gap-6 rounded-2xl bg-stage p-8">
    <div class="w-full max-w-xs space-y-5">
      <RangeSlider v-model="volume" label="Volume" size="md" start-icon="sun" end-icon="moon" />
      <RangeSlider v-model="brightness" label="Accent" size="sm" color="#34C759" />
    </div>
  </div>
</template>
