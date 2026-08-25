import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: process.env.VERCEL || process.env.NETLIFY ? '/' : '/portfolio/',
  plugins: [react()],
  server: {
    host: true,
    open: true,
  },
})
