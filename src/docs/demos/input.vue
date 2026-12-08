<script setup lang="ts">
import { ref } from 'vue'
import { Field, FieldLabel } from '@ui-sdk/vue/field'
import { GlassInput, GlassInputError } from '@/components/liquid-glass/glass-input'
import { GlassButton } from '@/components/liquid-glass/glass-button'

const email = ref('')
const invalid = ref(false)

const check = () => {
  invalid.value = !email.value.includes('@')
}
</script>

<template>
  <div class="relative flex min-h-72 items-center justify-center overflow-hidden rounded-2xl bg-[#f2f1f6] p-8 dark:bg-[#14151a]">
    <div aria-hidden="true" class="pointer-events-none absolute inset-0 flex items-center justify-center gap-6">
      <div class="h-36 w-32 rounded-3xl bg-[#6366f1]" />
      <div class="h-44 w-40 rounded-3xl bg-[#ec4899]" />
      <div class="h-32 w-32 rounded-3xl bg-[#06b6d4]" />
    </div>

    <form class="relative flex flex-col items-center gap-4" @submit.prevent="check">
      <Field :invalid="invalid" class="flex flex-col items-start gap-2">
        <FieldLabel class="px-2 text-xs font-semibold text-foreground">Work email</FieldLabel>
        <div class="flex items-center gap-2.5">
          <GlassInput
            v-model="email"
            type="text"
            placeholder="alex@studio.dev"
            @update:model-value="invalid = false"
          />
          <GlassButton type="submit" size="md">Verify</GlassButton>
        </div>
        <GlassInputError>Enter a valid email address with @</GlassInputError>
      </Field>
    </form>
  </div>
</template>
