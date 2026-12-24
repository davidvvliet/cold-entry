#!/usr/bin/env python3
"""Regenerate docs/TEXTURES.md from origin.json and materials.json"""
import json, collections, lib
from sources import POLYHAVEN, AMBIENTCG, CLEVELAND
ART = {172571: 'Classical Turkish Carpet with the Lotto Pattern, 1600-1650', 166488: 'Turkmen Bag Face, 1800s', 149423: 'William Beechey, Portrait of a Man, c. 1800', 97156: 'Giulio Campi, Portrait of an Old Man, mid-1500s',
       166506: 'Jan Griffier, Winter Landscape, c. 1680-1718', 147464: 'Salomon van Ruysdael, Castle on a River, 1644', 152263: 'Tanzio da Varallo, Portrait of a Man, c. 1620', 154962: 'Richard Wilson, Cader Idris, with the Mawddach River, c. 1774',
       136290: 'Youth (Chateau de Chaumont set), 1512-15', 95190: 'Giovanni Francesco Romanelli, Dido and Aeneas seek shelter from a storm, 1679', 169651: 'Andrea Appiani, Portrait of a Musician, c. 1800 (frame only)'}
o = json.load(open(lib.HERE + '/origin.json')); by = collections.defaultdict(list)
for k, v in o.items(): [by[s].append(k) for s in v]
code = sorted(k for k, v in o.items() if not v); L = []
L.append(f"""# Textures

{len(o)} textures in `public/tex`, described by `src/core/materials.json`. {len(o) - len(code)} use at least one external source, {len(code)} are drawn entirely in code.

Every external source below is **CC0 1.0 (public domain dedication)**: free to use, change and redistribute, no attribution required.
- Poly Haven licence: https://polyhaven.com/license
- ambientCG licence: https://docs.ambientcg.com/license/
- Cleveland Museum of Art Open Access: https://www.clevelandart.org/open-access (each record checked for `share_license_status: CC0` at download)

## Using them
- `size` is metres per tile across the texture's width. On images that are not tiles, `fit: [width, height]` gives the real size of the whole picture in metres; map it once, 0..1.
- Image bottom is the floor for `office_wall_lower*` (skirting), `garage_wall_stripe*` (2.2 m high), `military_wall_two_tone*` (2.6 m high, colour change at 1.25 m) and `waterline_concrete`.
- Faces cover 200 x 260 mm with the eyes at 45 % of the height, hair and ears included, for front planar projection.
- `gold_frame` is a strip with its outer edge at the top; it repeats along x only. `window_city_night` and `cable_bundle` repeat along x.
- `muzzle_flash_*`, `spark`, `light_*`, `lamp_panel_on`, `crt_*`, `radar_screen`, `embers`, `stained_glass` and `window_city_night` are meant to be unlit or additive.

## Rebuilding
```
cd tools/textures
export TEX_RAW=/some/empty/dir      # about 420 MB
python3 fetch.py                    # downloads the 1K originals, one at a time
python3 build.py                    # everything, or name modules: python3 build.py castle fx
python3 check.py                    # names, sizes, alpha flags, brightness
python3 sheet.py out.png 256 $(python3 names.py castle)   # contact sheet, tiled 2x2
python3 docs.py                     # this file
```
Needs Python 3 with numpy and Pillow. Lettering uses the fonts installed on macOS, falling back to DejaVu, so signs can differ slightly on another system.

## Sources
| Source | Used in |
|---|---|""")
for i in POLYHAVEN:
    if by[i]: L.append(f"| [Poly Haven: {i}](https://polyhaven.com/a/{i}) | {', '.join(sorted(by[i]))} |")
if by['fir_twig']: L.append(f"| [Poly Haven model: fir_tree_01 (twig sheet)](https://polyhaven.com/a/fir_tree_01) | {', '.join(sorted(by['fir_twig']))} |")
for i in AMBIENTCG:
    if by[i]: L.append(f"| [ambientCG: {i}](https://ambientcg.com/a/{i}) | {', '.join(sorted(by[i]))} |")
for i in CLEVELAND:
    if by[f'cma_{i}']: L.append(f"| [Cleveland Museum of Art {i}: {ART[i]}](https://openaccess-api.clevelandart.org/api/artworks/{i}) | {', '.join(by[f'cma_{i}'])} |")
L.append(f"\n## Drawn entirely in code\n{', '.join(code)}\n\nAll names, brands, places, arms, flags and faces are invented.")
open(lib.ROOT + '/docs/TEXTURES.md', 'w').write('\n'.join(L) + '\n'); print(len(code), 'code;', [s for s in POLYHAVEN + AMBIENTCG if not by[s]], 'unused')
