<script setup lang="ts">
import { ref } from 'vue'
import {
  GlassMenu,
  GlassMenuCheckboxItem,
  GlassMenuContent,
  GlassMenuGroup,
  GlassMenuItem,
  GlassMenuLabel,
  GlassMenuRadioGroup,
  GlassMenuRadioItem,
  GlassMenuSeparator,
  GlassMenuShortcut,
  GlassMenuSub,
  GlassMenuSubContent,
  GlassMenuSubTrigger,
  GlassMenuTrigger,
} from '@/components/liquid-glass/glass-menu'

const showGrid = ref(true)
const viewMode = ref('compact')
</script>

<template>
  <div class="relative flex min-h-72 items-center justify-center overflow-hidden rounded-2xl bg-[#f1f2f6] p-8 dark:bg-[#14151a]">
    <div aria-hidden="true" class="pointer-events-none absolute inset-0 flex items-center justify-center gap-5">
      <div class="h-40 w-32 rounded-3xl bg-[#2563eb]" />
      <div class="h-44 w-32 rounded-3xl bg-[#ec4899]" />
      <div class="h-36 w-32 rounded-3xl bg-[#14b8a6]" />
    </div>

    <div class="relative">
      <GlassMenu>
        <GlassMenuTrigger>View options</GlassMenuTrigger>
        <GlassMenuContent>
          <GlassMenuGroup>
            <GlassMenuLabel>Canvas</GlassMenuLabel>
            <GlassMenuCheckboxItem v-model:checked="showGrid" value="grid">
              Show alignment grid
              <GlassMenuShortcut>⌘G</GlassMenuShortcut>
            </GlassMenuCheckboxItem>
          </GlassMenuGroup>

          <GlassMenuSeparator />

          <GlassMenuRadioGroup v-model="viewMode">
            <GlassMenuLabel>Density</GlassMenuLabel>
            <GlassMenuRadioItem value="comfortable">Comfortable</GlassMenuRadioItem>
            <GlassMenuRadioItem value="compact">Compact</GlassMenuRadioItem>
          </GlassMenuRadioGroup>

          <GlassMenuSeparator />

          <GlassMenuSub>
            <GlassMenuSubTrigger>Export as…</GlassMenuSubTrigger>
            <GlassMenuSubContent>
              <GlassMenuItem value="vue">Vue SFC</GlassMenuItem>
              <GlassMenuItem value="json">Registry JSON</GlassMenuItem>
            </GlassMenuSubContent>
          </GlassMenuSub>
        </GlassMenuContent>
      </GlassMenu>
    </div>
  </div>
</template>
