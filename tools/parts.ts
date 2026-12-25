import type { Plugin } from 'vite';
/** Writes the names of the program's late parts into the page (window.ceParts), so that src/core/again.ts can fetch each of them with patience before the browser imports it. */
export const parts = (): Plugin => ({
  name: 'ce-parts', apply: 'build',
  transformIndexHtml: { order: 'post', handler: (_html, cx) => cx.bundle ? [{ tag: 'script', injectTo: 'head-prepend', children: 'window.ceParts=' + JSON.stringify(Object.values(cx.bundle).filter((c) => c.type === 'chunk' && !c.isEntry).map((c) => c.fileName)) }] : [] },
});
