/** Where a body is found and where not. sim.ts ... --plan "import('<absolute path>/tools/ways/hide.mts').then((m) => m.default(g, [x0, x1, z0, z1, floor], [x, z], r))"
 *  For every place in the box: from how many of the free cells within r of the spot that is searched can a man see a body lying there? In per cent; ## is not free. */
export default function (g: any, [x0, x1, z0, z1, y]: number[], [px, pz]: number[], r = 5) {
  const V = g.player.pos.constructor, n = g.level.nav, eyes: any[] = [], out: string[] = []; for (let i = 0; i < n.x.length; i++) if (Math.abs(n.y[i] - y) < 0.4 && Math.hypot(n.x[i] - px, n.z[i] - pz) < r && n.x[i] > x0 && n.x[i] < x1 && n.z[i] > z0 && n.z[i] < z1) eyes.push(new V(n.x[i], y + 1.6, n.z[i]));
  out.push(`${eyes.length} cells; across x ${x0} to ${x1}`); for (let z = z0; z <= z1; z += 0.2) { let l = z.toFixed(1).padStart(6) + ' '; for (let x = x0; x <= x1; x += 0.2) { let d = 9; for (const e of eyes) d = Math.min(d, Math.hypot(e.x - x, e.z - z)); if (d > 0.35) { l += ' ##'; continue; } const p = new V(x, y + 0.8, z); l += String(Math.round((100 * eyes.filter((e) => g.level.physics.clear('sight', e, p)).length) / eyes.length)).padStart(3); } out.push(l); }
  return out.join('\n');
}
