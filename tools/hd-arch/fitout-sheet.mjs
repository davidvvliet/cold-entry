// node tools/hd-arch/fitout-sheet.mjs <mission> <out.png> [--gain 1.6] [--eval js, before every picture] [--close] [--only room,room]   One picture of every room, seen across from its emptiest corner, on one sheet with its name; prints the list of what is built in. Dev server: PORT (5200).
import { execFileSync } from 'node:child_process'; import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const [id, out] = process.argv.slice(2), g = process.argv.indexOf('--gain'), ev = process.argv.indexOf('--eval'), gain = g > 0 ? process.argv[g + 1] : '1.6', d = mkdtempSync(join(tmpdir(), 'rooms-')), run = (c, a) => execFileSync(c, a, { stdio: 'inherit' });
run('npx', ['tsx', 'tools/hd-arch/fitout-list.mts', id, process.argv.includes('--close') ? '--close' : '--views', join(d, 'v.json')]); const o = process.argv.indexOf('--only'), want = o > 0 ? process.argv[o + 1].split(',') : null, V = JSON.parse(readFileSync(join(d, 'v.json'))).filter((v) => !want || want.includes(v.room.replace(' foot', ''))); writeFileSync(join(d, 'v.json'), JSON.stringify(V)); run('node', ['tools/hd-shot.mjs', id, join(d, 'a'), ...V.map((v) => v.view), '--size', '960x540', '--frames', '60', ...(ev > 0 ? ['--eval', process.argv[ev + 1]] : [])]);
run('python3', ['-c', `
import sys, json
from PIL import Image, ImageDraw
d, out, g = sys.argv[1], sys.argv[2], float(sys.argv[3]); V = json.load(open(d + '/v.json')); c = 4 if len(V) > 12 else 3; w, h = 640, 360; o = Image.new('RGB', (c * w, -(-len(V) // c) * h)); t = ImageDraw.Draw(o)
for k, v in enumerate(V):
    m = Image.open(f'{d}/a{k}.png').convert('RGB').resize((w, h), Image.LANCZOS).point(lambda x: min(255, int(x * g))); x, y = k % c * w, k // c * h; o.paste(m, (x, y)); t.rectangle((x, y, x + 150, y + 14), fill=(0, 0, 0)); t.text((x + 4, y + 2), f"{v['room']}  {v['view'].split(',')[0]}, {v['view'].split(',')[2]}", fill=(255, 255, 0))
o.save(out); print(out, o.size)`, d, out, gain]);
