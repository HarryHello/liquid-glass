<script setup lang="ts">
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
  GlassDialogTrigger,
} from '@/components/liquid-glass/glass-dialog'
</script>

<template>
  <div class="relative flex min-h-60 items-center justify-center gap-4 overflow-hidden rounded-2xl bg-[#f1f2f5] p-8 dark:bg-[#141519]">
    <div aria-hidden="true" class="pointer-events-none absolute inset-0 flex items-center justify-center gap-5">
      <div class="h-32 w-32 rounded-3xl bg-[#3b82f6]" />
      <div class="h-36 w-32 rounded-3xl bg-[#f97316]" />
      <div class="h-32 w-32 rounded-3xl bg-[#10b981]" />
    </div>

    <div class="relative flex flex-wrap items-center justify-center gap-4">
      <GlassDialog>
        <GlassDialogTrigger size="lg">Open dialog</GlassDialogTrigger>
        <GlassDialogContent>
          <GlassDialogTitle>Sync with upstream?</GlassDialogTitle>
          <GlassDialogDescription>
            Pure TypeScript shaders and spring kernels copy verbatim without overwriting your Vue templates.
          </GlassDialogDescription>
          <GlassDialogFooter>
            <GlassDialogClose>Cancel</GlassDialogClose>
            <GlassDialogClose variant="solid">Sync now</GlassDialogClose>
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>

      <GlassDialog alert>
        <GlassDialogTrigger size="lg" material="tinted" class="bg-[#dc2626] text-white">
          Delete snapshot
        </GlassDialogTrigger>
        <GlassDialogContent>
          <GlassDialogTitle>Delete local snapshot?</GlassDialogTitle>
          <GlassDialogDescription>
            This action removes the cached refraction pass immediately.
          </GlassDialogDescription>
          <GlassDialogFooter>
            <GlassDialogClose>Keep</GlassDialogClose>
            <GlassDialogClose variant="destructive">Delete</GlassDialogClose>
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>
    </div>
  </div>
</template>
