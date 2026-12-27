# Faults in the shared geometry, mended together for the next bake

Seen in the realistic look. Each of these lay in geometry that both looks share, so mending it changes the fingerprint of the baked light.
**State of 27 December 2026: all of them are mended and the new light of all ten maps is in** (`npx tsx tools/check-bakes.ts`: ten ok). What is left stands under "Open", with cause and cost, first what a player notices most.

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
| Venice | band room, tables | cabbages and bread among the players | `dressed: false` | nudge gone |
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

What moved light: Check-in `ctl1` (0.8 m along its desk, the word "desk lamp" with it), `arch1`, `pool3`, `arch3`; Embassy `study1`, `study2`, `bed1`, `dine1`, emergency light of the study; Pen `u2` (0.6 m, onto its desk); Castle `bed`, `lib2`, `boat`, workbench lantern; Night Express `l7_desk` (0.2 m), `l7_bed` (hung in the air, now a wall lamp in the same corner), `l0_desk`; Dead Air `green1`, `green2`, `gen2` (floated, now on tables, 5 to 8 cm higher), `regie1`, `zgr3`; High Water `vi3`, `vi5`, `co2`; Flashpoint `mess1`, `cab1`, `rad1`; Venice, stage manager's desk (2 cm); the radio in the control room of Flashpoint; and the sliding doors of Night Express, which now stand shut in the bake. Lamps added there because rooms with shut doors were black: `l4ncrew`, `l3_pantry`, `l0_closet`, `l4_store`, `l0_blind`; the blue eyes of `3a` and `3d` are stronger.

## Open, first what a player notices most

Small: an hour, no new light. Middle: a day, or a price in every frame. Every row was looked at again in the game on 27 December 2026.

| # | Map | What one sees | Cause | Cost |
|---|---|---|---|---|
| 1 | all | a third looking-glass in one view, on Medium the second, shows a blurred picture of its room | two glasses at a time are drawn (src/core/hd/glass.ts) | middle: up to 1.6 ms a frame for one more. The three over the basins in Check-in share one picture already, so it hardly ever happens |
| 2 | Dead Air | nothing: cone and shaft of the tower below y -9 have no light grid | outside every room; they borrow the glow of the fog (`b.litAt` in `below()`) | middle, new light, and nobody would see it through the fog. Leave |
| 3 | Thunder | tongues of gravel, mud and snow end in crumbs of three triangles, classic picture only | `scattered()` in src/missions/m2/build.ts; stones one by one (`#scree`) exist in the realistic look only | none: it is how that look is drawn. Leave |
| 4 | Night Express | nothing found yet: the hinged outer doors (`s…`, `s4ms`, `rear`) still let the light of the night through in the bake, because `shut: false` leaves them out | `prepare()` in tools/bake-common.ts takes only sliding leaves with `shut: false` as shut | new light for this map; the lobbies would get darker for eyes and guards |

The last lines of src/core/hd/nudge.json (Check-in, a box on a cabinet; Thunder, a newspaper on a bed; Castle, two packs of cards; Embassy, four tumbled folders) are no faults: the realistic object is lower or higher than the classic one, so it is moved in its own look. The pile of paper at 28.85, 7.1 in Flashpoint lies well on the desk in the realistic look.

### Faces of the realistic look

Bare faces are few: the opera's people, the crew on the rig, two men on the train, sleepers in the barracks. All others wear a mask, a hood, or a hat with a scarf. Against the plastic look they have a film of oil, hair that shines along its strands, and eyes without red since 27 December. What is still missing, in the order one sees it:

| What | Where it shows | Mending |
|---|---|---|
| no light through ears and nose, edges of shadows on skin are hard and grey | side light, a lamp behind the head | a red edge where light meets shadow, reckoned from the shadow's softness; middle, up to .2 ms where a face fills the picture. Hair, beard, brows and skin as they are cost nothing that can be measured: old and new version side by side in one browser, 12 frames each in turns, 150 rounds, 1920x1080, High, nothing else of ours running (Flashpoint, the room with the film). Four bare faces at 4.6 m: new less old -0.10 ms (95 of 100 between -0.23 and +0.03); one head from the lower to the upper edge of the picture: +0.09 ms (-0.06 to +0.24); the new version against itself: +0.07 ms (-0.05 to +0.18) |
| a grey scrap with a torn edge on light cloth, at the chest or under the collar | about 1 m from the crew in Flashpoint, in some postures only | the short contact shadow (`touch()` in src/core/hd/shade.ts) looks along the screen towards the strongest lamp alone: it starts and stops at a hard edge where another lamp becomes the strongest or the look grazes a fold. Without it the scrap under the collar is gone. It serves every contact in the game, so it stays until there is a softer one |
| forehead and nose nearly white close under a bright lamp | crew1 in Flashpoint | light, hardly gloss: without any highlight the forehead goes from 228 210 192 to 227 205 183. Would need less light on skin or another exposure |
| Corti's fringe is darker below than above | from the front, lamp overhead | the cards of the fringe look down there; new shape for `crop_m2` |

