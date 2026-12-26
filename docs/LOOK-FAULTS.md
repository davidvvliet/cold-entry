# Faults in the shared geometry, to be mended together at the next bake

Seen in the realistic look. Each of these lies in geometry that both looks share, so mending it changes the fingerprint of the baked light: do them all, then bake once.
What could be mended in the realistic layer alone is done already and stands under "covered up": when the geometry is right, the cover can go.

## Venice (m10_thirdact)

| Where | What | Source | Covered up in the realistic look |
|---|---|---|---|
| passage from the foyer into the parterre, x ±0.95, z 16.88 to 19, y -1.2 to 1.3 | both side walls face outwards, so from inside one looks through them | `auditorium()` in src/missions/m10/build.ts | yes, `mend()` and the new entrance in src/missions/m10/repaint.ts |
| end walls of the first and last boxes, z 0.5, x ±7.4 to ±9.4, all three tiers | face the wrong way | `auditorium()` | yes, `mend()` |
| ceiling of the same passage, y 1.3 | ends at z 18.98, two centimetres before the wall at z 19: a strip of the salon's damask, y 1.3 to 2.32, shows above the way in | `auditorium()` | yes, lintel in repaint.ts |
| ground tier, bay 9 and bay 10 | the pilaster of bay 9 stands half over the way in; bay 10 has none (`if (i !== 10)`) | src/missions/m10/trim.ts | yes, pilasters in repaint.ts |
| every flat, backdrop and drape | the two narrow end faces of `sheet()` look inwards | src/missions/m10/kit.ts | yes, a second pair in `b.outer` |
| painted ceiling round the hole of the chandelier, about (0, 9.6, 9.6) | the rim is 3 cm of nothing under the slab, closed by hand | src/missions/m10/build.ts line 24 | yes |
| wardrobe, cutting table at (-8.7, 2.6, -18.35), 2.4 x 1.14 m | Ines's place `w_table` (-9, -18) lies inside the table: she stands in the middle of it, in both looks. Her place belongs at about z -17.5, outside the edge at -17.78. This is a guard's place, not only geometry: left alone here | `w_table` in src/missions/m10/people.ts, table in src/missions/m10/house.ts | no |
| box doors with a real door, passB | the frame and reveal wear `box_door`, the picture of the whole leaf, so its rails show as a step in two colours: `frame` should be a plain paint | `b.door(... frame: X.boxdoor)` in src/missions/m10/build.ts lines 91 and 167 | yes, `plaster()` in repaint.ts |
| band room, mirror at (-6.45, -2.5, -2.6) | hangs five centimetres off the wall and has no frame | src/missions/m10/dress.ts line 22 | yes, a deep frame in repaint.ts |
| band room, both tables | `kitchen_table_set`: cabbages, a rolling pin and bread among the players. Copper pots still stand on the shelf below | src/missions/m10/dress.ts line 22 | in part, src/core/hd/nudge.json takes the food away |
| arms store, ceiling | `castle_beam`, the picture of one beam, over the whole ceiling | `under()` in src/missions/m10/build.ts | yes, boards and joists in repaint.ts |

## High Water (m8_highwater)

| Where | What | Source | Covered up in the realistic look |
|---|---|---|---|
| lake side of the villa, x -23.6, z -10.62, y 12.84 to 14.46 | a strip of plaster outside runs down 25 cm deep in front of the study's window | `villa()` in src/missions/m8/dress.ts, the loop from x -25.2 in steps of 1.6 | yes, src/missions/m8/hdrooms.ts |
| crest road, twelve puddles, and one in the upper gallery at (7.6, 8, 0) | their quads have no uv, so the picture is cut off in a straight line on two sides: give them `uv` 0 to 1 | `crest()` and `upper()` in src/missions/m8/dress.ts | yes, `whole()` in src/core/hd/repaint.ts |
| vestibule, painting at (-17.6, 13.4, -3.58); bedroom, painting at (-23.2, 13.4, -4.18) | both hang across the top of a door: 1.75 m to the east there is free wall | `villa()` in src/missions/m8/dress.ts | yes, src/core/hd/nudge.json |

## The Embassy (m3_embassy)

| Where | What | Source | Covered up in the realistic look |
|---|---|---|---|
| back stair, well between the flights, x 28.1, y -3.5 to 4.4 | the balusters end in the air beside the treads: there is a gap of 20 cm between the flights and nothing under the rail | `rail()` in src/missions/m3/house.ts line 107 | yes, `strings()` in src/core/hd/rooms_m3.ts |
| openings without a door: hall to chancery (19 to 20.4, 0, 11.9), gallery to corridor (19 to 19.2, 4.4, 9.85), study to washroom (27.2 to 27.4, 4.4, 19.4) | no architrave, rails and skirting end ragged at the bare edge | src/missions/m3/house.ts, `b.opening` | yes, `cased()` in rooms_m3.ts |

## Flashpoint (m9_flashpoint)

| Where | What | Source | Covered up in the realistic look |
|---|---|---|---|
| foot of the west stair, wall at z 15.3, x 1 to 3.2, y 11 to 12.2 | the band of green plate and its dark line stop short: the wall is a block put in later and `dado()` only asks for the outer faces of the room | `dado()` in src/missions/m9/plant.ts, the block in src/missions/m9/build.ts line 30 | yes, src/missions/m9/hdrooms.ts |
