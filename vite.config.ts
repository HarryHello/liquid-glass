import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig, type Plugin } from 'vite'

// Generated at build/dev start via scripts/generate-registry.mjs
const registryPlugin = (): Plugin => ({
  name: 'liquid-glass-registry',
  async buildStart() {
    const mod = await import('./scripts/generate-registry.mjs')
    mod.generateRegistry()
  },
  async configureServer() {
    const mod = await import('./scripts/generate-registry.mjs')
    mod.generateRegistry()
  },
})

export default defineConfig({
  server: {
    host: '127.0.0.1',
    port: Number(process.env.PORT ?? 0),
    strictPort: false,
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  plugins: [registryPlugin(), tailwindcss(), vue()],
})
