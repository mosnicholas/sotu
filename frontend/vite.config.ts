import path from 'node:path'
import fs from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Vite plugin that serves the pipeline's `/data` directory as static assets
 * during development.  In production the data files should be deployed
 * alongside the built app (e.g. copied into `dist/data/`).
 */
function serveDataDir(): Plugin {
  const dataRoot = path.resolve(__dirname, '../data')

  return {
    name: 'serve-data-dir',
    configureServer(server) {
      server.middlewares.use('/data', (req, res, next) => {
        const filePath = path.join(dataRoot, req.url ?? '')
        const resolved = path.resolve(filePath)

        // Prevent path traversal outside the data directory
        if (!resolved.startsWith(dataRoot)) {
          res.statusCode = 403
          res.end('Forbidden')
          return
        }

        fs.stat(resolved, (err, stats) => {
          if (err || !stats.isFile()) {
            next()
            return
          }

          const ext = path.extname(resolved).toLowerCase()
          const mimeTypes: Record<string, string> = {
            '.json': 'application/json',
            '.txt': 'text/plain; charset=utf-8',
          }
          res.setHeader('Content-Type', mimeTypes[ext] ?? 'application/octet-stream')
          fs.createReadStream(resolved).pipe(res)
        })
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), serveDataDir()],

  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },

  build: {
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          'd3': ['d3'],
          'react-vendor': ['react', 'react-dom'],
          'router': ['react-router'],
        },
      },
    },
  },
})
