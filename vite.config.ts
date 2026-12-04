import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import compression from 'vite-plugin-compression'

// GitHub Pages has no SPA routing: a direct visit to /merchant or /admin would 404.
// Pages serves 404.html for unknown paths, so ship a copy of index.html under that
// name and let React Router render the right page.
const spaFallback = (): Plugin => ({
  name: 'spa-fallback-404',
  apply: 'build',
  enforce: 'post',
  generateBundle(_options, bundle) {
    const index = bundle['index.html']
    if (index?.type === 'asset') {
      this.emitFile({ type: 'asset', fileName: '404.html', source: index.source })
    }
  },
})

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    spaFallback(),
    // Generate gzip compressed assets (.gz) for servers that support it
    compression({ algorithm: 'gzip', ext: '.gz', threshold: 1024 }),
    // Generate brotli compressed assets (.br) — smaller than gzip
    compression({ algorithm: 'brotliCompress', ext: '.br', threshold: 1024 }),
  ],
  base: '/',
  build: {
    chunkSizeWarningLimit: 1000,
  },
})
