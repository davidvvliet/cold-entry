/** Follows Hadek through one evening of the robot and prints every change of what he is doing. */
import { playthrough } from '../src/bot';
export async function stuck(c: any, route: string, late: number, from: number) {
  (globalThis as any).t1late = late; (globalThis as any).location.search = `?auto=m11_cabin&route=${route}`; const g = new c.Game(c.pipe, c.input, c.m, c.skill); await g.load(() => { /* no bar */ }); g.silent = true; g.begin(null); let last = '', t0 = 0;
  g.on('note', (q: any) => console.log(`   ${g.time.toFixed(1)} NOTE ${typeof q === 'string' ? q : JSON.stringify(q).slice(0, 160)}`)); g.every(0.2, () => { if (g.time < from) return; const { men, air } = (globalThis as any).t1, m = men[0], n = m.n, s = `${n.mode} errand ${m.s.errand || '-'} ${m.s.mask}${m.s.sock} pose ${n.state.pose} stop ${n.stop} to ${JSON.stringify(m.s.to ?? null)} dead ${JSON.stringify(m.s.dead ?? [])} ${m.stage} set ${air.c.set.fore}${air.c.set.aft} rd ${+air.c.rd} path ${n.path?.length}`; if (s !== last || g.time - t0 > 60) { last = s; t0 = g.time; console.log(`${g.time.toFixed(1)} x ${n.pos.x.toFixed(2)} z ${n.pos.z.toFixed(2)} v ${n.state.speed.toFixed(1)} bottle ${m.s.bottle.toFixed(0)} ${s}`); } });
  const r = await playthrough(g, { max: 420 }); console.log(r.won, r.reason, r.log.slice(-4).join('; ')); return 'done';
}
