# Objects still to make for the new missions

For whoever writes the objects of **Dead Air** (m7), **High Water** (m8) and **Flashpoint** (m9, the rig Harrow Deep). The opera and Night Express are made on the branch `props-new` in the sets `opera*.py` and `train*.py`: do not write those again. Everything that exists already is listed in [HD-PROPS.md](HD-PROPS.md); search there first.

The bar: a player stands 1.5 m from it. It must read as the real thing of its year, with its real proportions, the way it is really put together, softened edges, wear where hands and feet go, and the right materials.

## How a piece is made

One builder in Blender Python per piece, in `tools/hd-props/sets/<set>.py`. Use sets of your own: `air.py`, `rig.py`, `dam.py` (and `air2.py` ... when a file grows past about 200 lines).

```python
from kit import *
from registry import prop
@prop('rig', [{}, {'on': True}], on='floor', views=[dict(az=30, el=15), dict(az=20, el=20, m=(0, 1, 0), close=1.2)], lod=(.42, .14))
def m9_diesel(P, o):
    """one line on what it is and what shows its age: it goes into the catalogue"""
    P.tess = 0
    P.box((2.6, .22, 1.1), (0, .11, 0), m('paint', '#4c5a52', .45, wear=.5, chip=.03, grime=1.2), b=.006)
```

- **The name of the function is the name of the piece in the game**: the same name as in the mission's `b.prop('...')`. That is all the registering there is; the game draws the classic piece until the realistic one exists.
- **Variants**: the list holds the option sets that deserve a mesh of their own; the first is the default. Only options that change the shape or are plainly visible.
- **Frame**: metres, +Y up, front +Z, origin on the floor in the middle. `on='wall'`: the wall is z = 0. `on='ceiling'`: it hangs down from y = 0. Origins that differ are given in the lists.
- **Size**: within 3 cm of the classic piece on every side (the game accepts 5 cm). People walk, hide and shoot by the classic colliders, so nothing solid may stick out beyond them. Moving parts and lit glass that are pieces of their own keep their places.
- `views`: camera angles of the test pictures (`m` = point looked at, `close` = metres of picture width). `lod`: share of triangles kept in the two farther versions.

### Kit (`tools/hd-props/kit.py`)

| Call | Use |
|---|---|
| `P.box(size, at, mt, b=, seg=, rot=, taper=)` | box with softened edges; `b` is the bevel in metres |
| `P.cyl(r, h, at, mt, 'x'/'y'/'z')`, `P.ring(r, w, h, at, mt, axis)`, `P.ball(r, at, mt)` | round parts, `at` is the middle |
| `P.lathe([(r, y), ...], at, mt, axis, seg=)` | anything turned. Outline from the axis outwards and back |
| `P.extrude(outline, depth, at, mt, rot=, holes=)` | plate or casting from an outline, `holes` run the other way round (`[::-1]`) |
| `P.sweep(section, path, mt, up=, scale=lambda t: number, closed=)`, `P.tube(path, r, mt, bend=)`, `P.bar(p, q, w, h, mt)` | profiles, pipes, struts. `scale` returns one number, not a pair |
| `P.pillow`, `P.cushion(size, at, mt, r=, puff=, sag=, piping=)`, `P.grid(fn(u, v), nu, nv, mt, thick=)` | soft shapes, sheets and cloth **by formula** |
| `P.bolt`, `P.screw`, `P.rivet`, `P.weld(path, r, mt)`, `P.cable(points, r)` | small things. Welded and bolted seams make a machine believable |
| `P.decal`, `P.mark('rust_a' ...)`, `P.touch`, `P.stain`, `P.used`, `P.warp`, `P.dent` | labels, stains, wear, bends |
| `with P.at(pos, rot_degrees, scale):` | a frame of its own; rotation is applied x, then y, then z |
| `spline`, `round_path(points, radius, n, closed)`, `rrect(w, h, r)`, `ngon`, `helix`, `lerp`, `smooth`, `linspace` | outlines and paths |

