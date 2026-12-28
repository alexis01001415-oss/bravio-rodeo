import { defineConfig } from 'vite'
import { resolve } from 'node:path'

export default defineConfig({
  base: './',
  build: {
    rolldownOptions: {
      input: { inicio: resolve('index.html'), preguntas: resolve('preguntas.html') },
    },
    chunkSizeWarningLimit: 700,
  },
})
