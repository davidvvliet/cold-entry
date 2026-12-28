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

Small: an hour, no new light. Middle: a day, or a price in every frame. Chosen on 27 December 2026 from 250 new views in all ten maps. Not faults, though they look like it in single pictures: the glaring white mechanic in the pen (he is welding), and the folded cloth over the nose of the hoods (seen only from inside a head).

None of the ten is left.

After these ten:

| Map | What one sees | Cause | Cost |
|---|---|---|---|
| all | a third looking-glass in one view, on Medium the second, shows a blurred picture of its room | two glasses at a time are drawn (src/core/hd/glass.ts) | middle: up to 1.6 ms a frame for one more. The three over the basins in Check-in share one picture already, so it hardly ever happens |
| Night Express | nothing found yet: the hinged outer doors (`s…`, `s4ms`, `rear`) still let the light of the night through in the bake, because `shut: false` leaves them out | `prepare()` in tools/bake-common.ts takes only sliding leaves with `shut: false` as shut | new light for this map; the lobbies would get darker for eyes and guards |
| all bare faces | no light through ears and nose when a lamp stands behind the head | the shader does not know how thick the head is there | small in price, half a day |
| Flashpoint, Night Express | the fringe of the grey head is darker below than above, lamp overhead | its cards look down there; new shape for `crop_m2` | small |
| Third Act | Ugo: the hair at his temples ends in a few teeth under the wool hat, seen from half a metre | `under_m1` is cut along triangles; the hair that lies flat under the other caps (`closer`) comes through this one, it sits too tight | small |

The last lines of src/core/hd/nudge.json (Check-in, a box on a cabinet; Thunder, a newspaper on a bed; Castle, two packs of cards; Embassy, four tumbled folders) are no faults: the realistic object is lower or higher than the classic one, so it is moved in its own look. The pile of paper at 28.85, 7.1 in Flashpoint lies well on the desk in the realistic look.

### Ducts that the light grid calls bright and the walls show dark

Found on 27 December 2026 with `tools/duct-dark.mjs` while the eye was taught to get used to the dark (`Game.getUsed`). The player now sees where he goes. What is open is a question for the next bake, and somebody has to decide it: guards judge him by the grid (`level.brightness`), so in these places they may see him better than the picture tells him. The cause is not proved. A guess: light of a lamp beyond the thin wall leaks into the points of the grid.

| Map | Duct (nth volume `vent`) | From, to (x, y, z) | Grid along it, at 10, 25, 50, 75, 90 % | Picture without the eye's light, mean of 255, classic / realistic |
|---|---|---|---|---|
| Night Express | 0, `r3`, over the corridor | 51.7, 2.1, -1.4 to 64.5, 3.1, -0.5 | .46 .34 .37 .40 .50 | 7.0 / 8.3; the baked light of the walls is nought |
| Night Express | 7, `r6`, the same in the other coach | 102.1, 2.1, -1.4 to 114.9, 3.1, -0.5 | .41 .33 .51 .40 .42 | 6.4 / 8.8; the same |
| Dead Air | 11 | -7.0, 2.9, -2.5 to -4.8, 3.9, -1.5 | .80 .75 .65 .42 .17 | 11.1 / 7.2 |
| Dead Air | 13 | -0.7, 2.9, -7.0 to 0.3, 3.9, -4.8 | 1.01 .98 .88 .64 .49 | 43.2 / 10.0: bright in the classic picture, so here it is rather the realistic one that is too dark |
| Dead Air | 14 | -3.4, 7.3, -5.8 to -2.4, 8.3, -3.1 | .41 .40 .33 .22 .19 | 6.6 / 9.0 |
| Dead Air | 16 | -5.8, 7.3, -5.8 to -4.8, 8.3, 5.1 | .29 .43 .23 .36 .39 | 4.9 / 6.4 |

For comparison: a truly dark duct has .11 to .17 in the grid. Pictures, one row for each duct in this order, classic without and with the eye's light, then realistic: [pictures/ducts-grid.jpg](pictures/ducts-grid.jpg).

### Faces of the realistic look