Materials: `m(name, colour, roughness, wear=, grime=, chip=)`. Names without a picture: `paint` (chips to bare metal), `lacquer`, `plain`, `metal`, `mirror`, `glass`, `glow`. Any name of `src/core/materials.json` (`galvanised`, `rust_metal`, `leather_brown`, `castle_beam`, `tread_plate` ...) gives that tiled surface. `ph_wool`, `ph_canvas`, `ph_deal` are cloth and raw timber. The surfaces of the new maps are made on the branch `tex-new`: share them.

Printed matter (labels, dials, plates, mimic board): one sheet per map, painted by `tools/hd-props/prints.py`. Add a function `air()`, `rig()`, `dam()` there like `opera()` and `train()`, run `python3 prints.py rig`, then `from trim import paper` and `paper(P, 'rig', 'name', at, rot, w=)`. Give the sheet its size in `texsize.json` (`"ph_print_rig": [2048, 256, 256]`). Texts are invented, no real brands or logos; list them in `docs/WORDING.md`.

To use a builder of another set without registering it twice: `from sets_help import imp` and `imp('smalls').bottle(P, {})`.

### Rules learned the hard way

- No cloth simulation (one sheet took six minutes): folds by formula, see `folds` in `trim.py`.
- A closed solid turns its faces outwards by itself. A single sheet does not: wind it towards the viewer, or give it `thick`.
- Curved parts need segments, flat ones do not: `P.tess = 0` for the piece, unless dirt must fade across a big flat face (`tess=.2` there).
- Do not let two flat faces lie in one plane; keep half a millimetre between them.
- Anything that lights up is `m('glow', colour)`. The lamp itself is put there by the mission.

### Budget

- Triangles after packing, nearest version: 1300 up to 16 cm, 2500 up to 40 cm, 3900 up to 80 cm, 5300 up to 1.6 m, 6800 above. Pieces one stands before get more: add them to `NEW` in `pack.mjs` (console or machine 9000 to 16000, the centrepiece of a map up to 38000). A raw model of two to five times that is right.
- A mission may load at most about 105 MB. Pictures of their own only through the shared sheets.
- Pieces that stand there more than ten times: half of the numbers above.

### Commands

On another machine, `HDP_TMP` is a work folder outside the repository and `KTX` the path of the `ktx` program (KTX-Software 4.4):

```
python3 tools/hd-props/fetch.py                          once: textures, room light, what the sets need (read its head first)
python3 tools/hd-props/prints.py rig                     the printed sheet of a map
blender -b --factory-startup --python-exit-code 1 -P tools/hd-props/build.py -- m9_diesel --look     raw data and quick pictures (Eevee)
blender -b --factory-startup --python-exit-code 1 -P tools/hd-props/build.py -- m9_diesel --shots    the same with Cycles pictures
node tools/hd-props/pack.mjs m9_diesel                   raw data -> public/hd/props, index.json, ktx2 pictures
node tools/hd-props/check.mjs m9_diesel                  holes, sizes against the classic piece
```

- Raw data is `$HDP_TMP/raw/<name>.<variant>.bin`, pictures are in `$HDP_TMP/shots`. `run.mjs` is only the queue of the shared Mac; other machines call Blender themselves.
- **`pack.mjs` writes the shared `public/hd/props/index.json`, so it runs on one machine only.** Either the raw files go to that machine, or a pack made elsewhere is merged by running `pack.mjs` again there; never merge two versions of index.json by hand.
- `trim.py` prints a line when a sheet is missing. Its gilt sheet belongs to the opera and is not needed for these three maps.
- Look at every piece from 1.5 m and from 0.5 m before it is packed, repair the worst three of each dozen, then go on. No long polishing of one piece.

---

Sizes below are width x depth x height in metres unless a line says otherwise. "Count" is how often it stands in the mission as far as known.

---

## Dead Air (m7): television tower, built 1969, seen in the eighties

Classic shapes: `src/missions/m7/kit.ts` on the branch `deadair`. Moving parts and the live glass of tubes are drawn by `screens.ts` and must keep their places; `tubes` in the kit gives the centre and size of every glass.

