import { defineConfig } from 'vite';

// Relative paths: dist/ works from any folder or host, offline.
export default defineConfig({ base: './', build: { target: 'es2022', chunkSizeWarningLimit: 2000 } });