Bare faces are few: the opera's people, the crew on the rig, two men on the train, sleepers in the barracks. All others wear a mask, a hood, or a hat with a scarf. Against the plastic look they have a film of oil, hair that shines along its strands, and eyes without red since 27 December. The last look at them was on 27 December. Price of all of it on the card, old and new side by side, 1920x1080 on Ultra in the film room of Flashpoint: .08 ms with one face filling the picture, .05 ms with three at 1 to 2 m. From 3 to 4 m it fades out, beyond that nothing is reckoned.

| What it was | Now |
|---|---|
| forehead and nose like wax in hard light, crew1 nearly white | fair skin throws back less light, blood lies in patches under it, and pores break the film of oil into points (src/actors/hdPeopleMat.ts) |
| shadows on skin ended hard and grey | red reaches further into the shadow than green and blue: `bled()` in src/core/hd/shade.ts. No light through ears and nose: that needs the thickness of the head |
| blue eyes glowed in the shade, no shadow of the lid on the white | lid and corners shade the eyeball, worked out once when a head is loaded; iris greyer |
| a white patch on the hair as if lit from inside, a fringe like the rim of a cap, hair wide over the ears | the gleam breaks up lock by lock, the lip of the fringe is cut away at a different height for each lock (`fringed`), and what stands off more than 5 mm comes down to a third of that (`closer`) |
| under a cap the hair ended in a row of teeth with bare skin above, up to 4 cm of it at the back | the whole hair, lying flat on the skull there (`closer` with `cap`) |
| crown and forehead came through the officers' cap (skin between peak and gold cord) and the wool hat | the skull is a centimetre smaller under them (`sunk`); looked at on Sarkany, Lisec, Dusek, Wenzel and Dressler |
| a full beard was an even tint up to the cheekbones and made another complexion of it | short hair over skin, thinning out below the cheekbones |

Mended since, all of it by `tools/hd-people/hairline.py` (a step between make.py and pack.mjs) and the skin in src/actors/hdPeopleMat.ts:

| What it was | Now |
|---|---|
| the hairline was a cut edge, like a wig's; on the women 11 mm too high | the cap thins out over its last centimetre, the same strands go on sparser on the skin, down to single short hairs before the ears and at the nape. Where hair lies on skin is the fourth channel of the sheets `folk` and `mien` (1 = none), its colour is that of the head it belongs to |
| nobody had stubble | every third man has not shaved for some days, by his name, the others have the shadow of a shaved beard. Conductor, stewards, the general and the bodyguards are always shaved (`NEAT` in src/actors/hdPeople.ts). Where it grows is worked out from the shape of the head, `bearded()` |
| brows were a smooth band with a second dark arch above the lid | single hairs in the same place, thinning out towards the nose, lashes where the lid ends |
| a pale line in the corners of the mouth | the lining of the mouth is black, the lower lip dark where the upper one lies on it: no shadow map is that fine |
| faces close to white under a bright lamp | neither lamp nor exposure: the photographs of the skin are lit already. Foreheads threw back 46 to 63 % of the light, a fair one a good third (the light skin of a colour chart 36 %). The shader takes that out, dark skin stays as it is |

### With the next bake of Night Express

The lamp `l0_blind` in the first gangway (src/missions/m6/build.ts, power 0.015) lets guards see a man from 7.7 m, where it was 5.3 before the doors shut. Dim it so that it is about 6 m. Not worth a bake of its own.

### With the next bake of Flashpoint

- Under the ceiling of the cinema a metal box, probably a supply duct (x 32.4 to 38.4, y 17.35 to 17.85, z 5.35 to 5.85), stands partly under the grille `g_cine` (middle at x 35.6, z 6, one metre square), and who comes down through it gets stuck there. Move the box about 0.4 m away from it.
- The corners of the puddles in src/missions/m9/under.ts, in the same go.

### Looked at and left as it is

| Map | What | Why |
|---|---|---|
| Flashpoint | film room: the shadow beside the curtain ends in a torn, speckled edge down the whole wall | the lamp `film` is half a metre wide and hangs 66 cm from the curtain, so its shadow fades over half a metre of wall. `lampShadow` in src/core/hd/shade.ts decides that with four looks and gives up after three that agree: the outer end is cut off hard, the inside speckled. 12 looks, only for lamps wider than a tenth of the way to the place they light, make it clean but for a faint line: 1.2 ms more on the card in this room (18.2 > 19.5 ms at 1080p). Too dear for one edge while most places are over 16 ms. A narrower lamp only swaps the speckles for a staircase |
| Dead Air | cone and shaft of the tower below y -9 have no light grid | they borrow the glow of the fog (`b.litAt` in `below()`), and nobody would see more through it |
| Thunder | tongues of gravel, mud and snow end in crumbs of three triangles, classic picture only | it is how that look is drawn; `scattered()` in src/missions/m2/build.ts |

