import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

// INTERNAL, CONFIDENTIAL tool: provider profitability. Separate entry, separate output (dist-internal/).
// Never deploy dist-internal/ next to the client site. Serve it locally or behind real server auth
// (see scripts/serve-internal.mjs and docs/DEPLOY.md).
export default defineConfig({
  root: fileURLToPath(new URL('./internal', import.meta.url)),
  base: './',
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: { outDir: fileURLToPath(new URL('./dist-internal', import.meta.url)), emptyOutDir: true },
  server: { port: 5199 },
});
