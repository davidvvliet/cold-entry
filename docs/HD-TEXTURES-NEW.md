# Painting the surfaces of the new maps on another machine

The coaches of Night Express are painted by the script on that map's own branch (`express`), not here.

| Map | File | Run | Surfaces |
|---|---|---|---|
| The Third Act | `venice_hd.py` | `build.py venice` | 27 |
| Dead Air | `tv_hd.py` | `build.py tv` | 24 |
| Flashpoint | `rig_hd.py`, `rig_more_hd.py` (enamels, gelcoat, stainless, doors) | `build.py rig rig_more` | 16 and 15 |
| High Water | `dam_hd.py`, `dam_more_hd.py` (second part: villa, church, works hall) | `build.py dam dam_more` | 15 and 9 |
| The buildings' outsides | `outside_hd.py` | `build.py outside` | 10 |
| Falls of plaster, laid as single marks on any wall | `falls_hd.py` | `build.py falls` | 1 |

All in `tools/hd-textures`. `kit_hd.py` holds what they share; `dam_hd.py` also uses rust and welds from `rig_hd.py`.

## What it needs
- Python 3.13 with `numpy` 2.2 and `Pillow` 11.2. No graphics card. About 2.5 GB of memory, one build at a time in a checkout.
- KTX-Software 4.4.2 (the program `ktx`); do not mix versions, sizes and colours change a little.
- Fonts: Arial, Arial Narrow, Times New Roman and Courier New, all bold, and Stencil (else Arial Black). `tools/textures/lib.py` looks for them on macOS and Windows. With other fonts the letters on `m8_gauge`, `m8_board` and `rig_helideck` change; look at those three.
- Windows without WSL: start Python with `-X utf8`. Paths in `HD_TREES` are then separated by `;`.

## Order of commands
```
export HD_RAW=<empty folder for originals>  HD_WORK=<temp folder>  KTX=<path of ktx>
cd tools/hd-textures
python3 fetch.py <ids of the group>       # once
HD_SKETCH=1 python3 build.py <names>      # only lit pictures, no game files
python3 look.py $HD_WORK/look sheet.jpg 2 <names>     # a sheet: left 1 m from 1 m, right 5 m
python3 build.py <names>                  # game files, and the lit pictures again
python3 check.py ; python3 docs.py        # at the end
```
| Group | `fetch.py` | `build.py` |
|---|---|---|
| tower 1 | `rosewood_veneer1 rough_linen teak_veneer` (all three groups) | `m7_enamel m7_laminate m7_leatherette m7_door_t m7_terrazzo m7_veneer m7_slats m7_acoustic` |
| tower 2 | | `m7_rounds m7_louvre m7_carpet m7_hammer m7_alu m7_door m7_cyc m7_signs` |
| tower 3 | | `m7_bay m7_vtr m7_spines m7_label m7_emblem m7_card m7_poster m7_rota` |
| opera 1 | `Marble012 Marble016 Paper001 97141 143770 plastered_wall red_bricks_04 red_plaster_weathered rough_linen rust_coarse_01 teak_veneer velour_velvet weathered_planks worn_brick_wall worn_plaster_wall` (all four groups) | `opera_stucco opera_stucco_low opera_gilt stage_boards canal_brick canal_steps canal_steps_low` |
| opera 2 | | `scene_canvas water_gate opera_ceiling backdrop_ball house_curtain gridiron opera_people` |
| opera 3 | | `canal_red canal_ochre canal_rose istria canal_window canal_window_lit canal_shutter` |
| opera 4 | | `box_door score_page` |
| rig | `brown_mud rust_coarse_01 rusty_metal_sheet` | `rig rig_more` |
| dam | the three of the rig and `dirty_concrete leaves_forest_ground mossy_rock mossy_stone_wall mud_forest plastered_wall river_small_rocks worn_brick_wall worn_plaster_wall yellow_plaster` | `dam dam_more` |
| outsides | `yellow_brick red_bricks_04 plastered_wall rust_coarse_01` | `outside`, with `HD_CLASSIC=1` also the six small pictures for the classic picture |
| falls | `red_bricks_04` | `falls` |