### The same man in both looks

Checked on 27 December 2026: all guards and named men of the ten missions, 119 without guests, hostages and the crew of the rig, stood in the same light in both looks. Classic is the measure. Colours are dyes in public/hd/people/index.json (`DYE` in tools/hd-people), no new pictures. Not in the table: whoever was the same man already, and mere shades.

| Mission | Who | Classic | Realistic until now | Now |
|---|---|---|---|---|
| Check-in | guards | navy, nearly black vest and helmet | grey, pale vest, light helmet | as classic, same dye as `escort` in CABIN ALTITUDE |
| Check-in, Dead Air, High Water | Falk, Hala, Lujan | dark suit, bare head | hat, scarf and dark glasses | the suit, and their face |
| Thunder, Dead Air, High Water, Night Express | soldiers | green coat, dark helmet, green hood | brown-grey greatcoat, light helmet and gas mask | green coat, dark green helmet and mask; the coat keeps its cut, and is as bright as the brown one was, so nobody is harder to see in the dark |
| Embassy, Flashpoint | gunmen | green jacket, blue jeans | blue, brown or grey jacket, one in beige trousers | five greens, all in blue jeans |
| Embassy, Castle, Night Express | castle guards | green coat | grey-green | greener, dark helmet |
| Night Express | waiters | white jacket with black lapels, bow tie, face | cook's cap and a cloth before the mouth | as classic |
| Night Express | Kolb, Rehm, Hauk, Dressler, Fink, Wenzel, Toller | their own face, some under a cap | white mask, hat and scarf, or wool mask | their face, cap where they wear one |
| Dead Air | Dusek, Straka, Lisec, Kord | face under the cap | black wool mask, Kord a white one | face under the cap |
| Flashpoint | men with life vests | navy | nearly black, pale helmet | navy, dark helmet |
| Third Act | General Sarkany | olive, black mask | navy, face | olive and his face in both: the briefing says uniform, cap, no mask |
| Third Act | footmen | white jacket with black lapels | white lapels | black lapels |

**Hair, beard and rough age** belong to the likeness as well. The classic picture has eight bare heads, the realistic one four, so `LIKE` in src/actors/hdPeople.ts says which face, which colour of hair, bald or not, moustache and beard stand for each:

| Classic head | Who | Realistic until now | Now |
|---|---|---|---|
| `m0` dark brown | Hala, Orsini, Laszlo, Kass, Dressler, Dusek, Beppe, crew2 | Orsini with a black moustache, crew2 another face | brown hair, clean-shaven |
| `m1` dark, forties | Kolb, Imre (train), Vidor, Fausto, Toni, Rask | Vidor and Fausto with another face, Toni old and grey | dark, smooth hair |
| `m2` grey | Toller, Wenzel, Straka, Imre (opera), crew1 | the same | the same |
| `m3` black hair and beard | Hauk, Fink, Lisec, Halmi, Ugo, crew0 | shaven, or Halmi and Ugo dark-skinned | black hair, moustache, beard cut short |
| `m4` fair brown | Falk, Dobos | dark brown | fair brown |
| `m5` dark-skinned | Benedikt, Moritz | the same | the same |
| `m6` white hair and beard | the sorter, Osk | shaven | white hair, moustache, beard |
| `m7` bald | Rehm, Kord, Lujan, Racz, Corti | short dark hair, Corti grey with a moustache | bald, a day's stubble |

Whoever has a `head` in the mission's people shows that face in the realistic look too (`kindOf` in src/actors/hdPeople.ts), by the same number. Left as they are: masks at the ball in the Castle, sacks over the heads of hostages, the order in which helmets, hoods and gas masks are dealt out among soldiers.

### Mended on 27 December 2026, no new light needed

