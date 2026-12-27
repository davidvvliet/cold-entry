# Faults in the shared geometry, mended together for the next bake

Seen in the realistic look. Each of these lay in geometry that both looks share, so mending it changes the fingerprint of the baked light.
**State of 26 December 2026, branch `next-bake`: all are mended but the two under "Left".** The light of all ten maps, classic and realistic, has to be computed once more (`npx tsx tools/check-bakes.ts`), and after that the robots have to run again: they ran on the old light, laid into the new layout. The covers in the realistic layer are gone where the geometry is right.

## Mended

| Map | Where | What it was | What was done | Cover |
|---|---|---|---|---|
| Venice | passage from the foyer into the parterre, x ±0.95, z 16.88 to 19 | both side walls faced outwards | turned, `auditorium()` in src/missions/m10/build.ts | `mend()` gone |
| Venice | end walls of the first and last boxes, three tiers | faced the wrong way | turned | `mend()` gone |
| Venice | ceiling of the same passage | a strip of the salon's damask, y 1.3 to 2.32, showed above the way in | a lintel closes it | lintel gone |
| Venice | ground tier, bays 9 and 10 | a pilaster stood half over the way in, bay 10 had none | bay 9 stands clear of the opening, bay 10 has both, src/missions/m10/trim.ts | gone |
| Venice | every flat, backdrop and drape | the narrow end faces of `sheet()` looked inwards | turned, src/missions/m10/kit.ts | second pair gone |
| Venice | painted ceiling round the hole of the chandelier | the rim was 3 cm of nothing | rim in the shared geometry | gone |
| Venice | wardrobe, cutting table | Ines stood in the table | her place `w_table` is (-9, -17.45) since 40e2247c, outside the edge of the table; nothing more to do | none |
| Venice | doors with a frame in the picture of a leaf | rails showed as a step in two colours | `X.frame` is plain plaster | `plaster()` gone |
| Venice | band room, mirror | hung five centimetres off the wall without a frame | on the wall, wooden frame | frame gone |
| Venice | band room, tables | cabbages and bread among the players | `dressed: false`. In the realistic look copper pots still stand on the shelf below | nudge gone |
| Venice | arms store, ceiling | the picture of one beam over the whole ceiling | boards, `castle_wood_b` | boards gone, joists stay as decoration |
| Venice | trap room, timber frame | the braces leaned the wrong way | turned, 5 cm higher | `d.fine` gone |
| High Water | lake side of the villa, x -23.6 | a strip of plaster ran down in front of the study's window | split over and under the window | gone |
| High Water | puddles on the crest and in the upper gallery | cut off in a straight line | `uv` from 0 to 1 | `whole()` gone |
| High Water | paintings of vestibule and bedroom | hung across the top of a door | 1.75 m to the east | nudge gone |
| High Water | living room and bedroom of the villa | two lamps in one another on a little round table | the one that gives the light stays, `side_table_lamp` with `lamp: false` | - |
| Embassy | back stair, well between the flights | the balusters ended in the air | a string under the rail, `string()` in src/missions/m3/kit.ts | `strings()` gone |
| Embassy | three openings without a door | no architrave, rails ended ragged | `cased()` in src/missions/m3/kit.ts, both looks | the one in rooms_m3.ts gone |
| Embassy | curtains of the ballroom and the other tall windows | cut through sill and skirting, stepped edge | hang clear of the sill, end 2 cm above the floor | - |
| Castle | bedchamber, mirror | hung half behind the panelling | above it, y 13.67 | nudge gone |
| Flashpoint | foot of the west stair | the band of green plate stopped short | `dado()` clothes blocks put in later too | gone |
| Flashpoint | corridor of the quarters, pipes | cut off the light of the tube | half a metre to the wall | nudge gone |
| Flashpoint | mess, grille `g_mess` over the end of the lamp `mess1` | the lamp lay across the grille | the lamp is 40 cm further west (33.8). Duct and grille are untouched; every route won before and after, Hard and Expert | none |
| Submarine pen | bollards | the ropes ended in the air between the posts | two turns round the post nearer to the hawse | - |
| Submarine pen | workshop | the same torpedo twice | the loose one is out | - |

