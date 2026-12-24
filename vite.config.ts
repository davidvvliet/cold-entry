import { defineConfig } from 'vite';
import { existsSync } from 'node:fs';
const pages = ['index.html', 'snd-test.html', 'view.html'].filter((p) => existsSync(p));
export default defineConfig({
  base: '/cold-entry/',
  resolve: { dedupe: ['three'] },
  optimizeDeps: { include: ['three', 'three-mesh-bvh'] },
  server: { port: 5199, strictPort: true, hmr: false },
  build: { target: 'es2022', rollupOptions: { input: pages.filter((p) => p === 'index.html') } },
});