| Piece | Size | Count | What it is and where it stands | Already there |
|---|---|---|---|---|
| `m7_bay` | 1.70 x 0.37 x 3.20 | 1 | Patch bay in its rack, **the finest piece of the map, seen from 0.5 m**. Origin: middle of the panel, 1.30 above the floor. Painted panel, rows of labelled sockets at the places the kit gives, brass rings worn bright, cords in bundles, strips with typed names | none. `m7_plug` is the loose plug with the start of its cord |
| `m7_vtr` | 1.24 x 0.77 x 1.76 | 3 | One-inch tape machine: console with a sloping deck, head drum, guide rollers, small picture tube and wave-form tube in the bridge, meters, REC and PLAY keys. The two reels are `m7_reel`, 0.40 across, turning, a piece of their own | `tape_drive_cabinet`, `tape_recorder` for details only |
| `m7_reel` | 0.40 across | 6 | Aluminium reel with tape on it, axis Z | none |
| `m7_monitors` | 3.50 x 0.72 x 2.35 | 1 | Two rows of six monitors in a steel frame on the wall, tally lamps between, name strips, talk-back desk with a sloping front under it. Origin on the floor, back at z 0 | `monitor_wall` is another shape; use its bezels |
| `m7_console` | 1.85 x 0.99 x 1.33 | 3 | Officer's desk: small tubes in a row, a large one above, lamp panel. One wider version with six tubes | `security_console`, `control_desk` for switches |
| `m7_camera` | 2.04 x 1.68 x 2.09 with its cable | 3 | Studio colour camera on a pneumatic pedestal: lens with its hood, viewfinder, panning handles, red tally lamp, steering ring, thick cable | none |
| `m7_desk` | 2.72 x 0.84 x 1.03 | 1 | Announcer's desk with an emblem, two microphones, papers, a monitor sunk in the top | none |
| `m7_tx` | 3.20 x 1.00 x 3.85 with its pipes | 2 | Transmitter: three bays, glowing valves behind a window, meters, coolant pipes on the roof | `transformer`, `switchgear` for doors and meters |
| `control_desk` | about 2.80 wide | 2 | Shared desk with instruments | **exists**, 1.80 x 0.87 x 1.12; add the variant `w: 2.8` |
| `m7_cctv` | 0.14 x 0.39 x 0.28 | 6 | Surveillance camera on a stalk from the ceiling, turns | none |
| `m7_tapes` | 1.00 x 0.36 x 2.30 | 21 | Shelf bay of video tapes, boxes with labels on the backs. Cheap: many of them | `binders`, `bookshelf` show how |
| `m7_lift` | 1.55 x 0.07 x 2.36 | 2 | Lift doors of brushed aluminium in their frame, floor indicator | `elevator_indicator`; the tiled surface `elevator_door` |
| `m7_mirror` | 1.40 x 0.50 x 1.79 | 2 | Dressing table, mirror framed in bulbs | none |
| `m7_table` | 1.04 x 1.02 x 1.24 | 10 | Restaurant table with its four chairs standing on it upside down | none |
| `m7_bench` | 1.94 x 1.06 x 1.21 | 10 | Restaurant bench, back to back, orange leatherette, along X | none |
| `m7_davit` | 0.78 x 2.24 x 11.41 | 1 | Window cleaners' crane arm over the edge, coil of rope, the rope runs down to y -9.00. Arm towards +Z | `m3_winch` for the drum |
| `m7_scoop` | see kit | some | Studio lamp hanging from a grid tube, turned by pan and tilt. Origin at the tube | `op_lantern` in `opera3.py` is near to it |
| `m7_boom` | see kit | 1 | Microphone boom on wheels | none |
| `m7_coffee` | see kit | 1 | Coffee machine on a cupboard | `coffee_maker` is the small one |
| `m7_trolley` | see kit | 2 | Trolley with tapes under a cloth, high enough to crouch behind, along X | `drinks_trolley` for wheels |
| `m7_mast` | see kit | 1 | Lattice mast with red lamps | `antenna_mast` |

Later, if time is left: `m7_exciter`, `m7_timer`, `m7_flats`, `m7_rail` (costumes), `m7_bar`, `m7_bottles`, `m7_globe` (pendant of 1969).

---

## Flashpoint (m9): oil rig Harrow Deep, North Sea, equipment of 1975 to 1982

Classic shapes: `src/missions/m9/kit.ts` on the branch `flash`. Everything is painted steel in marine grey, yellow and orange, with oil, salt and rust running from every bolt; hand rails and levers are polished by gloves.

