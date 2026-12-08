<script setup lang="ts">
import { ref } from 'vue'
import { Switch } from '@/components/liquid-glass/controls/Switch'

const notifications = ref(true)
const reduceMotion = ref(false)
</script>

<template>
  <div class="flex min-h-56 flex-col items-center justify-center gap-5 rounded-2xl bg-stage p-8">
    <div class="flex flex-col gap-4">
      <Switch v-model:checked="notifications" label="Notifications" size="md" />
      <Switch v-model:checked="reduceMotion" label="High contrast tint" size="md" color="#0088ff" />
    </div>
  </div>
</template>
