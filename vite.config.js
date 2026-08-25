import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: process.env.VERCEL ? '/' : '/portfolio/',
  plugins: [react()],
  server: {
    host: true,
    open: true,
  },
})
