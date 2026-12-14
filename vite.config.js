import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Served from https://namistryy.github.io/css490project/
  base: '/css490project/',
})
