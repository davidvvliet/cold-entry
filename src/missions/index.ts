import type { Mission } from '../game';
/** Built but not shown to players yet: only `?auto=<id>` reaches them. */
const HIDDEN: string[] = ['m11_cabin'], asked = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('auto');
/** Each mission is its own chunk, loaded when chosen. The infos here are what the menu shows. */
export const missions: { id: string; load: () => Promise<Mission> }[] = Object.entries({ ...import.meta.glob(['./m[0-9]_*.ts', './m[0-9][0-9]_*.ts']), ...(import.meta.env.DEV ? import.meta.glob('./t[0-9]_*.ts') /* the test range, for tools/hd-people/shot.mjs */ : {}) }).sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true })).map(([k, f]) => ({ id: k.slice(2, -3), load: f as () => Promise<Mission> })).filter((m) => !HIDDEN.includes(m.id) || m.id === asked);