## Doubles: things put on furniture that is dressed already

Found by `npx tsx tools/checks/doubles.mts [mission …]`: it compares the boxes of everything that stands in, on or over something else, with the parts of the furniture's own dressing, and also says which lamps float or stand in a surface. `npx tsx tools/hd-props/clash.ts <mission>` does the same for the realistic objects. Mended in all ten maps (see the history of `next-bake`). What the script still names was looked at and is meant so or invisible: a lamp beside the ashtray of its little table, a toolbox on the tools of an open chest, papers under a mug, the lantern under the roof of the veranda (`vi6`), a lamp over the crack between two cabinets (`arch3`).

What moved light: Check-in `ctl1` (0.8 m along its desk, the word "desk lamp" with it), `arch1`, `pool3`, `arch3`; Embassy `study1`, `study2`, `bed1`, `dine1`, emergency light of the study; Pen `u2` (0.6 m, onto its desk); Castle `bed`, `lib2`, `boat`, workbench lantern; Night Express `l7_desk` (0.2 m), `l7_bed` (hung in the air, now a wall lamp in the same corner), `l0_desk`; Dead Air `green1`, `green2`, `gen2` (floated, now on tables, 5 to 8 cm higher), `regie1`, `zgr3`; High Water `vi3`, `vi5`, `co2`; Flashpoint `mess1`, `cab1`, `rad1`; Venice, stage manager's desk (2 cm).

## Left, with the reason

| Map | Where | What | Why |
|---|---|---|---|
| Thunder | every tongue of gravel, mud and snow over another ground | flat cuts with straight edges and crumbs of three triangles | `scattered()` in src/missions/m2/build.ts thins the edge out stone by stone with `#scree`, a material only the realistic look has. The classic picture has nothing to draw it with and keeps its crumbs; both are right as they are |
| Dead Air | cone and shaft of the tower below the pod, y -9 to -46 | outside every room, so the light grid has nothing for them | `b.litAt` in `below()` is no cover but the way such scenery reads light in the realistic look. A room down there would change sound, sight and the light of the shaft for something seen only through the fog |
| Check-in | bar of the suite, mirror at (8, 1.25, 9.8) | the realistic look hangs a painting there | belongs to the work on the mirrors; left in nudge.json |
| Check-in, Thunder, Castle, Embassy | the last lines of src/core/hd/nudge.json: a box on a cabinet, a newspaper on a bed, two packs of cards, four tumbled folders | the realistic object is lower or higher than the classic one | right in one look only, so they stay there |
| Flashpoint | paper pile 28.85, 7.1 and radio 31.9, 9.5 | papers on knobs, a radio among binders | on furniture that is dressed in one look only; hardly to be seen |

## Night Express (m6_express)

| Where | What | Source | Covered up in the realistic look |
|---|---|---|---|
| all sliding doors of the compartments, seen at coach 6, bunk compartment a (104, 1.5, 0.4) | the bake leaves the leaf of a door with `shut: false` out, so the corridor lamp `l6_30` shines through the shut door: a patch of lamplight over the upper bunk in the classic picture. The realistic picture stops that light at the leaf, and shows the same patch as soon as the door is open. The game's own light (`probe`, what men see him by) is the baked one: at (104.4, 1.2, 0.5) 0.18 with the lamp and 0.07 without, although the door is shut | `slide()` in src/missions/m6/build.ts line 92 | no: it is the classic picture and the light he is seen by that are wrong. A door that knows its lamp, or leaves that take part in the bake, would mend both |
| same place, curtain of the window | bright yellow in the classic picture, also with that lamp off | src/missions/m6/dress.ts | not needed, dark in the realistic one |

## Seen, not mended, no fault of the geometry

| Where | What | What it would take |
|---|---|---|
| a third mirror in the same view, and on Medium the second | two looking-glasses at a time show the room (src/core/hd/glass.ts), on Medium one. Any others still show the blurred picture of their room | another picture, at the price of up to 1.6 ms a frame |
