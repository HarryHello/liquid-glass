import type { Component } from 'vue'

const modules = import.meta.glob<{ default: Component }>('./demos/*.vue', { eager: true })
const rawModules = import.meta.glob<string>('./demos/*.vue', { eager: true, query: '?raw', import: 'default' })

export const DEMOS: Record<string, Component> = Object.fromEntries(
  Object.entries(modules).map(([path, mod]) => [path.replace(/^\.\/demos\/|\.vue$/g, ''), mod.default]),
)

export const DEMO_SOURCES: Record<string, string> = Object.fromEntries(
  Object.entries(rawModules).map(([path, code]) => [path.replace(/^\.\/demos\/|\.vue$/g, ''), code]),
)
