/** Collects what a page's graphics card refuses. One refused texture or shader can empty the whole picture while everything else still says ok, so every test of the realistic picture must end with none. */
export function gpuErrors(pg) { const l = []; pg.on('console', (m) => { if (m.type() === 'error' && /WebGPU|WGSL|GPUValidation|Invalid (Render|Texture|Bind|Command|Shader)/.test(m.text())) l.push(m.text().split('\n')[0].slice(0, 260)); }); return l; }
/** Prints the first ones; true if there were any. */
export function refused(l) { if (l.length) console.log(`FAIL  the graphics card refused ${l.length} things, first:\n      ` + [...new Set(l)].slice(0, 3).join('\n      ')); return l.length > 0; }
