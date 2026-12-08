<script setup lang="ts">
import { ref } from 'vue'
import {
  GlassDropdownMenu,
  GlassDropdownMenuContent,
  GlassDropdownMenuItem,
  GlassDropdownMenuSeparator,
  GlassDropdownMenuTrigger,
} from '@/components/liquid-glass/glass-dropdown-menu'

const lastAction = ref('None')
</script>

<template>
  <div class="relative flex min-h-72 flex-col items-center justify-center gap-5 overflow-hidden rounded-2xl bg-[#f2f1f5] p-8 dark:bg-[#15151a]">
    <div aria-hidden="true" class="pointer-events-none absolute inset-0 flex items-center justify-center gap-5">
      <div class="h-36 w-28 rounded-3xl bg-[#f59e0b]" />
      <div class="h-44 w-36 rounded-3xl bg-[#ef4444]" />
      <div class="h-36 w-28 rounded-3xl bg-[#6366f1]" />
    </div>

    <div class="relative flex flex-wrap items-center justify-center gap-4">
      <GlassDropdownMenu over="center" :on-action="(v) => (lastAction = v)">
        <GlassDropdownMenuTrigger>Actions</GlassDropdownMenuTrigger>
        <GlassDropdownMenuContent>
          <GlassDropdownMenuItem value="duplicate">Duplicate</GlassDropdownMenuItem>
          <GlassDropdownMenuItem value="rename">Rename</GlassDropdownMenuItem>
          <GlassDropdownMenuItem value="share">Share link</GlassDropdownMenuItem>
          <GlassDropdownMenuSeparator />
          <GlassDropdownMenuItem value="delete" destructive>Delete</GlassDropdownMenuItem>
        </GlassDropdownMenuContent>
      </GlassDropdownMenu>

      <GlassDropdownMenu over="edge" :on-action="(v) => (lastAction = v)">
        <GlassDropdownMenuTrigger>Edge aligned</GlassDropdownMenuTrigger>
        <GlassDropdownMenuContent align="start">
          <GlassDropdownMenuItem value="newest">Newest first</GlassDropdownMenuItem>
          <GlassDropdownMenuItem value="oldest">Oldest first</GlassDropdownMenuItem>
          <GlassDropdownMenuItem value="alphabetical">A to Z</GlassDropdownMenuItem>
        </GlassDropdownMenuContent>
      </GlassDropdownMenu>
    </div>

    <p class="relative rounded-full bg-surface/90 px-3.5 py-1 text-caption text-muted-foreground">
      Triggered: <span class="font-medium text-foreground">{{ lastAction }}</span>
    </p>
  </div>
</template>
