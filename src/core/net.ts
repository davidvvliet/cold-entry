/** The server now and then refuses a file for a moment when hundreds are asked for at once (503 from GitHub Pages). Ask again, a little later each time. Import this first: three's loaders use `fetch` as well. */
const raw = globalThis.fetch.bind(globalThis), TRIES = 5, busy = (s: number) => s === 429 || s >= 500, pause = (n: number) => new Promise((r) => setTimeout(r, 200 * 2 ** n + Math.random() * 200));
globalThis.fetch = async (what: RequestInfo | URL, o?: RequestInit) => {
  const own = (o?.method ?? (what instanceof Request ? what.method : 'GET')) === 'GET';
  for (let n = 1; ; n++) {
    try { const r = await raw(what, o); if (!own || !busy(r.status) || n >= TRIES) return r; } catch (e) { if (!own || n >= TRIES || (e as Error).name === 'AbortError') throw e; }
    await pause(n - 1);
  }
};
/** A picture, or null if it is really not there. */
export async function loadImage(src: string): Promise<HTMLImageElement | null> {
  const one = (s: string) => new Promise<HTMLImageElement | null>((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = s; });
  const i = await one(src); if (i) return i;
  try { const r = await fetch(src); if (!r.ok || !(r.headers.get('content-type') ?? '').startsWith('image')) return null; const u = URL.createObjectURL(await r.blob()), j = await one(u); URL.revokeObjectURL(u); return j; } catch { return null; }
}
