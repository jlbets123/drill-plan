import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
// Served from GitHub Pages at https://jlbets123.github.io/drill-plan/
export default defineConfig({
  base: '/drill-plan/',
  plugins: [react()],
})
