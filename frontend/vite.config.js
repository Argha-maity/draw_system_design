import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// changeOrigin stays false so the API sees these as same-origin requests.
const proxy = { '/api': { target: 'http://localhost:9000', changeOrigin: false } }

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173, proxy },
  preview: { port: 4173, proxy },
})
