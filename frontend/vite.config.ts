import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    strictPort: true,
    watch: {
      usePolling: true,
      interval: 1000,
    },
    proxy: { '/api': 'http://localhost:3000' },
  },
})
