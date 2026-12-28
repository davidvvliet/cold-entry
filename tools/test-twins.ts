// npx tsx tools/test-twins.ts [mission ...]   What does a mission draw that the realistic picture leaves out? No browser, about ten seconds a map.
// The realistic picture draws only what it knows: surfaces of psMaterial, props, people, guns, and what is tagged (hdOwn, hdRing, hdTwin). Anything else with a shader of its own it passes over WITHOUT A WORD: for months the dock of One Round had no water.
// The test starts every map as the game does, tells it that the realistic picture is on, lets two seconds pass, and lists every such object by name and place, hidden ones too. Whoever adds one: give it a twin (src/core/hd/gale.ts says how) or, if the realistic picture
// has another way to show it, set `userData.classicOnly = true`, a `name`, and a line in KNOWN below. What only comes into being later in the mission cannot be met here, so the second half counts the places in the source that make such a shader.
import { execFileSync } from 'node:child_process'; import { readdirSync, readFileSync } from 'node:fs'; import { join } from 'node:path';
const root = new URL('..', import.meta.url).pathname, ids = readdirSync(root + 'src/missions').filter((f) => /^m\d+_.*\.ts$/.test(f)).map((f) => f.slice(0, -3)), ask = process.argv.slice(2), bad: string[] = [];
/** left out, and meant so: `name`, or `mission:name` */
const KNOWN: Record<string, string> = {
  sky: 'the realistic picture has a sky of its own, made from the same numbers',
};
/** left out, and a fault: they wait for their twin. Listed at every run, but they fail nothing. Take the line out when the twin is there. */
const OPEN: Record<string, string> = {
  'm2:village': 'windows far down the fjord', 'm2:searchlight beam': 'the beam that walks over the yard', 'm2:bolt glow': 'the lit cloud behind a strike', 'm2:elmo': 'the warning on the tips before a strike',
  'm8:mist': 'cards of mist on river and lake', 'm9:halos': 'the glow of every lamp in the open', 'm9:cones': 'lit rain under the floodlights', 'm9:projector beam': 'smoke of the cinema',
};
/** places in the source that make a shader (or a mirror) of their own: how many a file has, and what the realistic picture does with them */
const SOURCE: Record<string, [number, string]> = {
  'src/core/pipeline.ts': [2, 'the classic picture itself'], 'src/core/psmaterial.ts': [1, 'the surfaces, all known'], 'src/world/level.ts': [1, 'sky: has its own'], 'src/fx.ts': [1, 'rain and snow: weather.ts'],
  'src/actors/hdHound.ts': [1, 'for shadows only'], 'src/actors/hdPeople.ts': [1, 'for shadows only'], 'src/weapon/longModel.ts': [1, 'a hole in the classic gun'],
  'src/actors/testpage.ts': [1, 'a page for makers'], 'src/levelview.ts': [2, 'a page for makers'], 'src/viewer.ts': [1, 'a page for makers'], 'src/weapon/hdpage.ts': [1, 'a page for makers'], 'src/weapon/testpage.ts': [2, 'a page for makers'],
  'src/missions/m2/script.ts': [2, 'beam and village: OPEN'], 'src/missions/m2/storm.ts': [3, 'glow, St. Elmo\'s fire and the bolt itself, which comes with the strike: OPEN'],
  'src/missions/m4/water.ts': [1, 'the mirror; its twin is "open water"'], 'src/missions/m5/world.ts': [1, 'the valley: land.ts'], 'src/missions/m6/alps.ts': [1, 'hdRing: ring.ts'],
  'src/missions/m7/city.ts': [2, 'hdOwn: city.ts'], 'src/missions/m7/screens.ts': [2, 'the tubes have a twin each; the other copies pictures'], 'src/missions/m7/sky.ts': [1, 'hdOwn: city.ts'],
  'src/missions/m8/pour.ts': [2, 'hdOwn: flow.ts; the wet film is classic only'], 'src/missions/m8/puddles.ts': [1, 'classic only, the realistic floor is wet by itself'], 'src/missions/m8/sky.ts': [1, 'mist: OPEN'], 'src/missions/m8/water.ts': [2, 'the mirrors; their twins are "open water"'],
  'src/missions/m9/glow.ts': [3, 'halos, cones, projector beam: OPEN'], 'src/missions/m9/sea.ts': [2, 'hdOwn: gale.ts'],
  'src/missions/m11/below.ts': [1, 'hdOwn: below.ts'], 'src/missions/m11/camp.ts': [2, 'hdOwn: below.ts'], 'src/missions/m11/shore.ts': [1, 'hdOwn: below.ts'], 'src/missions/m11/end.ts': [2, 'NOT LOOKED AT: the dark spot under a man on the ice and the line of dawn in the well, both only at the end'],
};
const look = `(() => { g.pipe.mode = 'real'; for (let i = 0; i < 120; i++) g.step(1 / 60); const out = [], c = new THREE_.Vector3(), b = new THREE_.Box3(); g.level.scene.updateMatrixWorld(true);
  const walk = (o, seen) => { const u = o.userData; if (u.classicOnly || u.hdTwin || u.hdRing || u.hdOwn || u.person || u.hound || u.crowd || o.name.startsWith('gun:')) return; seen = seen && o.visible; const m = o.material, l = m ? (Array.isArray(m) ? m : [m]) : [];
    if (l.length && !(o.isPoints && l[0].uniforms?.hm) && !(o.isMesh && l.every((q) => q.userData?.ps))) { b.setFromObject(o); b.getCenter(c); out.push({ name: o.name, type: o.type, mat: l[0].type, seen, at: b.isEmpty() || !isFinite(c.x) ? null : c.toArray().map((q) => +q.toFixed(1)), of: Object.keys(l[0].uniforms ?? {}).slice(0, 6).join(' ') }); }
    for (const k of o.children) walk(k, seen); };
  for (const o of g.level.scene.children) walk(o, true); return 'TWINS ' + JSON.stringify(out); })()`;
