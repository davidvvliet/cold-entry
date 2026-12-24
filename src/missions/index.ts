import type { Mission } from '../game';
/** Each mission is its own chunk, loaded when chosen. The infos here are what the menu shows. */
export const missions: { id: string; load: () => Promise<Mission> }[] = Object.entries({ ...import.meta.glob('./m[0-9]_*.ts'), ...(import.meta.env.DEV ? import.meta.glob('./t[0-9]_*.ts') : {}) }).sort(([a], [b]) => a.localeCompare(b)).map(([k, f]) => ({ id: k.slice(2, -3), load: f as () => Promise<Mission> }));
