/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath, URL } from 'node:url';

// Client-facing presentation. Static build (dist/) that works offline once loaded.
// The provider's internal profitability tool is a SEPARATE app (vite.internal.config.ts)
// and is never bundled here — scripts/check-bundle.mjs enforces it after every build.
export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Real Estate Intelligence — Propuesta interactiva',
        short_name: 'RE Intelligence',
        description: 'Propuesta comercial interactiva de infraestructura multiagente para inmobiliarias.',
        theme_color: '#000000',
        background_color: '#000000',
        display: 'fullscreen',
        orientation: 'any',
        start_url: './',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
      workbox: {
        globPatterns: ['**/*.{js,mjs,css,html,svg,png,woff,woff2,json}'],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        navigateFallback: 'index.html',
      },
    }),
  ],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: { chunkSizeWarningLimit: 1600 },
  server: { host: true },
  test: {
    include: ['src/**/*.test.ts', 'internal/src/**/*.test.ts'],
    environment: 'node',
  },
});