let met = 0; const used = new Set<string>();
for (const id of ask.length ? ask : ids) {
  let t = ''; try { t = execFileSync('npx', ['tsx', 'tools/sim.ts', id, '--normal', '--plan', look], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { bad.push(`${id}: does not start: ${String((e as { stderr?: string }).stderr ?? e).slice(0, 400)}`); continue; }
  const row = t.split('\n').find((l) => l.startsWith('TWINS ')); if (!row) { bad.push(`${id}: no answer`); continue; }
  const list = JSON.parse(row.slice(6)) as { name: string; type: string; mat: string; seen: boolean; at: number[] | null; of: string }[], m = id.split('_')[0], groups = new Map<string, typeof list>();
  for (const q of list) { const k = q.name || `(no name) ${q.of}`; met++; groups.set(k, [...(groups.get(k) ?? []), q]); }
  for (const [k, l] of groups) { const own = `${m}:${k}`, key = KNOWN[own] || OPEN[own] ? own : KNOWN[k] ? k : ''; if (key) { used.add(key); continue; } bad.push(`${id}: "${k}" ${l.length > 1 ? l.length + ' times, ' : ''}${l[0].type}, ${l.some((q) => q.seen) ? 'to be seen' : 'hidden at the start'}, at ${l[0].at ?? 'no place of its own'}: the realistic picture leaves it out`); }
  console.log(`${id}: ${[...groups.keys()].join(', ') || 'nothing'}`);
}
if (!ask.length) {
  for (const k of [...Object.keys(KNOWN), ...Object.keys(OPEN)]) if (!used.has(k)) bad.push(`"${k}" is on the list, but the realistic picture leaves out no such thing any more: take the line out`);
  const count = new Map<string, number>(), dir = (d: string) => { for (const f of readdirSync(root + d, { withFileTypes: true })) { const p = join(d, f.name); if (f.isDirectory()) { if (p !== 'src/core/hd') dir(p); } else if (p.endsWith('.ts')) { const n = readFileSync(root + p, 'utf8').match(/new (THREE\.)?((Raw)?ShaderMaterial|Reflector|Refractor|Water|PointsMaterial|SpriteMaterial|LineBasicMaterial|MeshBasicMaterial)\(/g)?.length; if (n) count.set(p, n); } } }; dir('src');
  for (const [f, n] of count) if (!SOURCE[f]) bad.push(`${f}: ${n} shader${n > 1 ? 's' : ''} of its own, not in SOURCE: what does the realistic picture show there?`); else if (SOURCE[f][0] !== n) bad.push(`${f}: ${n} shaders of its own, SOURCE says ${SOURCE[f][0]} (${SOURCE[f][1]})`);
  for (const f of Object.keys(SOURCE)) if (!count.has(f)) bad.push(`${f}: in SOURCE, but it has none any more`);
}
for (const [k, t] of Object.entries(OPEN)) if (used.has(k)) console.log(`open: ${k}, ${t}`);
console.log(bad.length ? bad.join('\n') : `${met} objects with a shader of their own, all known`); process.exit(bad.length ? 1 : 0);
