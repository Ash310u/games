import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // relative asset paths so the build works from any sub-path (e.g. GitHub Pages)
  base: './',
  // only scan the arcade entry, not the old prototype pages in typestrike/
  optimizeDeps: { entries: ['index.html'] },
});
