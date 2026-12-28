// npx tsx tools/test-kinds.ts   Is every material lit as what it is? The realistic look treats cloth, skin, leaves, hair and snow in ways of their own, and guesses which is which from the surface and from words in the name: so the sides of the coaches were once lit as skin, and newspapers as velvet.
// The table says which names may be lit in such a way. Whoever adds a cloth, a plant or a face writes it in here; every other name has to be plain and without sheen. If a name comes out wrong: EXACT in src/core/hd/textures.ts.
import { readFileSync } from 'node:fs'; import { guessLook, KIND } from '../src/core/hd/textures';
type Entry = { by?: Record<string, string> }; const root = new URL('..', import.meta.url).pathname, read = (f: string) => JSON.parse(readFileSync(root + f, 'utf8')) as Record<string, Entry>;
const TABLE: Partial<Record<keyof typeof KIND, string>> = {
  cloth: `fur balaclava banquet_cloth bed_linen canvas_olive carpet_blue carpet_exec carpet_exec_b carpet_office carpet_office_b curtain_green curtain_net curtain_red detail_canvas drop_linen flag_fictional house_curtain m7_acoustic m7_carpet m7_cyc opera_damask opera_people opera_velvet
    persian_rug persian_rug_b plush_blue scene_canvas shirt_blue shirt_white suit_black suit_brown suit_grey tapestry_a tapestry_b tapestry_c tapestry_d tapestry_e tarpaulin tarpaulin_b uniform_castle uniform_office_guard uniform_soldier uniform_winter upholstery velvet_red webbing wool_navy wool_olive
    m11_bagcloth m11_fleece m11_quilt m11_tarp_blue m11_tarp_grey m11_tarp_hem m11_tarp_olive m11_tarp_red m11_tarp_sand`,
  skin: 'face_a face_b face_c face_d face_e face_f skin_base candle_wax', // light goes a little way into wax and comes out beside, as it does in skin
  hair: '', // only the people of the realistic look, for this way of light has to know how each strand lies (hdPeopleMat.ts)
  leaf: 'bare_branch bare_branch_b grass_dead jungle_ground leaf m8_frond m8_jungle pine_branch pine_branch_b',
  snow: 'alps fir_snow footprint_snow snow snow_b snow_dirty snow_rock snow_rock_b snow_stone snow_stone_b snowflake',
};
const want = new Map<string, string>(), bad: string[] = [], names = Object.fromEntries(Object.entries(KIND).map(([k, n]) => [n, k])) as Record<number, string>;
for (const [k, l] of Object.entries(TABLE)) for (const n of l.trim().split(/\s+/).filter(Boolean)) { if (want.has(n)) bad.push(`${n}: twice in the table`); want.set(n, k); }
const classic = read('src/core/materials.json'), hd = read('public/hd/materials.json'), twins = new Set(Object.values(hd).flatMap((e) => Object.values(e.by ?? {}))); // the same sign in another language: only its pictures are used, the look is that of the first name
const all = [...new Set([...Object.keys(classic), ...Object.keys(hd).filter((n) => !twins.has(n))])].filter((n) => !n.startsWith('$'));
for (const n of all) {
  const l = guessLook(n), is = n.startsWith('snow') ? 'snow' /* as materials.ts has it */ : names[l.kind], to = want.get(n) ?? 'plain';
  if (is !== to) bad.push(`${n}: lit as ${is}, the table says ${to}`); else if (is !== 'cloth' && l.sheen) bad.push(`${n}: ${is}, yet with the sheen of cloth (${l.sheen})`);
}
for (const n of want.keys()) if (!all.includes(n) && !n.startsWith('m11_') /* mission 11 is still on a branch of its own */) bad.push(`${n}: in the table, but no such material`);
console.log(bad.length ? bad.join('\n') : `${all.length} materials, all lit as what they are`); process.exit(bad.length ? 1 : 0);
