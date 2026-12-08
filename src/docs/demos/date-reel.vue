<script setup lang="ts">
import { ref } from 'vue'
import { GlassDateReel } from '@/components/liquid-glass/glass-date-reel'

const dateTime = ref<string | null>('2026-12-08T14:30')
const timeOnly = ref<string | null>('09:45')
</script>

<template>
  <div class="flex min-h-72 flex-col items-center justify-center gap-8 rounded-2xl bg-stage p-8">
    <div class="flex flex-col items-center gap-2">
      <span class="text-caption font-medium text-muted-foreground">Date & Time</span>
      <GlassDateReel v-model="dateTime" mode="datetime" aria-label="Schedule date and time" />
    </div>

    <div class="flex flex-col items-center gap-2">
      <span class="text-caption font-medium text-muted-foreground">Time Only (12h)</span>
      <GlassDateReel v-model="timeOnly" mode="time" :hour-cycle="12" aria-label="Alarm time" />
    </div>
  </div>
</template>
