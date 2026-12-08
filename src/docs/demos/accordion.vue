<script setup lang="ts">
import { ref } from 'vue'
import {
  GlassAccordion,
  GlassAccordionClose,
  GlassAccordionContent,
  GlassAccordionItem,
  GlassAccordionNext,
  GlassAccordionPrevious,
  GlassAccordionTrigger,
} from '@/components/liquid-glass/glass-accordion'

const variant = ref<'pills' | 'tiles'>('pills')
</script>

<template>
  <div class="relative flex min-h-80 flex-col items-center justify-center gap-5 overflow-hidden rounded-2xl bg-[#f1f2f5] p-8 dark:bg-[#14151a]">
    <div aria-hidden="true" class="pointer-events-none absolute inset-0 flex items-center justify-center gap-6">
      <div class="h-52 w-36 rounded-3xl bg-[#3b82f6]" />
      <div class="h-56 w-40 rounded-3xl bg-[#ec4899]" />
      <div class="h-48 w-36 rounded-3xl bg-[#10b981]" />
    </div>

    <div class="relative flex gap-2">
      <button
        type="button"
        class="rounded-full border border-border-strong px-3.5 py-1.5 text-caption font-medium transition press"
        :class="variant === 'pills' ? 'bg-foreground text-background' : 'bg-surface text-foreground'"
        @click="variant = 'pills'"
      >
        Pills
      </button>
      <button
        type="button"
        class="rounded-full border border-border-strong px-3.5 py-1.5 text-caption font-medium transition press"
        :class="variant === 'tiles' ? 'bg-foreground text-background' : 'bg-surface text-foreground'"
        @click="variant = 'tiles'"
      >
        Tiles
      </button>
    </div>

    <div class="relative w-full max-w-md">
      <GlassAccordion :key="variant" :variant="variant" :default-value="['refraction']">
        <GlassAccordionItem value="refraction">
          <GlassAccordionTrigger>Single WebGL2 refraction pass</GlassAccordionTrigger>
          <GlassAccordionContent>
            <p class="font-semibold">Shared shader runtime</p>
            <p class="mt-2 opacity-75">
              Every capsule samples one cached DOM bitmap and synchronizes panel height on the engine frame.
            </p>
          </GlassAccordionContent>
        </GlassAccordionItem>

        <GlassAccordionItem value="ui-sdk">
          <GlassAccordionTrigger>UI SDK accessibility</GlassAccordionTrigger>
          <GlassAccordionContent>
            <p class="font-semibold">Keyboard and screen-reader parity</p>
            <p class="mt-2 opacity-75">
              Arrow navigation, focus outlines, and aria-expanded states come straight from @ui-sdk/vue.
            </p>
          </GlassAccordionContent>
        </GlassAccordionItem>

        <template v-if="variant === 'pills'">
          <GlassAccordionPrevious />
          <GlassAccordionNext />
          <GlassAccordionClose />
        </template>
      </GlassAccordion>
    </div>
  </div>
</template>