| Map | What it was | Cause | Now |
|---|---|---|---|
| Check-in | the guards wore other clothes in each look: classic dark blue with a nearly black vest and helmet, realistic grey with a pale vest and a light helmet | the realistic garments had been dyed after a grey overall of their own | dyed after the classic ones: `GUARD` in tools/hd-people/make.py, the same three numbers as `escort` for the two men of CABIN ALTITUDE, who wear the same garments. No new picture, no price |
| all maps, seen on the prisoners of Flashpoint | from half a metre a black speck beside the nose and hard black points in the corners of the mouth | the lining of the mouth, a bag of its own inside the head: its front wall came through the skin beside the nose, and it had the black of the pupil | `lining` in src/actors/hdPeople.ts moves it 5 mm behind the skin when a head is loaded, and it has the colour of skin in deep shade. No price in the picture |
| Castle | the king's hound in the great hall: tubes and balls stuck together, a seam round the neck, bark instead of fur | he was still the classic picture's body, nine parts that turn against each other | in the realistic look a rough-coated deerhound in one skin on 22 bones, 4701 tufts standing along the lie of the coat, a leather collar with a ring, eyes that catch the fire. Made by tools/hd-people/hound.py (body, tufts, bones) and hound_coat.py (pictures), worn by src/actors/hdHound.ts. Where he is, how he looks round, lies, walks and eats still comes from src/missions/m5/dog.ts, which only tells what it does (`userData.hound`); the realistic one sets his paws on the floor and lets elbow, knee and hock follow, and the folded thigh spreads when he lies. 28 800 / 13 300 / 5 100 triangles, 3.3 MB, loaded only where there is a hound. Lying at 1.5 m .4 ms on the card more than before; walking no more than before, as his shadow is one piece now. In the classic look hip, shoulder and skull no longer look studded like golf balls (the coat's picture was repeated several times round each), and the bearskin before the fire, as pale as the flagstones there, has a dark coat (src/missions/m5/castle.ts, drawing only) |
| Castle | on the four tombs in the crypt lay an egg and a ball | the stone figure was two stretched spheres | in the realistic look four figures of worn limestone, hands together, a cushion under the head: a knight with a shield and a lion at his feet, a lady with a circlet and two small dogs, a bishop with his mitre, his staff and a lion, and one that dripping water has nearly worn away, a dog at its feet. Each is one block: tools/hd-props/effigies.py (`Block`) keeps for every place of the lid how high the stone stands, body, cushion, animal and lid run into each other there, the folds are cut over the joins and the wear comes last. Made in tools/hd-props/sets/crypt.py, 27 000 to 37 000 triangles each close by, .6 MB for all four, no new pictures: they lie on the piece of `plaster_cracked_c` that has no stains. A figure more than 11 cm higher than the classic one would silently be swapped for another of the four (pick() in src/core/hd/pieces.ts). The classic look and the collision are as they were |
| Embassy | stains of damp on the ceilings like holes; on the kitchen ceiling a dark oval, in the study a smudge across the moulding | two causes. The stains were a grey blot with rings; the oval and the smudge were shadows: the finished candle is 21 cm tall, and its light stood inside the wax | pale brown stains with a darker, uneven rim (`ring` in tools/hd-textures/london_hd.py), and in the realistic look the light of six candles burns in the flame (`realAt`, src/missions/m3/lamps.ts) |
| Flashpoint | seven black patches with sharp points on the weather deck | eleven corners whose distance jumped | round puddles with uneven edges that mirror the lamps, both looks: `puddle()` in src/world/outside/wet.ts. With the next bake of the rig the old corners at the end of src/missions/m9/under.ts (in `b.hull`) can go |
| Castle | the two heaps of snow on the wall walk lay there like loaves, brown on the side of the fire | the object `snow_drift` ends steeply | in the realistic look snow blown against the wall, running out without an edge into the snow it lies on: `heap()` in src/missions/m5/kit.ts, 7 000 triangles for both. The classic look is as it was |
| Castle | barracks: a helmet hung in the air beside the table | its middle was at x 33.4, the table's edge is at 33.55 | on the table in both looks, 0.36 m further east and 0.24 north. The baked light keeps it at the old place (`b.hull`): with the next bake of the castle move the prop itself and take out the line in nudge.json |
| all | a grey scrap with a torn edge on light cloth: on the chest beside the armpit, seen from 0.9 to 1.2 m, lamp from the side (crew0 in Flashpoint, in some postures); another under the collar | the short contact shadow, `touch()` in src/core/hd/shade.ts. Clothes are made of flat pieces: just short of the dark side the smooth shading still faces the lamp when the piece itself has turned away, and the look towards the lamp ran into the neighbouring piece of the man's own coat. A second lamp had no part in it | on cloth the look starts 1.2 cm above the surface, elsewhere 3 mm as before. Its end is soft in depth too, and where two lamps are nearly equal the noise picks one of them, so nothing jumps where they change places. Hard edges on cloth in 24 views: 3074 before, 2400 now. Price on High, old and new side by side, 150 rounds: +0.08 to +0.10 ms in an ordinary view (95 of 100 between -0.05 and +0.19), +0.15 in the lounge of the rig under several lamps |
| Night Express | curtains in dark compartments bright yellow in the classic picture | the curtains of a whole coach were one group and took the light at the middle one | every window is a group with the light of its own place, src/missions/m6/sway.ts |
| Night Express | the canvas between the coaches had large pale blots | worn uniform cloth laid over it at 1.4 m | its own surface `bellows_canvas`, folds, dust and wear where the strips are |
| Check-in | a painting where the bar of the suite has its mirror | there were no looking-glasses when it was hung | a mirror in a gilt frame that shows the room |
| Night Express | lamplight over the upper bunk of a dark compartment whose door is shut, and men saw him by it | the bake left out the sliding leaves (`shut: false`) | they count as shut, new light. Darker above all: crew cabin 69.65, compartments 104.65, 63.7, 46.9, 37.45, lobby of the mail van 13.3. All 42 runs won in the same time as before, Hard and Expert, seeds 1 to 3; but the robot never comes so close to being seen that the light decides, so whether it plays easier only people can tell. A sliding leaf takes the light of the side one looks at (`Level.frame`) |
| Night Express | with the doors shut five small rooms were black in the classic picture (80 to 100 % of it below 6 of 255): crew cabin 69.65, closet of the mail van 13.3, pantry 63.7, cold store 80.5, blind end of the first gangway 16.1 | no lamp of their own; they had lived on light that came through shut doors | a blue eye over the crew cabin's door, a tulip lamp in the pantry, caged lamps in the other three. Now 2 to 51 % (pantry, away from its lamp, 76 %). Guards on Hard see a man walking in the crew cabin from 5.0 m (7.2 before the doors shut, 3.0 after), crouched and still from 2.7 (3.8, 1.6). Dark on purpose: the ducts, and the couchettes with blinds or window, each with its blue eye |
| Night Express | in the realistic look bright stripes with a speckled edge on wall and door of the crew cabin and in the closet of the van | lamplight of the next room (`l4_56`): a shelf before the partition hides it from the lamp's shadow picture, which keeps only the first thing it meets | a lamp in a room beside the corridor lights nothing beyond the two partitions of that room: `ENDS` in src/core/hd/lamps.ts. Eight views elsewhere on the train are unchanged |
| Flashpoint | control room: a radio inside a cardboard box, its aerial looking out | both stood on the same cabinet | the radio stands on the lockers beside it, in both looks |
| Venice | copper pots under the tables of the band room | they belonged to the realistic table even without its dressing | with `dressed: false` they are gone |
| One Round | in the realistic look the dock had no water: the flood that is the mission's clock rose unseen, one swam in the air over a dry floor | the water is a mirror of three.js with a shader of its own; the realistic picture draws only what it has a twin for and passes over the rest without a word | the same sheet as open water with waves, seen only there: src/missions/m4/water.ts |
| Venice | skin in two orange patches on the back of the flyman's jacket, seen from right behind | the shoulders of the head lie deeper under a blouse, but not under an overall, and never with a cap on | under every overall too, cap or no cap: `deep` in src/actors/hdPeople.ts. The knitted hood of engineers and guards came through at the same place as a brown patch (Jansa in Cabin Altitude) and lies deeper with it |
| Venice, High Water, Castle, Thunder, Dead Air, Flashpoint | coat stands without coat and hat in the realistic look | the classic one hangs them up unless told `false`, the realistic one only when told `true` | `PLAIN.coat_stand` in src/core/hd/pieces.ts |
| Venice | the great curtain was folded cardboard: flat strips with hard edges from top to bottom, and a strip of gilt metal for a hem | the realistic picture drew the 44 strips of the classic one | `greatCurtain` in src/missions/m10/velvet.ts: round folds of uneven width that deepen towards the hem, dark in the valleys, two woven braids and a fringe (`gold_braid`, the picture of bed_linen dyed). Same place and depth, what stops eyes and bullets is untouched. The black legs and borders have had folds of their own in the shader since they were hung |
| Venice | the boathouse and the rooms behind the scenes had bare, even walls; the classic picture shows crumbling plaster | one repeating picture a wall | islands of thick lime on old brick, damp at the foot and its salt line in the hall; in the stairs, cloakroom, instruments and band room the finish has gone only where something wears it: src/missions/m10/old.ts, new surfaces `wall_rims`, `lime_grey`. Mean light of the hall as a whole +4 %, stairs +3 to +4 %, cloakroom and instruments -1 %; close to a lime island more, close to brick less |
| Flashpoint | the sea looked like sand dunes | foam was one soft film in broad bands, and the fire dyed it orange | foam is a net of bubbles with holes at three sizes; how much there is moves its threshold, and it takes only half the colour of the fire: `sea` in src/core/hd/gale.ts |
| Flashpoint | gratings one stands on were nearly invisible from a few metres | the smaller sizes of their picture blur bars of 5 mm away, and what is under half opaque is cut out | bars and rods are reckoned in the shader, with the depth of the bars, and far away by their share of the pixel: `grate` in src/core/hd/materials.ts, only for `rig_grating`; the coarse `grating_floor` of the other missions holds its picture |
| High Water | lit windows and the bell tower did not lie in the water | the realistic water mirrors lamps and what is on the screen; openings with light behind them are neither, and their images fall from above the edge of the picture | `gleams` in src/core/hd/materials.ts now takes a colour for each; src/missions/m8/water.ts hands over the openings whose lamp burns and that face him |
| High Water | walls of the drain were dry grey where classic is green | the algae had been graded to grey | `dam_tide` in tools/hd-textures/dam_hd.py: the same picture and the same mean, its growth olive green |
| High Water | the cane blinds of the veranda were shut boards | with gaps of 14 mm they crawled when seen from the crest, so the canes had been laid closer | each blind is one sheet, `cane_blind`, whose canes are reckoned like the gratings; `grate` now sums exactly how much of each pixel is covered, so nothing crawls at any distance or scaling. What stops the guards' eyes is a box of its own and stayed as it was |
| Castle | the snow on the ground cost 1.8 ms on average, 2.5 at most (1080p, ultra, four views) | no layers lay over each other: every pixel reckoned 23 noises, also where none of them showed, and as snow frays at its edge the whole mesh was cut out in the shader, so that what lies behind it was drawn too | grains, ripples and fraying are reckoned only where they show, flat noise takes 4 corners instead of 8, and snow deeper than 1.3 m is a mesh of its own without a cut (`#firn`). Same picture, .7 ms on average, .9 at the start, 1.3 at most, where one looks straight down on it (single readings, good to some tenths; a fifth view was below what can be measured): src/core/hd/winter.ts, land.ts |
| Night Express, Castle | firs like grey-white cardboard | flat plates of snow lay on the boughs, and the scan is white all over | the plates are left out; snow lies in clumps on what looks up, the rest is needles nearly black: `leafFn` in src/core/hd/props.ts |
| Night Express, Castle | no snow seemed to fall | flakes of 2 to 6 mm, as dark as the night around them | 6 to 14 mm, half as many again, and they keep a little light of their own: src/core/hd/weather.ts |
| Castle | rocks at the foot like a pile of millstones | eight round drums with flat tops, which are the way up | broken blocks lean against them, drawn only, below the tops: src/missions/m5/castle.ts |
| Night Express | a flat brown strip along the top of the slope beside the train; the tops of the firs dark there too | the topmost points of the light grid lie outside the baked air and hold nothing, so what stands higher than 7.6 m beside the train got the moon alone, without the blue light of the snow | beside a train the grid ends one step lower: `volume` in src/core/hd/wgsl.ts |
| Castle, One Round, Dead Air | men in snow clothes were dirty grey and nearly the colour of the rock behind them, where the classic ones are white | cloth dyed to a middle grey, and dirt over it | whiter cloth, thinner dirt (tools/hd-people/make.py, src/actors/hdPeopleMat.ts); under the moon the light the game gives them counts for more, by mission: `SNOWMEN` in src/core/hd/power.ts. Difference to what stands behind them, 0 to 255, realistic against classic: Castle, rock at 10, 25, 40 m 44/39, 37/32, 26/17; snow 30/31, 24/26, 14/21; wall 45/38, 32/31, 22/22. One Round 30/36, 23/26, 18/13. Dead Air 36/44, 30/29, 25/19. The plane (Nygaard): red aisle at 6 and 10 m 32/51 and 26/44 (before 13 and 11), forward cabin 75/55, middle 48/57, by the tilted crate 58/49 |
| Flashpoint | no lamp in the open had a glow, the strings of light on the derrick and the lamps round the helideck were missing | the realistic picture left out the points of `glow.ts` | a small point with a soft rim: `src/core/hd/glow.ts`, used by both maps |
| Thunder | the searchlight's beam over the yard, the bolt itself, the blue sparks on the masts before a strike and the lights of the village down the fjord were missing | the same: shaders of their own without a twin | twins in `src/core/hd/glow.ts`. The beam is the classic one in place, width and strength, since a player reads from it where the lamp looks |
| Flashpoint | no beam of light in the smoke of the cinema | the same | the same. Lit rain under the floodlights, the lit cloud behind a bolt and High Water's mist are meant to be left out: air and sky do that themselves (tools/test-twins.ts) |
| Embassy | behind the study's mirror a white ball hung in the glass | the glass mirrored stray light of the closet (`leak`), a light without a lamp | such lights are not mirrored: `leak` counts as `glow` does, src/core/hd/lamps.ts |
| Embassy | seen from behind the mirror the desk lamp glowed and lit nothing | the mirror stops every guard's eye, so the picture took the study's lamps for hidden and gave their places to others | the picture looks through it (`ONEWAY` in src/core/hd/lamps.ts); the guards do not |
| Embassy | the closet behind the mirror had smooth walls, classic has lime falling off bricks | one plain sheet of plaster | islands of lime on brick, as in Venice's boathouse: src/missions/m3/hdrooms.ts. Lime at 0.40, brick 0.10: 0.33 on the whole, the bake reckoned with 0.36 |
| Venice | Livia, whom the player calls to the telephone, had other colours in each look; Ines and Pia too | blouses, skirts and hair dyed by themselves | striped in wine, grey-green skirt, auburn hair as in classic: tools/hd-people/gala.py, index.json. The guests' many ball gowns stay: classic has one for all |
| Venice, Dead Air | the general from behind was a black shape against the lit house | a dark box, and his tunic browner than classic | tunic in the classic green; the light the game itself gives him counts six times: `KNOWN_BY` in src/core/hd/power.ts |
| All | oil drums had other colours than classic: always blue where the mission names none, bright orange where classic is blue, never green | the realistic drum did not know that the classic one rolls its colour | it rolls the same dice (`PLAIN` in src/core/hd/pieces.ts); a green one from the blue one's shape: `repaint()` in src/core/hd/props.ts |
| One Round | the torpedo on the hoist shone like an orange lamp | smooth new paint right under a sodium flood | its yellow wears the map's own chipped yellow paint: `chipped()` in src/core/hd/props.ts |
| High Water, Check-in | the steel door of the first hut, and the one to the goods hall, white enamel instead of rusty steel | two finishes shared one clean leaf | the finish with the b wears its own rusty sheet (`worn` in src/world/level.ts, `repaint()`) |
| Flashpoint | foam close by had an edge like torn paper and one flat tone | one threshold cut the whole patch | a thin film at the rim, body further in, the finest net as tone and loose bubbles; no new noise, no cost: src/core/hd/gale.ts |
| Check-in | in the dark archive only rows of white labels showed, the binders black | black and nearly black covers under snow-white labels | green, red and blue covers as in classic, yellowed labels: `dye` in `repaint()`, src/core/hd/props.ts |
| All | the green glass of a bankers' lamp stayed dark while it burned | built as opaque paint | the shade lets light through, most at its lower rim, and still throws its shadow: `shade()` in src/core/hd/props.ts |
| High Water, Embassy, Castle | the carved chimneypiece was nearly black, classic has pale marble | another marble than classic's | the same marble as classic: `repaint()`. Open: classic has embers in the two cold hearths, ours has none |
| Venice | the throne that rises through the trap was dark striped wood, crude | the mission built it by hand, and the realistic look only swaps what comes through b.prop | the carved gilt throne that had long been made: `piece('op_throne')`, src/missions/m10/stagecraft.ts |
| Dead Air | the tape reels were flat black discs | the same | aluminium reels with tape in them: `piece('m7_reel')`; the cords end in real plugs of their colour: `piece('m7_plug')`, src/missions/m7/screens.ts |
| Dead Air | the patch bay could not be read, and said other words than classic (STROJ, DOZOR) | typed strips with letters 3 mm high | the words, numbers and group colours of the classic panel, letters three times as high: `air()` in tools/hd-props/prints.py |
| Dead Air | the yellow patch cord looked like wood | a metre of chipped paint wrapped round 4 cm | one even colour from a clean spot, and the cord sags in a curve |
| Venice | the general was a white shape on the throne, under the follow spot | our own doing: the light that shows him from behind in his dark box counted six times everywhere | it only counts up to a dim room's light: `asWorn()` in src/core/hd/materials.ts |
| Castle | half of the open diary under the desk lamp was burnt out | the lamp hangs 40 cm over it | its direct light at 0.4, in the realistic look only: `real` of the lamp `valet`, src/missions/m5/castle.ts |
| Venice | on the throne the general had a white face without features, his tunic was grey-white; masks were white blots and the black cloaks of the chorus grey | the ball's spots give six to ten times what a face can take, and the pool on the boards needs them | people take stage light in full up to a point and only a little of what is beyond it, by circuit and by where each of them stands (the soprano in her aria too): `GLARE` in src/core/hd/power.ts, `glare()` in lamps.ts. Boards, throne and light stay as they were. The chorus counts its black cloth twice |
| Night Express | the courier's case, the goal of the mission, was a black slab on dark wood | twelve finished models of the train had never been packed, so classic shapes stood there; and our case had dark fittings | packed: case, signal lantern, dome, tulip and night lamps, curtains, pans, ladle, air cock, drifts, track, tunnel mouth. The case has pale steel corners and rim, brass locks and a red number plate as in classic |
| Night Express | the blue night lamp over the door was a white blot the size of a plate | the classic shape glowed as a whole | the model: a small bulb in its hood |
| Night Express | with the new track the floor of every tunnel was a hole one saw the sky through | the track in the open and that in the tunnels are two runs of one thing, and `many.ts` knew them by one key: the second was never drawn | the key names the light of the run as well: `tone` in `userData.rail`, src/missions/m6/world.ts |
| Night Express | the two bright lines of the rails behind the train were gone | bare metal mirrored the black sky, and the polished strip lay less than a millimetre over the head | a pale strip 5 mm over the head: `rail()` in tools/hd-props/sets/train2.py |
| Night Express | the pans in the galley, the ladle and every curtain of the train stayed classic shapes although models lay ready | they swing as instances that the realistic picture did not know | `userData.rail` on them, with `held` because they go along with the train: src/missions/m6/sway.ts, `many.ts` |
| Night Express | Madame Orlay in the dining car had a white blot for a face, black hair and a grey lump on her back | the outfit `guest_f` is the masked guest of the ball at the Castle in the realistic look, and only the opera had a list of its own | costume `madame` (bare shoulders, wine red, brown hair, her own face) and `cast.m6` in public/hd/people/index.json; source tools/hd-people/gala.py. The men of the train were right |
| everywhere | men with the classic head `m5` (Benedikt, Moritz) had a black fringe over one eye | his short hair is painted on his head, and the loose hair of the sheet was put on top | `bald` for this head in LIKE, src/actors/hdPeople.ts |
| Night Express | a straight line with a kink across the bottoms of the copper pans | the dark range mirrored in a bottom that was flat as glass and made of a few large pieces | bottom a little domed, in rings, and duller: `hanging_pan` in tools/hd-props/sets/train.py |
| Thunder, Venice, Flashpoint, Castle | searchlight, opera glasses, door chain with padlock, arm of the flame lamp, ham, diary with pen and bell-pull were still the classic shapes | their scripts had never been built and packed, and five of them are made by the mission itself, where the realistic picture does not look | models packed: tools/hd-props/sets/ten.py; what a mission makes itself goes through `piece()`: src/missions/m5/things.ts, m10/stagecraft.ts. `classic.ts sizes` now looks at those as well |
