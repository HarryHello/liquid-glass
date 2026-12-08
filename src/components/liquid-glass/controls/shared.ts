import { onMounted, ref, watch, type Ref } from 'vue'

/** Per-component theme override; omit it to follow the page (data-theme="dark" or class="dark"). */
export type Theme = 'light' | 'dark'

// Mirrors a getter/prop into local state so a component stays interactive on the
// canvas without a handler, yet still follows the prop when it changes.
export function useSyncedState<T>(source: () => T, onChange?: (value: T) => void) {
  const state = ref(source()) as Ref<T>
  watch(source, (next) => {
    state.value = next
  })
  const update = (next: T) => {
    state.value = next
    onChange?.(next)
  }
  return [state, update] as const
}

export const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3291FF]'

// Tracks an element's border-box size (0 × 0 until mounted).
export function useElementSize<T extends HTMLElement>() {
  const elRef = ref<T | null>(null)
  const size = ref({ width: 0, height: 0 })
  onMounted(() => {
    // Initial sync happens in watch below once elRef is bound.
  })
  watch(
    elRef,
    (el, _, onCleanup) => {
      if (!el) return
      const update = () => {
        size.value = { width: el.offsetWidth, height: el.offsetHeight }
      }
      update()
      const observer = new ResizeObserver(update)
      observer.observe(el)
      onCleanup(() => observer.disconnect())
    },
    { flush: 'post', immediate: true },
  )
  return [elRef, size] as const
}