| Piece | Size | What it is and where it stands | Already there |
|---|---|---|---|
| `m9_bop` | 2.6 x 2.6 x 4.6 | Blowout preventer: stacked rams with their bonnets and studs, annular preventer on top, choke and kill lines with valves, frame, hydraulic hoses. Origin under it. One of the two centrepieces | none |
| `m9_rotary` | 2.4 x 2.4 x 0.25 | Rotary table in the drill floor: turntable, master bushing, slips, drive guard | none |
| `m9_drawworks` | 4.6 x 2.4 x 2.3 | Winch of the derrick: drum with wire along X, chain guards, brake bands, the driller's long brake lever in front | `op_winch` and `m3_winch` for rope on a drum |
| `m9_tongs` | 1.6 long, a pair | Manual tongs hanging on their wires: jaws, latch, handles | none |
| `m9_block` | 1.3 x 0.9 x 4.2 | Travelling block with sheaves, hook and swivel. **Origin at its top**; it moves | none |
| `m9_mudpump` | 5.6 x 2.2 x 2.0 | Triplex mud pump along X: crankcase, three fluid ends, pulsation damper, belt guard, motor | `generator` for the motor |
| `m9_shaker` | 1.6 x 3.0 x 1.7 | Shale shaker: vibrating screens over a trough, springs, unbalance motor, wet grey mud; along Z | none |
| `m9_agitator` | 1.4 x 1.4 x 1.1 | Mud pit agitator: motor and gear box on a grating | `pipe_valve`, `generator` |
| `m9_diesel` | 4.4 x 1.6 x 2.1 | Diesel generator along X: V engine, radiator, turbocharger, alternator, control box | **`generator`** is 2.51 x 1.01 x 1.63; borrow its parts, but make this one larger and marine |
| `m9_crane` | cab 2.2 x 2.6 x 2.6, boom 18, pedestal 2.0 across x 4.5 | Pedestal crane. Origin at the deck, the lattice boom points along +X | none |
| `m9_boat` | 7.6 x 2.7 x 3.0 | Closed orange freefall lifeboat with its cradle: ribbed glass-fibre hull, small windows, hatch at the stern, hand lines, reflecting tape. Origin at the keel in the middle, bow +X. The other centrepiece | none |
| `m9_console` | 1.8 x 0.8 x 1.4 | Driller's console: weight indicator dial, pressure gauges, air valves with worn knobs | `control_desk` for switches |
| `m9_board` | desk and board together 3.2 x 0.9 x 2.1; the board alone 1.6 x 0.96, back at z 0 | Control desk with the painted mimic board of the gas system. Its lamps are live, drawn by `signs.ts`: keep their places | `control_desk` |
| `m9_pipes` | rack of 12; one pipe 9.2 x 0.127 | Drill pipes on a rack along X, tool joints thicker and bright, thread protectors, dope | none |
| `m9_stands` | 27.6 high | Stands of three pipes each, set back in the derrick. Mostly far away: cheap above 4 m | none |
| `m9_derrick` | see kit | Derrick: legs, girts, crosses. Origin at the well on the drill floor. Rolled sections, bolted plates; few triangles | none |
| `m9_flamelamp` | 0.09 x 0.09 x 0.26 | Flame safety lamp hanging from a hook: brass, gauze, glass. The flame is live. **Seen in the hand's reach: fine** | `lantern` is another kind |
| `m9_detector` | 0.14 x 0.12 x 0.22 | Gas detector head on a wall: cast housing, sintered cap, gland, plate. Back at z 0 | none |

Smaller, also from the kit: `m9_charge` (grey box with a clock and leads, strapped on, faces +Z), `m9_exploder` (plunger box), `m9_wheel` (hand wheel facing +Z), `m9_lever`, `m9_dinghy` (rubber boat with an outboard, bow -Z), `m9_heater` (electric heater with a glowing bar), `m9_tank`. For the wheel use the one in `pipe_valve`.

Already in the catalogue and good for the rig: `oil_drum`, `gas_cylinders`, `fire_extinguisher`, `fire_hose`, `welding_set`, `lockers`, `bunk_bed`, `mess_table_set`, `kitchenette`, `workbench_set`, `tool_board`, `cable_reel`, `dock_ladder`, `bulb_cage`, `floodlight_mast`, `switchgear`, `radio_set`, `mooring_rope`.

