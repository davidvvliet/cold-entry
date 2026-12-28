import { defineConfig } from 'vite';
import { existsSync } from 'node:fs';
import { parts } from './tools/parts';
const pages = ['index.html', 'snd-test.html', 'view.html'].filter((p) => existsSync(p));
export default defineConfig({
  base: '/cold-entry/',
  plugins: [parts()],
  resolve: { dedupe: ['three'] },
  // Every package file the sources import. One found only while a page loads makes the dev server pack all of them again under new addresses, and that page has three.js twice (it is told to reload, but hmr is off).
  optimizeDeps: { include: ['three', 'three/webgpu', 'three/tsl', 'three/examples/jsm/loaders/KTX2Loader.js', 'three/examples/jsm/loaders/GLTFLoader.js', 'three/examples/jsm/libs/meshopt_decoder.module.js', 'three/examples/jsm/utils/BufferGeometryUtils.js', 'three/examples/jsm/objects/Reflector.js', 'three-mesh-bvh'] },
  server: { port: 5199, strictPort: true, hmr: false },
  build: { target: 'es2022', rollupOptions: { input: pages.filter((p) => p === 'index.html') } },
});
