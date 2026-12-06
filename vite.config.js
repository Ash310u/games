import { copyFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Static hosts like GitHub Pages serve 404.html for unknown paths; make it the app
// so /games and /games/<slug> work there too.
function spaFallback() {
  return {
    name: 'spa-fallback-404',
    closeBundle() { copyFileSync('dist/index.html', 'dist/404.html'); },
  };
}

export default defineConfig({
  plugins: [react(), spaFallback()],
  // only scan the site entry, not the old prototype pages in typestrike/
  optimizeDeps: { entries: ['index.html'] },
});