---

## High Water (m8): dam in the rain forest, works of the thirties, drowned church, villa

Classic shapes: `src/missions/m8/kit.ts` on the branch `water`. Every object keeps its name, origin and size. The tide line, algae and silt belong to the picture: brown below, green in the joints, lime runs.

| Piece | Size | What it is and where it stands | Already there |
|---|---|---|---|
| `dam_turbine` | 4.4 across, 5.4 high | Upright turbine set: generator housing with ribs and louvres, exciter on top, platform ring with a rail at 2.8. Centrepiece | none |
| `dam_rotor` | 2.4 across, 3.2 long | Spare rotor on timber trestles: poles with copper windings, shaft in grease paper | none |
| `dam_wheel` | 0.6 x 0.6 x 1.0 | Pedestal of a gate valve with a pointer dial | `pipe_valve` |
| `dam_wheel_rim` | 0.75 across | Its hand wheel, a piece of its own, turns on Z about its origin | the wheel of `pipe_valve`, larger |
| `dam_gauge` | 0.34 wide, 1 m a piece | Level gauge on a wall, big numerals, `n` is the metre it starts at; back at z 0. Numerals from the printed sheet | none |
| `dam_board` | 2.6 x 0.35 x 2.0 | Slate switchboard with brass instruments and knife switches | `switchgear` is younger |
| `dam_needle` | 0.42 long | Needle of a dial: pivot at the origin, points up, turns on Z | none |
| `dam_flap` | 2.0 x 0.2 x 2.4 | Round-topped flap over the outfall, hinged at the top. Origin at the bottom, back at z 0. Riveted, dripping | none |
| `dam_gate` | 3.4 x 0.35 x 3.9 | Riveted sluice gate, slides up in its guides | `gate` is another kind |
| `dam_hoist` | 1.8 x 0.9 x 1.4 | Gate hoist: gear box, chains, two levers (`dam_lever` apart) | `op_winch`, `m3_winch` |
| `dam_launch` | 5.6 x 1.9 x 1.5 | Clinker-built river launch, wheelhouse open at the back, small diesel under a box | `op_gondola` shows how a hull is made here |
| `dam_celldoor` | 0.92 x 0.05 x 2.08 | Iron-bound cell door with its bolt | `leaf_castle` |
| `dam_bars` | 1.0 x 2.1 | Barred gate | `m1_cage` |
| `dam_inlet` | flange 1.3 across, 0.7 out | Pipe mouth in a wall. Origin in the middle of the pipe, on the wall | none |
| `dam_bulkhead` | 0.92 x 0.09 x 2.08 | Watertight door: six dogs, wheel in the middle, rubber seal | `frame_steel` for its frame |
| `dam_altar` | 2.2 x 0.9 x 1.1 | Stone altar, silted, a tide line across it | none |
| `dam_pew` | 1.8 wide | Rotten, silted pew | **`chapel_pew`** exists at 1.8: make it a variant, sagging and grey |
| `dam_bell` | 0.9 across | Bronze bell in its yoke, green | none |
| `dam_palm` | 6 to 9 high | Palm: ringed trunk, fronds as folded strips with cut leaves | none |
| `dam_broadleaf` | 1.6 x 1.6 x 1.8 | Large-leaved undergrowth. Many: cheap | `potted_plant` kind `rubber` for the leaves |
| `dam_liana` | 3 to 6 long | Hanging lianas, twisted together | `mooring_rope` |
| `dam_rattan` | 0.72 x 0.78 x 0.98 | Rattan chair of the villa, woven seat, one strand broken | none |
| `dam_veranda_lamp` | 0.3 x 0.3 x 0.45 | Veranda lamp with moths | `bulb_cage` |
| `dam_shutter` | 0.6 x 2.2 | Louvred shutter, green paint, one slat gone | `venetian_blind` for the slats |

Already in the catalogue and good for the dam: `crate`, `oil_drum`, `mooring_rope`, `dock_ladder`, `workbench_set`, `lantern`, `radio_set`, `bunk_bed`, `table_lamp`, `gas_cylinders`.
