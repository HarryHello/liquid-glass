<script setup lang="ts">
import { ref } from 'vue'
import { Checkbox } from '@/components/liquid-glass/controls/Checkbox'

const agreed = ref(true)
const telemetry = ref(false)
const round = ref(true)
</script>

<template>
  <div class="flex min-h-56 flex-col items-center justify-center gap-5 rounded-2xl bg-stage p-8">
    <div class="flex flex-col gap-4">
      <Checkbox v-model="agreed" label="Sync upstream changes" />
      <Checkbox v-model="telemetry" label="Share frame timing metrics" />
      <Checkbox v-model="round" shape="circle" color="#34C759" label="Completed task" />
    </div>
  </div>
</template>
