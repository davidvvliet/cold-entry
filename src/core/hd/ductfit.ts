type V = [number, number, number];
export interface DuctLevel { volAt(p: V): { o: { space?: string } } | null | undefined; vols: { air: boolean; min: V; max: V; mats: { wall?: unknown }; o: { space?: string } }[] }
/** Was a file of ducts (public/hd/arch) built for this level? Every run has to lie in a duct, and every duct of sheet metal needs its run: a file from before a change would hang old sheets into new shafts. Asked by the game while loading and by tools/check-ducts.ts. */
export function ductsFit(segs: { lo: number[]; hi: number[] }[], b: DuctLevel): boolean {
  const K = [0, 1, 2], duct = (p: number[]) => b.volAt(p as V)?.o.space === 'vent';
  return segs.every((s) => duct(K.map((k) => (s.lo[k] + s.hi[k]) / 2)) && Array.from({ length: 8 }, (_, i) => duct(K.map((k) => (i >> k & 1 ? s.hi[k] - 0.06 : s.lo[k] + 0.06)))).every(Boolean))
    && b.vols.every((v) => { if (!v.air || v.o.space !== 'vent' || !String(v.mats.wall).startsWith('vent')) return true; const c = K.map((k) => (v.min[k] + v.max[k]) / 2); return b.volAt(c as V) !== v || segs.some((s) => c.every((x, k) => x > s.lo[k] - 0.02 && x < s.hi[k] + 0.02)); });
}
