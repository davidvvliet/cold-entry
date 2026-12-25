import { defineConfig } from 'vite';
import { existsSync } from 'node:fs';
import { parts } from './tools/parts';
const pages = ['index.html', 'snd-test.html', 'view.html'].filter((p) => existsSync(p));
export default defineConfig({
  base: '/cold-entry/',
  plugins: [parts()],
  resolve: { dedupe: ['three'] },
  optimizeDeps: { include: ['three', 'three/webgpu', 'three/tsl', 'three/examples/jsm/loaders/KTX2Loader.js', 'three/examples/jsm/loaders/GLTFLoader.js', 'three/examples/jsm/libs/meshopt_decoder.module.js', 'three-mesh-bvh'] },
  server: { port: 5199, strictPort: true, hmr: false },
  build: { target: 'es2022', rollupOptions: { input: pages.filter((p) => p === 'index.html') } },
});
