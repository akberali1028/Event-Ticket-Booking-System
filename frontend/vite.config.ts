import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The NestJS API runs on :3000; proxying keeps it same-origin, so the backend needs no CORS.
  server: { proxy: { '/api': 'http://localhost:3000' } },
})
