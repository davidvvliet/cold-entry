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

`wall_rims` (falls_hd.py) holds broken edges to be laid along any line: rows of 80 mm for thick plaster on brick (0-7) and for missing finish (8-15, soft and stained over a third of the way), below them a salt line of 320 mm. `lime_grey` is the sandy undercoat under the finish. `brick_bare`, `lime_old` and `house_lime` are canal_brick and opera_plaster in other tones.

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

## Mission 11, the freighter (`cargo_hd.py`)
One recipe draws both looks: `python3 build.py m11_skin` makes the realistic files, `HD_CLASSIC=1` before it also makes `public/tex/<name>.png`, with coarser rivets and stitches (`SMALL`), and enters size, surface and `alpha` in `src/core/materials.json`. Afterwards `node tools/hd-cuts.mjs` and `npx tsx tools/hd-means.ts`. The names stand in `tools/hd-released.json` only once the mission is released, as with every other one.

| Name | Metres per repeat | Which way |
|---|---|---|
| m11_skin, m11_skin_b (dirty) | 1.0 | rivets every 25 mm, rows every 0.25 m, one lap joint, upright at u = 0.51; grain along u |
| m11_quilt | 2.0, sixteen pads of 0.5 m | v up. Pad in column c, row r: u from c/4 to c/4 + 0.215, v from r/4 to (r + 1)/4. Rows 0 and 1 plain, 2 stained, 3 torn |
| m11_rib | 1.0, sixteen lanes of 62.5 mm across | v along the rib, rivets down the middle of the lane |
| m11_stringer | 1.0, thirty-two lanes of 31 mm across | u along the stringer |
| m11_ply | 2.0, two sheets of 2.0 x 0.86 m | u along the walk; the sheets at v 0 to 0.43 and 0.5 to 0.93 |
| m11_ply_deck | 1.2 | grain along u, metal strip at u = 0 |
| m11_pallet | 2.0 | u along the load; the rims with their slots at v = 0 and v = 1 |
| m11_deckplate | 1.0 | any way |
| m11_cradle | 2.0 | on beams made of boxes: u = 0 and v = 0 are their edges, there the paint is knocked off |
| m11_rubber | 0.64 | ribs of one centimetre along u |
| m11_frost#blend | 1.0 | u along the edge it creeps from, v = 0 at that edge |
| m11_rime#blend | 1.0 | lies on m11_skin with the same uv, begins on its rivets |
| m11_tarp_blue, _olive, _red, _sand, _grey | 2.0 | any way |
| m11_tarp_hem#blend | 2.0 x 0.1, one picture | u along the hem, v up; repeats along u |
| m11_fleece | 0.4 | any way; matted sheepskin, for the seat |
| m11_ballmat | 0.5, one tile of 7 x 7 balls | the same measures as the prop m11_balls, whose far step it is |
| m11_bagcloth, m11_hub | 0.3, 0.64, one picture each | classic breathing bag and wheel hub, seen flat |
| m11_panel_cream, m11_panel_grey | 1.0 | v up, rubber strip at u = 0 |
| m11_wrinkle | 0.5 | any way |

Frost grows by its opacity: the alpha holds the order in which it freezes, over six halvings. `uOpacity` 0.4 shows almost nothing, 60 all of it; raise it by equal factors for an even growth.

`stochastic: [a, b]` in a line of `public/hd/materials.json` breaks up repeats in steps: the picture is moved by whole a-ths across and b-ths up, chosen by the place in the world, so rows of rivets, ribs and strips stay in line. 0 leaves that axis alone. `true` moves it freely, as before.
