import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const webRoot = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(webRoot, '..');

export default defineConfig({
  root: webRoot,
  plugins: [react()],
  server: {
    port: 5173,
    fs: {
      allow: [projectRoot],
    },
    proxy: {
      '/api': 'http://127.0.0.1:8790',
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
