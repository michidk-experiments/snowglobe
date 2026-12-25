import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  server: { allowedHosts: [`snowglobe.${process.env.VIBEPOD_PREVIEW_DOMAIN}`] },
})
