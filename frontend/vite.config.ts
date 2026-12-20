import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const version = readFileSync(fileURLToPath(new URL('../VERSION', import.meta.url)), 'utf8').trim()

export default defineConfig({
  plugins: [react()],
  define: { __APP_VERSION__: JSON.stringify(version) },
  server: { proxy: { '/api': 'http://127.0.0.1:8000' } },
  // maplibre-gl v6 resolves its worker next to its own module; pre-bundling breaks that path.
  optimizeDeps: { exclude: ['maplibre-gl'] },
  build: {
    // Keep font files on this origin under the strict font-src policy.
    assetsInlineLimit: 0,
    rolldownOptions: {
      // The map engine is one large library that changes rarely; its own chunk stays cached.
      output: {
        codeSplitting: { groups: [{ name: 'maplibre', test: /node_modules[\\/]maplibre-gl/ }] },
        // MapLibre's module worker imports an .mjs plugin but evaluates any other script as a
        // string, which the server's Content-Security-Policy forbids; the RTL plugin runs as a module.
        assetFileNames: (asset) =>
          asset.names.some((name) => name.startsWith('mapbox-gl-rtl-text'))
            ? 'assets/[name]-[hash].mjs'
            : 'assets/[name]-[hash][extname]',
      },
    },
    // maplibre-gl alone is about 1 MB minified and cannot be split further.
    chunkSizeWarningLimit: 1100,
  },
})
