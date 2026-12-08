import { Comment, Fragment, Text, type StyleValue, type VNode } from 'vue'

const injectedStyles = new Map<string, HTMLStyleElement>()

/**
 * Injects a CSS stylesheet into `document.head` once per id (no-op in SSR).
 * Updates the text if HMR/content changes without adding nodes inside `[data-glass-host]`.
 */
export function ensureStyle(id: string, css: string) {
  if (typeof document === 'undefined') return
  const existing = injectedStyles.get(id) ?? document.head.querySelector<HTMLStyleElement>(`style[data-liquid-glass-style="${id}"]`)
  if (existing) {
    if (existing.textContent !== css) existing.textContent = css
    injectedStyles.set(id, existing)
    return
  }
  const style = document.createElement('style')
  style.dataset.liquidGlassStyle = id
  style.textContent = css
  document.head.appendChild(style)
  injectedStyles.set(id, style)
}

/** Flattens Vue class bindings (string, array, or object map) into a single space-separated string. */
export function normalizeClass(input: unknown): string {
  if (!input) return ''
  if (typeof input === 'string') return input.trim()
  if (Array.isArray(input)) {
    const parts: string[] = []
    for (const item of input) {
      const cls = normalizeClass(item)
      if (cls) parts.push(cls)
    }
    return parts.join(' ')
  }
  if (typeof input === 'object') {
    const parts: string[] = []
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      if (v) parts.push(k)
    }
    return parts.join(' ')
  }
  return ''
}

/** Extracts `class` and `style` from `$attrs` alongside remaining attribute bindings. */
export function splitAttrs(attrs: Record<string, unknown>): {
  className: string
  style: StyleValue | undefined
  rest: Record<string, unknown>
} {
  const { class: cls, style, ...rest } = attrs
  return {
    className: normalizeClass(cls),
    style: style as StyleValue | undefined,
    rest,
  }
}

/**
 * Combines multiple Vue template refs (`ref`, ref callback, or `props.ref` from `@ui-sdk/vue` `#render`)
 * into a single ref callback so `mergeProps` never drops one of them.
 */
export function mergeRefs(...refs: unknown[]) {
  return (el: unknown, refsMap?: Record<string, unknown>) => {
    for (const r of refs) {
      if (!r) continue
      if (typeof r === 'function') {
        ;(r as (el: unknown, refs?: Record<string, unknown>) => void)(el, refsMap)
      } else if (typeof r === 'object' && 'value' in r) {
        ;(r as { value: unknown }).value = el
      }
    }
  }
}

/**
 * Combines multiple event/callback handlers (including Vue's merged handler arrays) into a single
 * callable function. Needed because `@ui-sdk/vue` function props (`Button.onClick`, `Menu.onAction`,
 * `MenuItem.onSelect`, `Command.onAction`, `CommandItem.onSelect`, `DialogClose.action/onAction`,
 * `ToastAction.onAction`, `ToastClose.action/onAction`) call `props.onClick?.(...)` directly and
 * throw `TypeError` if Vue merges two handlers into an array. Returns the first non-undefined result
 * (preserving returned Promises for pending state).
 */
export function composeHandlers<T extends (...args: never[]) => unknown>(...handlers: unknown[]): T | undefined {
  const flat: ((...args: unknown[]) => unknown)[] = []
  const push = (item: unknown) => {
    if (!item) return
    if (Array.isArray(item)) {
      for (const sub of item) push(sub)
    } else if (typeof item === 'function') {
      flat.push(item as (...args: unknown[]) => unknown)
    }
  }
  for (const h of handlers) push(h)
  if (flat.length === 0) return undefined
  if (flat.length === 1) return flat[0] as unknown as T
  return ((...args: unknown[]) => {
    let result: unknown
    for (const fn of flat) {
      const r = fn(...args)
      if (result === undefined && r !== undefined) result = r
    }
    return result
  }) as unknown as T
}

/**
 * Flattens Fragment VNodes and drops Comment VNodes.
 * By default also drops empty/whitespace-only Text nodes unless `keepWhitespaceText` is true.
 */
export function flattenVNodes(vnodes: VNode[] | undefined, { keepWhitespaceText = false } = {}): VNode[] {
  const out: VNode[] = []
  if (!vnodes) return out
  for (const v of vnodes) {
    if (!v || v.type === Comment) continue
    if (v.type === Fragment && Array.isArray(v.children)) {
      out.push(...flattenVNodes(v.children as VNode[], { keepWhitespaceText }))
    } else if (v.type === Text) {
      const txt = typeof v.children === 'string' ? v.children : ''
      if (keepWhitespaceText ? txt.length > 0 : txt.trim().length > 0) out.push(v)
    } else {
      out.push(v)
    }
  }
  return out
}

/**
 * Extracts plain text if `vnodes` contains only `Text` nodes (after unwrapping Fragments and ignoring Comments).
 * Returns `null` if any element/component VNode is present or there is no text.
 */
export function extractPlainText(vnodes: VNode[] | undefined): string | null {
  const flat = flattenVNodes(vnodes, { keepWhitespaceText: true })
  if (flat.length === 0) return null
  let text = ''
  for (const v of flat) {
    if (v.type !== Text || typeof v.children !== 'string') return null
    text += v.children
  }
  return text
}
