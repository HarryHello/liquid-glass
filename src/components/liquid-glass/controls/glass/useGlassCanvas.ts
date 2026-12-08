import { onUpdated, ref, watch } from 'vue'

import type { GlassViewHandle, GlassViewSpec, GlassViewStats } from './runtime'

/**
 * Registers a canvas with the shared glass renderer. The spec is read fresh every
 * frame, so callers keep animation state in plain refs/closures and return a new spec.
 */
export function useGlassCanvas(getSpec: () => GlassViewSpec) {
  const canvasRef = ref<HTMLCanvasElement | null>(null)
  let handle: GlassViewHandle | null = null

  watch(
    canvasRef,
    (canvas, _, onCleanup) => {
      if (!canvas) return
      let disposed = false
      // The renderer loads lazily: it is the control's own chunk, fetched when one is on the page.
      import('./runtime')
        .then(({ getGlassRuntime }) => getGlassRuntime())
        .then((runtime) => runtime.createView(canvas, getSpec))
        .then((view) => {
          if (disposed) view.dispose()
          else handle = view
        })
        .catch((error) => console.warn('Liquid glass renderer unavailable', error))
      onCleanup(() => {
        disposed = true
        handle?.dispose()
        handle = null
      })
    },
    { flush: 'post', immediate: true },
  )

  // Any Vue render (new props, theme, size) repaints once.
  onUpdated(() => {
    handle?.invalidate()
  })

  const invalidate = () => handle?.invalidate()
  /** Running totals of GPU passes for this canvas (zero until the renderer is up). */
  const stats = (): GlassViewStats => handle?.stats() ?? { renders: 0, ms: 0 }
  return { canvasRef, invalidate, stats }
}
