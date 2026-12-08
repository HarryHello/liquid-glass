<script setup lang="ts">
import { ref } from 'vue'
import {
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
} from '@/components/liquid-glass/glass-button-group'

const chosen = ref('Edit')
</script>

<template>
  <div class="relative flex min-h-60 flex-col items-center justify-center gap-5 overflow-hidden rounded-2xl bg-[#f1f3f6] p-8 dark:bg-[#14151a]">
    <div aria-hidden="true" class="pointer-events-none absolute inset-0 flex items-center justify-center gap-5">
      <div class="h-28 w-28 rounded-3xl bg-[#06b6d4]" />
      <div class="h-32 w-36 rounded-3xl bg-[#6366f1]" />
      <div class="h-28 w-28 rounded-3xl bg-[#f43f5e]" />
    </div>

    <GlassButtonGroup size="md" aria-label="Document actions" class="relative">
      <GlassButtonGroupItem reveal="Edit" @click="chosen = 'Edit'">
        <template #icon>
          <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
          </svg>
        </template>
      </GlassButtonGroupItem>
      <GlassButtonGroupItem reveal="Share" @click="chosen = 'Share'">
        <template #icon>
          <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="18" cy="5" r="3" />
            <circle cx="6" cy="12" r="3" />
            <circle cx="18" cy="19" r="3" />
            <path d="M8.6 13.5 15.4 17.5M15.4 6.5 8.6 10.5" />
          </svg>
        </template>
      </GlassButtonGroupItem>
      <GlassButtonGroupSeparator />
      <GlassButtonGroupItem reveal="Bookmark" @click="chosen = 'Bookmark'">
        <template #icon>
          <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
          </svg>
        </template>
      </GlassButtonGroupItem>
    </GlassButtonGroup>

    <p class="relative rounded-full bg-surface/90 px-3.5 py-1 text-caption text-muted-foreground">
      Selected tool: <span class="font-medium text-foreground">{{ chosen }}</span>
    </p>
  </div>
</template>