- Nothing exists only on the Mac: the originals are fetched (CC0, no account: Poly Haven, ambientCG, Cleveland Museum of Art; `hdsources.py` lists them), the classic drawings of the new maps lie in `new-classic/`. That folder is a copy; it goes when the builders' branches are merged. A newer checkout of a builder can be put before it with `HD_TREES=<checkout>[:<more>]`.
- On the Mac every build goes through the queue: `KIND=paint node ~/Developer/cold-entry/tools/turn.mjs python3 -I build.py ...`.
- Where a classic picture exists, the average colour is matched to it. Colour turned blue or purple next to gold or moss? Pass `mk=0` (no match) or `mk=.3` to `save()`.
- `reflect` in `save()` is the share of light a surface gives back; without it the renderer takes the brightness of the classic picture. A new or changed number means the light of that mission must be baked again, so ask first. Thunder ignores it (`src/core/hd/reflect.ts`). The Third Act has it only for `opera_terrazzo`.
- After every new classic picture (`public/tex/*.png`): `npx tsx tools/hd-means.ts`, and commit `src/core/hd/means.json` with it. Without it the picture is shown as drawn while the light bake uses the classic tone. A name with no classic picture is baked as a middle grey of about 0.17.
- Each line of the output gives the time for drawing and for encoding. `HD_SLOW=1` encodes with the old, slower settings.
- A colour map that is suddenly three to four times its old size fell back to UASTC, because the small format shifted its hue. `hdlib.py` now tries the slow settings first; if a file still jumps, compare it with the old one before you commit it. Surfaces that were halved for the castle stand in `LOW` and `LOW_RELIEF`, so painting them again keeps them small.
- Damp and algae: `noise` with an exponent of about 1.5 and a wide `ss`, never short blotches with a sharp rim: those read as camouflage.

## Who paints what, 25 December
| Map | On the Mac (tex-new) | On the PC (pc-tex) |
|---|---|---|
| The Third Act | everything still missing: front_marks, canal_steps, canal_steps_low, stage_boards, opera_gilt, opera_ceiling, canal_shutter, gridiron | nothing |
| Dead Air | everything but the leatherette | m7_leatherette |
| High Water | m8_dam, dam_concrete, dam_tide, dam_moss, dam_steel, dam_marks, m8_board, m8_gauge, m8_plate, m8_label, m8_oil, m8_lime, m8_church_wall | the rest: villa_*, river_mud, jungle_ground, m8_church_plaster, road, frond, farbank, puddle |
| The rig | the paints, inox, door, module, inner walls, foil | rig_wall, rig_deck, rig_deck_b |

No `reflect` numbers for The Third Act. Anything that belongs to a height (lines of water, damp foot, runs, falls of plaster) is a mark on a sheet of its own (`wall_falls`, `front_marks`, `dam_marks`) and never part of a repeating picture. The fields of each sheet stand in the first line of its recipe; marks read relief, roughness and occlusion.

## Sizes
- The canvas is always square, `at(name, 2048)`. `SIZES` at the top of each file gives metres: one number for a repeating tile, a pair (width, height) for one picture that is not repeated. They must equal `size` and `fit` in the builder's `src/core/materials.json`.
- `save(name, a, colour px, relief px, …)`. `density()` halves them when they exceed about 800 px a metre in colour, 420 in relief.
- A mission may load about 105 MB in all. A plain surface costs 1 to 4 MB. Relief depths are in millimetres, y runs up from the floor.
- Stains: use `veil()`. `ss(…, noise(…, 1.0))` with a narrow step gives camouflage. Boards: `planks(oldwood(…))`.

## How names are entered
`save()` writes `public/hd/tex/<name>.ktx2`, `_n` (relief), `_o` (occlusion, roughness, metal), sometimes `_h`, and its own line in `public/hd/materials.json` and in `tools/hd-textures/origin.json`. Never edit these two by hand, and never let two machines write them in the same branch at once. To bring the work home, check out the other machine's branch beside this one and run
```
python3 adopt.py <that checkout> 'rig_*'          # High Water: 'dam_*' 'm8_*' 'villa_*' river_mud jungle_ground
```

## check.py
It must end in `all good`. It finds missing files, sizes that differ from the classic, pictures whose sides are not multiples of 4, and prints the download of each mission. `--colour` also compares brightness with the classic. A name reported as `missing` has a classic picture and no realistic one yet.
