import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    rolldownOptions: {
      input: { main: 'index.html', satranc: 'satranc.html', satranc3d: 'satranc3d.html' },
    },
  },
})
