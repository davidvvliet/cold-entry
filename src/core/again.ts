/**
 * The website refuses a file now and then for a moment (503, 429) although it is there. Asking again a little later is all it takes, so nobody should ever read "could not load" for that.
 * patient(): every fetch of our own files asks again by itself. again(): the same for parts of the program, which the browser imports without asking us.
 */
const WAIT = [0.4, 0.8, 1.6, 3, 5], pause = (s: number) => new Promise((r) => setTimeout(r, s * 1000 * (0.8 + Math.random() * 0.4)));
function patient() {
  const ask = window.fetch.bind(window);
  window.fetch = async (what, how) => {
    const u = new URL(typeof what === 'string' ? what : what instanceof URL ? what.href : what.url, location.href); if (u.origin !== location.origin || (how?.method ?? 'GET') !== 'GET' || what instanceof Request) return ask(what, how);
    for (let i = 0; ; i++) {
      try { const r = await ask(what, how); if (i >= WAIT.length || (r.status !== 429 && r.status < 500)) return r; } catch (e) { if (i >= WAIT.length || how?.signal?.aborted) throw e; }
      await pause(WAIT[i]);
    }
  };
}
if (typeof window !== 'undefined' && !('patient' in window)) { Object.assign(window, { patient: true }); patient(); try { sessionStorage.removeItem('ce-again'); } catch { /* not allowed: fine */ } }
/**
 * A browser remembers that it could not get a part of the program and does not ask a second time. So the part is fetched like any other file first, with patience; the import then finds it in the browser's store.
 * name: a word in the names of the parts wanted.
 */
const got = new Map<string, Promise<unknown>>();
export async function again<T>(name: RegExp, load: () => Promise<T>): Promise<T> {
  const all = (window as { ceParts?: string[] }).ceParts ?? [], get = (f: string) => { let g = got.get(f); if (!g) got.set(f, g = fetch(import.meta.env.BASE_URL + f).then((r) => r.arrayBuffer()).catch(() => got.delete(f))); return g; };
  await Promise.all(all.filter((f) => name.test(f)).map(get)); return load();
}