Mended since, all of it by `tools/hd-people/hairline.py` (a step between make.py and pack.mjs) and the skin in src/actors/hdPeopleMat.ts:

| What it was | Now |
|---|---|
| the hairline was a cut edge, like a wig's; on the women 11 mm too high | the cap thins out over its last centimetre, the same strands go on sparser on the skin, down to single short hairs before the ears and at the nape. Where hair lies on skin is the fourth channel of the sheets `folk` and `mien` (1 = none), its colour is that of the head it belongs to |
| nobody had stubble | every third man has not shaved for some days, by his name, the others have the shadow of a shaved beard. Conductor, stewards, the general and the bodyguards are always shaved (`NEAT` in src/actors/hdPeople.ts). Where it grows is worked out from the shape of the head, `bearded()` |
| brows were a smooth band with a second dark arch above the lid | single hairs in the same place, thinning out towards the nose, lashes where the lid ends |
| a pale line in the corners of the mouth | the lining of the mouth is black, the lower lip dark where the upper one lies on it: no shadow map is that fine |
| faces close to white under a bright lamp | neither lamp nor exposure: the photographs of the skin are lit already. Foreheads threw back 46 to 63 % of the light, a fair one a good third (the light skin of a colour chart 36 %). The shader takes that out, dark skin stays as it is |

### Mended on 27 December 2026, no new light needed

| Map | What it was | Cause | Now |
|---|---|---|---|
| Night Express | curtains in dark compartments bright yellow in the classic picture | the curtains of a whole coach were one group and took the light at the middle one | every window is a group with the light of its own place, src/missions/m6/sway.ts |
| Night Express | the canvas between the coaches had large pale blots | worn uniform cloth laid over it at 1.4 m | its own surface `bellows_canvas`, folds, dust and wear where the strips are |
| Check-in | a painting where the bar of the suite has its mirror | there were no looking-glasses when it was hung | a mirror in a gilt frame that shows the room |
| Night Express | lamplight over the upper bunk of a dark compartment whose door is shut, and men saw him by it | the bake left out the sliding leaves (`shut: false`) | they count as shut, new light. Darker above all: crew cabin 69.65, compartments 104.65, 63.7, 46.9, 37.45, lobby of the mail van 13.3. All 42 runs won in the same time as before, Hard and Expert, seeds 1 to 3; but the robot never comes so close to being seen that the light decides, so whether it plays easier only people can tell. A sliding leaf takes the light of the side one looks at (`Level.frame`) |
| Night Express | with the doors shut five small rooms were black in the classic picture (80 to 100 % of it below 6 of 255): crew cabin 69.65, closet of the mail van 13.3, pantry 63.7, cold store 80.5, blind end of the first gangway 16.1 | no lamp of their own; they had lived on light that came through shut doors | a blue eye over the crew cabin's door, a tulip lamp in the pantry, caged lamps in the other three. Now 2 to 51 % (pantry, away from its lamp, 76 %). Guards on Hard see a man walking in the crew cabin from 5.0 m (7.2 before the doors shut, 3.0 after), crouched and still from 2.7 (3.8, 1.6). Dark on purpose: the ducts, and the couchettes with blinds or window, each with its blue eye |
| Night Express | in the realistic look bright stripes with a speckled edge on wall and door of the crew cabin and in the closet of the van | lamplight of the next room (`l4_56`): a shelf before the partition hides it from the lamp's shadow picture, which keeps only the first thing it meets | a lamp in a room beside the corridor lights nothing beyond the two partitions of that room: `ENDS` in src/core/hd/lamps.ts. Eight views elsewhere on the train are unchanged |
| Flashpoint | control room: a radio inside a cardboard box, its aerial looking out | both stood on the same cabinet | the radio stands on the lockers beside it, in both looks |
| Venice | copper pots under the tables of the band room | they belonged to the realistic table even without its dressing | with `dressed: false` they are gone |
