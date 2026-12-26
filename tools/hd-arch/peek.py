"""Pictures of a mission without a browser, in seconds, for judging shapes, gaps, faces turned the wrong way and marks on walls before the queue is asked for real ones.

python3 tools/hd-arch/peek.py m10_thirdact out.png "x,y,z,yaw,pitch" ... [--size 960x540] [--fov 74] [--cols 2]

Yaw 0 looks towards -z, 90 towards -x. Needs Pillow; KTX (path of the ktx program) for the realistic textures, otherwise the classic ones are taken. Textures are laid out once in PEEK_CACHE (default: a folder in the temporary directory).
What it does not show: light, props, people, water, anything that a mission adds in its first step."""
import json, os, subprocess, sys, tempfile
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
KTX, CACHE = os.environ.get('KTX', 'ktx'), os.environ.get('PEEK_CACHE') or os.path.join(tempfile.gettempdir(), 'cold-entry-peek')


def lay_out():
    """Every texture as plain bytes, 256 points at most (marks 1024), again when its file is newer."""
    os.makedirs(CACHE, exist_ok=True)
    table, classic = json.load(open(f'{ROOT}/public/hd/materials.json')), f'{ROOT}/public/tex'
    names = set(k for k, v in table.items() if isinstance(v, dict)) | set(f[:-4] for f in os.listdir(classic) if f.endswith('.png'))
    for k in sorted(names):
        v = table.get(k) if isinstance(table.get(k), dict) else {}
        out, want, img = f'{CACHE}/{k}', 1024 if 'marks' in k or 'falls' in k else 256, None
        src = f"{ROOT}/public/hd/tex/{v['map']}" if 'map' in v else ''
        if not os.path.exists(src): src = f'{classic}/{k}.png'
        if not os.path.exists(src): continue
        stamp = f'{os.path.getsize(src)} {os.path.basename(src)}'
        if os.path.exists(out + '.json') and json.load(open(out + '.json'))[2:] == [stamp]: continue
        if src.endswith('.ktx2'):
            level, px, tmp = 0, v.get('px', 1024), f'{CACHE}/tmp-{os.getpid()}.png'
            while px >> level > want: level += 1
            for l in (level, 0):
                try: ok = subprocess.run([KTX, 'extract', '--transcode', 'rgba8', '--level', str(l), src, tmp], capture_output=True).returncode == 0
                except FileNotFoundError: ok = False
                if ok: img = Image.open(tmp).convert('RGBA'); break
            if img is None and os.path.exists(f'{classic}/{k}.png'): img = Image.open(f'{classic}/{k}.png').convert('RGBA').transpose(Image.FLIP_TOP_BOTTOM)
        else: img = Image.open(src).convert('RGBA').transpose(Image.FLIP_TOP_BOTTOM)  # the packed ones lie upside down
        if img is None: continue
        img.thumbnail((want, want))
        with open(out + '.rgba', 'wb') as f: f.write(img.tobytes())
        with open(out + '.json', 'w') as f: json.dump([img.width, img.height, stamp], f)


def main():
    a, o = [], {'size': '960x540', 'fov': '74', 'cols': '2'}
    it = iter(sys.argv[1:])
    for x in it:
        if x.startswith('--'): o[x[2:]] = next(it)
        else: a.append(x)
    if len(a) < 3: sys.exit(__doc__)
    mission, out, cams = a[0], os.path.abspath(a[1]), a[2:]
    w, h = map(int, o['size'].split('x')); cols = min(int(o['cols']), len(cams))
    lay_out()
    raw = out + '.ppm'
    subprocess.run(['npx', 'tsx', f'{ROOT}/tools/hd-arch/peek.mts', mission, raw, CACHE, str(w), str(h), o['fov'], *cams], cwd=ROOT, check=True)
    i, sheet = Image.open(raw), Image.new('RGB', (w * cols, h * ((len(cams) + cols - 1) // cols)))
    for k in range(len(cams)): sheet.paste(i.crop((0, h * k, w, h * k + h)), (w * (k % cols), h * (k // cols)))
    sheet.save(out)


main()
