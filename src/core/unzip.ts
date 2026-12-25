/** A file as bytes, unpacked if it is gzipped. Models are packed when the site is published (tools/hd-files.mjs --prune), whatever the server does; as they lie in public/ they are plain. */
export async function bytes(u: string): Promise<ArrayBuffer> {
  const r = await fetch(u); if (!r.ok || (r.headers.get('content-type') ?? '').includes('html')) throw new Error(`${r.status} ${u}`); const b = await r.arrayBuffer(), h = new Uint8Array(b, 0, Math.min(2, b.byteLength));
  return h[0] === 0x1f && h[1] === 0x8b ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b;
}
