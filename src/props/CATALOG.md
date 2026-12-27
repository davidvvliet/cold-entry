# Prop catalogue

296 props. Call one from a level with `prop(name, x, y, z, yawDeg, options)`, or directly with `props.desk(builder, { style: 'metal' })`.

## How they sit

- Metres. The origin is on the floor at the centre of the footprint and the front faces +Z.
- Wall pieces: the wall is the plane z = 0, the prop extends into +Z, and the origin is at the bottom centre.
- Ceiling pieces: the origin is on the ceiling and the prop hangs down -Y (their rows show a `y` range).
- `submarine`: y = 0 is the waterline. `catwalk`: y = 0 is the deck top. `gantry_crane`: y = 0 is the top of the rail.
- `o.seed` varies the composed sets (desks, bunks, crates, banquet, trees). The same seed always gives the same geometry, byte for byte.
- Sizes below are measured with the default options and seed 1, and include cables, open drawers and chairs. `col` is the number of colliders; 0 means the player walks through it.
- Changing options, or editing a prop, changes its vertices, so bake the level again afterwards.

## Bigger than the original placeholder

Solid size (x by z) where it differs from the volume used for the first layouts. Check these for blocked doors.

| Prop | Placeholder | Now | Why |
|---|---|---|---|
| desk_set | 1.52 x 0.76 | 1.52 x 1.46 | chair |
| dining_table_set | 3 x 2 | 3.53 x 2.03 | end chairs |
| banquet_set | 2.4 x 6 | 2.3 x 7.16 | end chairs |
| kitchen_table_set | 2 x 0.9 | 2 x 1.27 | stools |
| bunk_set | 1.6 x 2 | 0.92 x 2.46 | footlocker at +Z |
| grand_piano | 1.5 x 2.1 | 1.48 x 2.78 | stool at +Z; `stool: false` removes it |
| altar | 1.8 x 0.7 | 2.3 x 1.25 | step |
| stone_well | 1.5 x 1.5 | 1.9 x 1.3 | winding handle side |
| arch_stone | 4 x 0.5 | 4.68 x 0.5 | 4 m is the clear opening |
| barrel_group | 1.3 x 1.2 | 1.56 x 1.21 | |
| gas_cylinders | 0.6 x 0.35 | 0.75 x 0.24 | `n: 2` is 0.5 wide |
| parking_barrier | 0.36 x 0.32 | 3.48 x 0.39 | the arm, unless `up` |
| turnstile | 0.24 x 1.1 | 0.74 x 1.1 | the arms |
| gantry_crane | 10 x 2 | 10.4 x 2.68 | |
| winch | 1.2 x 0.9 | 1.4 x 0.75 | |
| wine_barrel | 0.7 x 0.7 | 0.65 x 0.9 | lies along Z; `upright` stands it up |

## Moving parts

Build the fixed prop with the option, then add the moving part as its own object.

| Fixed prop | Option | Moving part | Pivot on the fixed prop |
|---|---|---|---|
| radar_dish | | radar_head | [0, 4, 0], turns on Y |
| fan_large | noblades | fan_blades | [0, 0.6, 0.17], turns on Z |
| breaker_panel | nolever | breaker_lever | [0.2, 0.42, 0.21]; x rotation 0 is on, -2.2 is off |
| switchgear | nolever | breaker_lever | y 1.05, z 0.3 of each section |
| gate | noleaves | gate_leaf | x -2, and x +2 turned 180 degrees |
| cctv_camera | nohead | cctv_head | [0, 0.08, 0.18] |
| wardrobe | nodoors | wardrobe_door | see its notes |
| gantry_crane | | crane_hook | [trolley, -0.4, 0] |

## Good for stealth

- Hide inside: `locker_hide`, `wardrobe`, `van` with `open` (floor at y 0.5, 1.35 m headroom), `truck_military` (bed floor at y 1.25), `tent_military`.
- Crawl under: desks and tables with a separate top, `bunk_bed`, `barrack_bed`, `banquet_table`, `map_table`, `grand_piano`.
- Hides the player but does not stop bullets: `bush`, `pine_tree` (lower branches), closed `curtain`, `tent_military`.
- Seen and shot through: chain link, railings, glass, chair legs, wire.
- `fence_panel` with `cut` leaves a 0.8 m wide, 0.95 m high crawl hole.

## Look

- Fixtures only draw the lamp. Pass `on: false` for a dead one and place the real light yourself; "glow at" gives the lit part.
- Red car paint is badly scratched. Prefer grey, silver, white or blue cars.
- `pine_far` is a few triangles, for tree lines nobody can reach. `pine_tree` with `lod` is the middle step.
- Heaviest pieces: `banquet_set` (about 22,000 triangles), `banquet_table`, `submarine`, `dining_table_set`, `chandelier_iron`, `fireplace_stone`, `chandelier`. Use one of each per room.

## Office and security (`office.ts`)

| Prop | w x d x h (m) | tris | col | Options | Notes |
|---|---|---|---|---|---|
| armchair | 1.01 x 0.88 x 0.81 | 872 | 4 |  |  |
| basin | 0.58 x 0.46 x 0.96 | 428 | 2 | n | Pedestal basin, or a marble counter run with o.n > 1 (0.75 m each). |
| bookshelf | 0.9 x 0.33 x 1.95 | 458 | 1 | d, fill, h, kind, mat, old, shelves, w | Shelf unit full of books, binders, boxes. o.w, o.h, o.d, o.fill 0..1, o.kind 'books'/'binders'/'mixed', o.mat, o.old |
| cctv_camera | 0.13 x 0.43 x 0.29 | 346 | 0 | nohead, pan, tilt | Bracket 0.18 m out from the wall; head pivot at [0, 0.08, 0.18]. o.pan, o.tilt (radians), o.nohead, o.led |
| cctv_head | 0.13 x 0.41 x 0.18 | 274 | 0 | led | Camera body alone, pivot at the origin, lens along +Z, for animated cameras. o.led |
| cleaning_cart | 1.28 x 0.49 x 1.45 | 1306 | 1 |  |  |
| coat_stand | 0.71 x 0.52 x 1.81 | 1278 | 2 | coat, hat, mat | o.coat, o.hat booleans |
| coffee_table | 1.15 x 0.6 x 0.51 | 776 | 1 | d, dressed, style, w | Low table. o.style 'wood'/'glass', o.dressed |
| conference_table | 3.2 x 1.15 x 0.9 | 2108 | 3 | chairs, d, dressed, w | Boat-shaped conference table. o.w length along X (3.2), o.chairs, o.dressed |
| cork_board | 1.2 x 0.03 x 0.9 | 264 | 0 | fill, h, w | Cork board with pinned papers. o.w, o.h, o.fill, o.seed |
| cubicle | 0.98 x 1.54 x 1.97 | 858 | 7 | mat, n, open, toilet | WC cubicles, 0.95 x 1.5 each, open top, doors on +Z. o.n in a row, o.open 0..1 or a list, o.toilet=false |
| desk | 1.52 x 0.76 x 0.74 | 472 | 4 | d, open, return, single, style, w | Office desk, 1.52 x 0.76. You sit on the +Z side. o.style 'wood' / 'metal' (tanker) / 'plain'; o.w; o.single; o.return; o.open |
| desk_set | 1.52 x 1.44 x 1.23 | 4790 | 7 | chair, kind, lamp, lampOn, on, screen, w | Desk with a lived-in top. o.style, o.kind 'terminal'/'computer'/'type'/'paper', o.lamp, o.lampOn, o.chair, o.on, o.seed |
| elevator_indicator | 0.5 x 0.03 x 0.14 | 292 | 0 | floor, on | Lamp strip above lift doors. o.floor 0..6, o.on |
| elevator_panel | 0.1 x 0.02 x 0.26 | 184 | 0 | car, on | Landing call plate, or o.car for the in-car panel (1.1 m tall). o.on |
| exec_chair | 0.72 x 0.7 x 1.27 | 1366 | 2 | mat | High-back buttoned leather executive chair. |
| exec_desk | 2 x 0.95 x 0.77 | 854 | 4 | dressed, on | Partners' executive desk, 2.0 x 0.95, leather inset. o.dressed, o.on |
| filing_cabinet | 0.46 x 0.62 x 1.64 | 736 | 1 | clutter, drawers, mat, n, open | Run of steel cabinets. o.n, o.drawers 2..4, o.open index of an open drawer (counts up from bottom left), o.clutter |
| fire_extinguisher | 0.19 x 0.22 x 0.55 | 248 | 0 | floor, sign | Red extinguisher on a wall bracket; o.floor stands it at the origin; o.sign adds the plate above |
| fire_hose | 0.75 x 0.23 x 0.75 | 924 | 1 | open | Hose reel cabinet 0.75 x 0.75 x 0.2. o.open |
| floor_safe | 0.6 x 0.66 x 0.85 | 520 | 1 | angle, contents, mat, nodoor, open | Floor safe 0.6 x 0.85 x 0.62; hinge on the left. o.open, o.angle, o.contents, o.nodoor (then place safe_door at [-0.27, 0.08, 0.28]) |
| hand_dryer | 0.26 x 0.2 x 0.25 | 120 | 0 |  |  |
| hat | 0.32 x 0.31 x 0.12 | 280 | 0 | mat |  |
| kitchenette | 1.8 x 0.6 x 2.06 | 1602 | 2 | w | Tea point against a wall: units, sink, kettle, coffee, mugs. o.w (1.8) |
| ladder_step | 0.52 x 1.03 x 1.81 | 308 | 2 | h | A-frame stepladder. o.h (1.8) |
| locker_hide | 0.76 x 0.62 x 1.95 | 796 | 6 | mat, open | Cupboard the player can stand inside: 0.76 x 1.95 x 0.62, louvred slits at eye height (sight passes there). o.open swings the doors |
| lockers | 1.14 x 0.48 x 1.83 | 726 | 3 | angle, coat, mat, n, open | Row of steel lockers, each 0.38 x 1.83 x 0.48. o.n, o.open index, o.angle, o.coat, o.mat |
| mainframe_cabinet | 1.2 x 0.78 x 1.6 | 636 | 1 | on, w | Mainframe CPU cabinet with a lamp panel. o.w, o.on |
| mirror | 0.6 x 0.02 x 0.8 | 44 | 0 | f, h, mat, w |  |
| monitor_wall | 1.86 x 0.41 x 1.82 | 1616 | 1 | base, cols, legs, on, rows, screens | Steel frame with a bank of CRTs. o.cols 4, o.rows 2, o.base height of the lowest row, o.on, o.screens list of texture names (null = dark), o.legs=false |
| mop_bucket | 0.39 x 0.55 x 1.35 | 348 | 1 |  |  |
| notice_board | 0.92 x 0.03 x 0.72 | 200 | 0 | w | Glazed, lockable notice case. |
| office_chair | 0.57 x 0.6 x 0.96 | 742 | 3 | arms, fallen, mat | Typist's swivel chair, faces +Z. o.arms, o.mat, o.fallen |
| ornate_desk | 2 x 0.95 x 0.77 | 854 | 4 |  |  |
| paper_towel | 0.28 x 0.13 x 0.42 | 84 | 0 |  |  |
| partition | 1.4 x 0.34 x 1.45 | 264 | 1 | glass, h, mat, w | Fabric screen. o.w, o.h; o.glass adds a glazed upper strip |
| payphone | 0.72 x 0.43 x 0.72 | 398 | 1 |  | Payphone under an acrylic hood; origin at the bottom of the unit (hang at y ~1.0). |
| photocopier | 1.59 x 0.68 x 1 | 490 | 1 | open | Console photocopier, 1.04 m wide. o.open lifts the lid |
| potted_plant | 1.15 x 0.93 x 1.5 | 848 | 1 | h, kind, pot | o.kind 'fern'/'rubber'/'yucca', o.h, o.pot |
| projection_screen | 1.92 x 0.08 x 1.61 | 128 | 0 | h, on, pic, w | Roll-down screen on the wall. o.w, o.h, o.pic, o.on |
| projector | 0.54 x 0.42 x 1.06 | 758 | 1 | on, stand | Carousel slide projector on a trolley; beam leaves along +Z at y 0.98. o.stand=false for the projector alone, o.on |
| radiator | 1.05 x 0.1 x 0.72 | 276 | 1 | h, old, w | Pressed-steel panel radiator; o.old for cast-iron columns. o.w, o.h |
| reception_desk | 2.87 x 1.09 x 1.6 | 3092 | 18 | dressed, on, r, w | Curved reception counter 3.0 x ~1.1; the public stand at -Z, staff sit at +Z. o.w, o.dressed, o.on |
| safe_door | 0.57 x 0.14 x 0.74 | 464 | 0 | h, mat, w | Safe door leaf alone, pivot at its hinge, for animation. o.w, o.h |
| security_console | 2.4 x 0.87 x 1.34 | 4242 | 5 | dressed, on, screens, seed, w | Guard's console: angled switch desk with monitors behind, 2.4 x 0.87. You sit at +Z. o.w, o.on, o.dressed, o.screens |
| server_rack | 0.6 x 0.83 x 1.95 | 1160 | 1 | door, on, open | 19-inch rack cabinet with equipment and lamps. o.on, o.open door ajar, o.door=false, o.seed |
| sofa | 2.21 x 0.88 x 0.81 | 1368 | 4 | mat, seats | Boxy 1970s sofa. o.seats 1..3, o.mat |
| steel_shelving | 1.01 x 0.42 x 2 | 1176 | 1 | d, h, top, w | Open steel shelving, loaded. o.w, o.h, o.d |
| tape_drive_cabinet | 0.75 x 0.86 x 1.75 | 1710 | 1 | on | Mainframe reel-to-reel tape drive, 0.75 x 1.75 x 0.7. o.on, o.seed |
| toilet | 0.43 x 0.69 x 0.84 | 514 | 2 | lid, seat | Close-coupled WC; back against the wall. o.seat material, o.lid=false leaves the lid off |
| turnstile | 0.74 x 1.1 x 1 | 332 | 2 |  | Tripod turnstile; you pass on its +X side (0.5 m arms). |
| urinal | 0.36 x 0.33 x 1.13 | 308 | 1 |  |  |
| vending_machine | 0.95 x 0.81 x 1.83 | 504 | 1 | kind, on | o.kind 'drinks'/'snack', o.on lights it |
| venetian_blind | 1.2 x 0.06 x 1.42 | 224 | 0 | bent, h, tilt, up, w | Slatted blind. o.w, o.h, o.tilt slat angle 0 open .. 1.2 closed, o.up fraction raised, o.bent slat index |
| visitor_book | 0.42 x 0.31 x 0.04 | 66 | 0 |  |  |
| visitor_chair | 0.5 x 0.55 x 0.85 | 344 | 2 | mat | Cantilever visitor chair, chrome tube and pads. |
| wall_clock | 0.32 x 0.05 x 0.32 | 138 | 0 | r | o.r radius. The dial texture carries its own hands. |
| wall_safe | 0.46 x 0.1 x 0.46 | 400 | 0 | angle, open, pic, picture | Safe let into the wall, 0.46 x 0.46, closed. o.open shows a 0.2 m deep box (cut the wall behind). o.picture hangs a painting swung aside on a hinge |
| waste_bin | 0.28 x 0.28 x 0.32 | 376 | 0 | mat, spill |  |
| water_cooler | 0.4 x 0.37 x 1.42 | 568 | 1 |  |  |
| whiteboard | 1.8 x 0.08 x 1.01 | 212 | 0 | h, w |  |

## Light fixtures (`lights.ts`)

| Prop | w x d x h (m) | tris | col | Options | Notes |
|---|---|---|---|---|---|
| bulb_bare | 0.09 x 0.09 x 0.63; y -0.63..0 | 152 | 0 | drop |  Glow at [0, -0.59, 0]. |
| bulb_cage | 0.15 x 0.19 x 0.15 | 436 | 0 | ceiling, conduit | Bulkhead with a wire cage. Wall-mounted; o.ceiling turns it to hang down from a ceiling. Glow at [0, 0, 0.12]. |
| candelabra | 0.36 x 0.36 x 0.64 | 1628 | 0 | arms, flat, mat, on | Silver table candelabra, 5 lights, 0.62 m tall. o.arms 3/5 Glow at [0, 0.59, 0]. |
| candle | 0.14 x 0.1 x 0.23 | 256 | 0 | h, holder, on, r |  Glow at [0, 0.2, 0]. |
| chandelier | 0.9 x 0.9 x 1.45; y -1.45..0 | 5476 | 0 | arms, crystal, drop, k, on, shades | Six or eight-arm brass or crystal chandelier; origin at the ceiling. o.arms, o.drop, o.crystal Glow at [0, -1.04, 0]. |
| desk_lamp | 0.18 x 0.44 x 0.49 | 604 | 0 |  |  Glow at [0, 0.39, 0.2]. |
| emergency_light | 0.3 x 0.1 x 0.32 | 280 | 0 | on | Twin-head battery emergency light. Glow at [0, 0.16, 0.07]. |
| exit_sign | 0.38 x 0.07 x 0.19 | 42 | 0 | ceiling, on | Illuminated exit box. Wall-mounted, or o.ceiling to hang (double sided). |
| flood | 0.38 x 0.32 x 0.28 | 192 | 0 | tilt | Rectangular halogen floodlight on a U bracket, wall mounted, aimed down by o.tilt. Glow at [0, -0.03, 0.24]. |
| floor_lamp | 0.47 x 0.46 x 1.64 | 432 | 1 |  |  Glow at [0, 1.5, 0]. |
| fluoro_batten | 1.25 x 0.06 x 0.1 | 130 | 0 | drop, n, shade, w | Bare twin or single batten; o.drop hangs it on two rods, o.shade adds a steel reflector. Glow at [0, -0.08, 0]. |
| fluoro_ceiling | 1.2 x 0.3 x 0.01 | 104 | 0 | d, open, w | Recessed prismatic troffer, 1.2 x 0.3 (o.w, o.d). Origin at the ceiling plane. Glow at [0, -0.01, 0]. |
| lamp_desk | 0.18 x 0.44 x 0.49 | 604 | 0 | color, on | Anglepoise. Lamp head at about y 0.42, z 0.18. Glow at [0, 0.39, 0.2]. |
| lamp_green_banker | 0.29 x 0.21 x 0.4 | 402 | 0 | on |  Glow at [0, 0.36, 0.02]. |
| lamp_post | 0.68 x 0.38 x 3.17 | 672 | 1 | snow | Cast-iron Victorian post lantern, 3.2 m. Glow at [0, 2.67, 0]. |
| lantern | 0.21 x 0.15 x 0.36 | 480 | 0 | hang, mat, on | Hurricane lantern, stands or (o.hang) hangs from its handle at the origin. Glow at [0, 0.13, 0]. |
| pendant_industrial | 0.57 x 0.56 x 1.22; y -1.22..0 | 352 | 0 | drop, k, on | Enamelled high-bay shade for sheds and pens. o.drop chain length; light at y -(drop+0.35). Glow at [0, -1.12, 0]. |
| pendant_office | 0.25 x 0.25 x 0.86; y -0.86..0 | 264 | 0 | drop, style | Glass office pendant globe or 1970s drum. o.style 'globe'/'drum' Glow at [0, -0.73, 0]. |
| sconce | 0.37 x 0.21 x 0.34 | 980 | 0 | arms, shade | Brass wall light with one or two shaded arms. Light at y ~0.34, z 0.15. Glow at [0, 0.28, 0.13]. |
| spotlight | 0.23 x 0.35 x 0.4; y -0.4..0 | 192 | 0 | tilt | Theatre style spot on a yoke. Ceiling mounted; o.tilt aims it (radians below horizontal), facing +Z. Glow at [0, -0.26, 0.07]. |
| street_lamp | 0.3 x 1.36 x 4.51 | 270 | 1 | h | Curved concrete or steel lighting column. o.h (default 4.3). Lamp at [0, h, 0.9]. Glow at [0, 4.34, 0.98]. |
| table_lamp | 0.35 x 0.34 x 0.54 | 500 | 0 | color, mat |  Glow at [0, 0.42, 0]. |
| wall_sconce | 0.37 x 0.21 x 0.34 | 980 | 0 |  |  Glow at [0, 0.28, 0.13]. |

## Small things (`small.ts`)

| Prop | w x d x h (m) | tris | col | Options | Notes |
|---|---|---|---|---|---|
| adding_machine | 0.21 x 0.27 x 0.17 | 898 | 0 |  |  |
| ammo_loose | 0.15 x 0.12 x 0.03 | 384 | 0 | n |  |
| ashtray | 0.14 x 0.14 x 0.03 | 292 | 0 | lit, metal |  |
| binders | 0.34 x 0.3 x 0.32 | 250 | 0 | n | Ring binders standing in a row. o.n |
| book_stack | 0.28 x 0.22 x 0.12 | 40 | 0 | n, old |  |
| bottle | 0.07 x 0.07 x 0.3 | 198 | 0 | fallen, kind, mat, open |  |
| briefcase | 0.47 x 0.11 x 0.38 | 168 | 0 | lying, mat |  |
| cardboard_box | 0.45 x 0.35 x 0.32 | 78 | 1 | d, h, open, w |  |
| cassette_player | 0.16 x 0.26 x 0.06 | 292 | 0 |  |  |
| clipboard | 0.23 x 0.33 x 0.02 | 54 | 0 | wall |  |
| coffee_maker | 0.19 x 0.27 x 0.33 | 246 | 0 |  |  |
| computer_desktop | 0.55 x 0.63 x 0.45 | 472 | 0 | keyboard, on, screen | Desktop computer: system box with twin floppy drives under the monitor. |
| cutlery | 0.41 x 0.21 x 0.01 | 180 | 0 |  | Knife right, forks left of a plate centred at the origin. |
| desk_calendar | 0.15 x 0.1 x 0.12 | 34 | 0 |  |  |
| desk_fan | 0.31 x 0.19 x 0.43 | 988 | 0 | noblades |  |
| desk_tray | 0.26 x 0.35 x 0.13 | 216 | 0 | n |  |
| first_aid_kit | 0.32 x 0.14 x 0.24 | 84 | 0 |  |  |
| folder | 0.27 x 0.34 x 0.02 | 20 | 0 | n, open |  |
| gas_mask | 0.19 x 0.24 x 0.22 | 372 | 0 |  |  |
| helmet | 0.31 x 0.31 x 0.17 | 192 | 0 | mat |  |
| holdall | 0.62 x 0.32 x 0.37 | 264 | 0 | mat |  |
| jerry_can | 0.37 x 0.17 x 0.47 | 218 | 0 |  |  |
| keyboard | 0.45 x 0.18 x 0.04 | 26 | 0 |  |  |
| keys_ring | 0.09 x 0.09 x 0.01 | 220 | 0 |  |  |
| mug | 0.11 x 0.08 x 0.09 | 168 | 0 |  |  |
| newspaper | 0.33 x 0.43 x 0.01 | 36 | 0 |  |  |
| paper_pile | 0.45 x 0.43 x 0.06 | 18 | 0 | h, loose |  |
| pen_pot | 0.08 x 0.08 x 0.17 | 246 | 0 |  |  |
| photo_frame | 0.15 x 0.11 x 0.2 | 37 | 0 | h, mat, pic, w |  |
| plate | 0.26 x 0.25 x 0.02 | 168 | 0 | r |  |
| playing_cards | 0.33 x 0.27 x 0.01 | 30 | 0 |  |  |
| radio_transistor | 0.33 x 0.11 x 0.42 | 230 | 0 |  |  |
| rolodex | 0.17 x 0.14 x 0.13 | 288 | 0 |  |  |
| stapler | 0.04 x 0.16 x 0.07 | 92 | 0 |  |  |
| tape_recorder | 0.36 x 0.37 x 0.13 | 1258 | 0 | handle |  |
| telephone | 0.26 x 0.23 x 0.16 | 948 | 0 | offhook, style |  |
| terminal_1980s | 0.46 x 0.59 x 0.35 | 180 | 0 | kbRot, keyboard, on, screen |  |
| toolbox | 0.48 x 0.21 x 0.29 | 170 | 0 |  |  |
| torch | 0.11 x 0.23 x 0.05 | 148 | 0 | on, rot |  |
| tumbler | 0.07 x 0.07 x 0.08 | 64 | 0 | fill |  |
| typewriter | 0.5 x 0.37 x 0.33 | 902 | 0 | paper |  |
| walkie_talkie | 0.08 x 0.04 x 0.37 | 192 | 0 | lying |  |
| wine_glass | 0.07 x 0.07 x 0.18 | 156 | 0 | fill, wine |  |

## Plant, bunker, barracks, stores (`industrial.ts`)

| Prop | w x d x h (m) | tris | col | Options | Notes |
|---|---|---|---|---|---|
| ammo_box | 0.31 x 0.16 x 0.22 | 234 | 0 | open |  |
| barrack_bed | 0.89 x 2 x 0.97 | 894 | 3 | unmade | Steel-framed single bed, 0.9 x 0.95 x 2.0, head at -Z. o.unmade. Player can lie under it. |
| barrel | 0.59 x 0.59 x 0.88 | 544 | 1 |  |  |
| barrel_group | 1.48 x 1.1 x 0.88 | 2176 | 4 | fallen, n | Five or so drums, one perhaps on its side; 1.5 x 1.4. o.n |
| boiler | 1.44 x 2.02 x 2.6 | 2628 | 1 | flue, on | Horizontal fire-tube boiler along Z, 1.4 x 2.0 x 1.9, firing door on +Z. o.on Glow at [0, 0.76, 0.97]. |
| boots | 0.23 x 0.3 x 0.27 | 356 | 0 |  |  |
| breaker_lever | 0.05 x 0.11 x 0.19 | 112 | 0 | color | Lever for breaker_panel or switchgear; pivots at the origin on X. Up is ON; rotate x by about -2.2 for OFF. |
| breaker_panel | 0.6 x 0.3 x 2.1 | 606 | 1 | nolever, off, open, up | Wall distribution box, 0.6 x 0.9 x 0.2. o.open shows the breakers, o.off lever down, o.nolever (add `breaker_lever` at [0.2, 0.42, 0.21]) |
| bunk_bed | 0.91 x 2.01 x 1.72 | 1480 | 6 | towel, unmade | Two-tier bunk, 0.9 x 1.75 x 2.0, head at -Z. o.unmade |
| bunk_set | 1.34 x 2.47 x 1.73 | 2742 | 7 | seed, unmade | Bunk, footlocker, boots, kitbag, hung uniform. 1.6 x 1.75 x 2.6 |
| cable_tray | 2 x 0.38 x 0.38; y -0.38..0 | 444 | 0 | drop, l | Perforated tray along X under the ceiling, 0.3 wide, 0.3 below it. o.l 2, o.drop |
| ceiling_pipes | 2 x 0.48 x 0.26 | 480 | 0 | drop, l, n, valve | Bank of pipes along X under the ceiling (origin at the ceiling). o.l 2, o.n 3, o.valve, o.drop 0.12 |
| control_desk | 1.8 x 0.9 x 1.28 | 1372 | 2 | dressed, on, w | Sloped control desk, 1.8 x 1.1 x 0.9. o.w, o.on, o.dressed |
| crate | 0.82 x 0.62 x 0.6 | 168 | 1 | d, h, kind, mat, open, seed, w | o.kind 'wood'/'mil', o.w 0.8, o.h 0.6, o.d 0.6, o.open leaves the lid off with straw inside |
| crate_stack | 1.25 x 1 x 1.26 | 892 | 5 | kind | Seeded pile of crates on a pallet, about 1.6 x 1.3 x 1.2. o.kind 'mil'/'wood'/'mixed', o.tarp throws a tarpaulin over |
| duct_run | 0.65 x 2.04 x 0.66 | 172 | 1 | grille, hang, l, round, s | Square duct along Z, bottom at y 0 (or o.hang: ceiling origin, duct 0.25 below). o.l 2, o.s 0.6, o.grille on its underside, o.round |
| fan_blades | 1.02 x 0.17 x 1.01; y -0.5..0.51 | 204 | 0 | n, s |  |
| fan_large | 1.2 x 0.34 x 1.2 | 868 | 1 | noblades, s | Big wall extractor, 1.2 square x 0.35. Blades are their own prop: o.noblades, then `fan_blades` at [0, 0.6, 0.17] spinning on Z |
| footlocker | 0.84 x 0.44 x 0.4 | 348 | 1 | color, open |  |
| fuel_tank | 1.52 x 3.34 x 2.09 | 1476 | 1 | l, mat | Horizontal fuel tank on cradles, 3 m along Z x 1.4 x 1.8. o.skirt |
| gas_cylinders | 0.81 x 0.28 x 1.62 | 674 | 1 | n |  |
| generator | 2.51 x 1.03 x 1.63 | 2424 | 1 | flue, on | Diesel generator set, 2.4 long along X. o.on |
| gun_rack | 1.23 x 0.51 x 1.32 | 1612 | 1 | fill, n | Wall rack holding rifles upright, 1.2 x 1.3 x 0.3. o.n slots 6, o.fill |
| headset | 0.21 x 0.2 x 0.07 | 376 | 0 |  |  |
| kitbag | 0.33 x 0.35 x 0.78 | 294 | 0 | seed |  |
| map_table | 1.8 x 1.1 x 1.37 | 2112 | 3 | on | Operations table with map, pins, lamp, 1.8 x 1.1, top at 0.86. o.on lamp |
| mess_table_set | 2 x 1.5 x 0.83 | 2002 | 3 | dressed | Trestle mess table with benches and tins, 2.0 x 1.5 |
| pallet | 1.2 x 1 x 0.14 | 252 | 1 | n | Euro pallet, 1.2 x 0.145 x 1.0. o.n stacks several |
| pipe_valve | 0.29 x 0.38 x 2.2 | 778 | 1 | color, h, mat, y | Vertical pipe on a wall with a flanged valve and hand wheel at y 1.1 (o.h 2.2, o.y) |
| radar_console | 1.17 x 1 x 1.42 | 1104 | 2 | dressed, on | PPI radar operator position with hooded scope, 1.1 x 1.35 x 0.95. o.on Glow at [-0.18, 1.1, 0.01]. |
| radio_rack | 0.6 x 0.73 x 2.3 | 2294 | 1 | on | Full rack of transceivers with a shelf, headset and logbook, 0.6 x 1.9 x 0.6. o.on |
| radio_set | 0.53 x 0.43 x 1.5 | 862 | 0 | on, whip | Portable field radio with handset and whip, 0.45 x 0.3 x 0.3. o.on, o.whip |
| rifle | 1.08 x 0.28 x 0.04 | 204 | 0 | up | Generic assault rifle lying along X, muzzle at +X, 0.9 long, lies on its side unless o.up |
| sandbag_wall | 2.49 x 0.62 x 0.98 | 3888 | 1 | curve, h, l | Sandbag breastwork along X. o.l 2, o.h 1.0, o.curve (radians, bows towards +Z at the ends) |
| stove | 1.05 x 0.8 x 2.61 | 1047 | 1 | flue, on | Pot-bellied stove with flue to o.flue (2.6). o.on glows. Firelight at y 0.45, z 0.35 Glow at [0, 0.36, 0.21]. |
| switchgear | 2.1 x 0.64 x 2 | 2322 | 1 | n, nolever, on | Floor-standing switchboard, o.n sections of 0.7 x 2.0 x 0.5. o.on, big levers. o.nolever leaves them for `breaker_lever` at y 1.05, z 0.3 of each section |
| tool_board | 1.24 x 0.05 x 0.84 | 1308 | 0 | gaps, w | Pegboard of tools with painted shadows, 1.2 x 0.8. o.w, o.gaps |
| transformer | 1.34 x 0.95 x 1.81 | 1608 | 2 | mat | Oil-cooled transformer with radiator fins and bushings, 1.4 x 1.8 x 1.1 |
| vent_cover | 0.66 x 0.04 x 0.66 | 116 | 0 | h, off, open, w | o.w 0.6, o.h 0.6, o.open swings the grille on its left hinge (dark opening behind), o.off removes it |
| warning_sign | 0.42 x 0.01 x 0.44 | 94 | 0 | kind, w | Signs: o.kind 'restricted' (default) / 'voltage' / 'stripe'. o.w 0.45 |
| workbench_set | 1.8 x 0.84 x 1.17 | 2198 | 6 | board, dressed, w | Heavy bench with vice, tools, drawers, 1.8 x 0.7, top 0.88; o.board adds a tool board above, o.on its lamp |

## Camp, fences, masts, radar (`perimeter.ts`)

| Prop | w x d x h (m) | tris | col | Options | Notes |
|---|---|---|---|---|---|
| antenna_mast | 7.15 x 8.19 x 15.6 | 1732 | 2 | guy, h, on | Guyed triangular lattice mast. o.h 14, o.on red lamp at the top Glow at [0.08, 14.06, 0]. |
| barbed_wire | 3.01 x 0.74 x 0.93 | 1062 | 1 | l | Coil of concertina wire along X, 0.7 high. o.l 3 |
| camo_net | 6.21 x 6.21 x 2.38 | 1026 | 5 | d, h, seed, w | Net on poles, 5 x 2.4 x 5. o.w, o.d, o.h. Blocks sight from above only |
| fence_panel | 2.82 x 0.47 x 2.39 | 574 | 3 | barbed, cut, l, post, seed, snow | Chain-link bay along X: o.l 2.5, o.h 2.4 incl. barbed outriggers leaning to +Z. o.post both/left/none, o.barbed, o.cut leaves a crawl hole, o.snow |
| floodlight_mast | 1.1 x 0.62 x 7 | 742 | 2 | h, n | Steel pole with two floods at 6.8 m aimed towards +Z. o.on, o.h 7, o.n lamps Glow at [0, 6.77, 0.19]. |
| gate | 4.38 x 0.18 x 2.6 | 706 | 4 | noleaves, open, w | Double gate, 4.0 clear. o.open angle; o.noleaves keeps only the posts (add `gate_leaf` at x -2 and, yawed 180, x +2) |
| gate_leaf | 2.05 x 0.07 x 2.14 | 264 | 1 | h, sign, w | One gate leaf hinged at the origin, extending +X. o.w 2, o.h 2.2 |
| jersey_barrier | 2 x 0.6 x 0.93 | 252 | 2 | l, stripe | Concrete road barrier along X, 2.0 x 0.85 x 0.6 |
| radar_dish | 3.39 x 3.3 x 4 | 2694 | 7 |  | Radar tower base: concrete block hut 3 x 3, slewing ring at y 4.0 where `radar_head` sits |
| radar_head | 7.04 x 3.42 x 2.88 | 2180 | 2 | w | Rotating search antenna, 7 m wide, turns about the origin (Y); faces +Z. Place at y 4.0 on `radar_dish`. |
| satellite_dish | 2.34 x 2.07 x 2.61 | 1120 | 2 | tilt | 2.4 m dish on a tripod mount, aims up and towards +Z. o.tilt 0.6 |
| tent_military | 5.62 x 5.12 x 2.46 | 1254 | 7 | l, open | Ridge tent, 4 x 2.4 x 5 along Z, entrance +Z. o.open flaps. Hollow, walkable |
| watchtower | 3.5 x 3.5 x 7.56 | 3694 | 18 | floor, on, snow | Timber guard tower, 3 x 7.4 x 3; platform floor at y 4.6 (2.6 square), ladder on +Z to a hatch gap. o.snow, o.on searchlight Glow at [-0.78, 5.95, 1.4]. |

## Vehicles and parking (`vehicles.ts`)

| Prop | w x d x h (m) | tris | col | Options | Notes |
|---|---|---|---|---|---|
| forklift | 1.08 x 3.28 x 2.2 | 4992 | 3 | lift, load, on | Counterbalance forklift, 1.1 x 2.1 x 2.9; forks at y 0.08 (o.lift raises them). o.load puts a crate on a pallet |
| jeep | 1.99 x 3.91 x 2.4 | 4212 | 3 | aerial, color, lights, snow, top | Open field car, 3.4 x 1.6 x 1.8 with the canvas top. o.top=false folds it, o.color, o.lights, o.snow |
| parked_car | 1.97 x 4.91 x 1.65 | 3502 | 2 | aerial, color, flat, kind, lights, snow | 1980s car. o.kind 'saloon'/'hatch'/'limo', o.color, o.lights, o.snow, o.flat (index of a flat tyre) |
| parking_barrier | 3.7 x 0.39 x 1.05 | 236 | 2 | up, w | Red-white boom on a cabinet; the boom runs to +X. o.up 0..1, o.w boom length |
| snowmobile | 0.93 x 2.73 x 1.14 | 1108 | 2 | color | Snowmobile, 2.7 x 0.95 x 1.2. o.color, o.cover (tarpaulin) |
| ticket_machine | 0.42 x 0.37 x 1.56 | 168 | 1 | on | Garage pay machine. o.on |
| traffic_cone | 0.3 x 0.3 x 0.46 | 136 | 0 | fallen |  |
| truck_military | 2.88 x 7.03 x 2.96 | 9261 | 16 | back, canvas, lights, snow | Military 6x6 cargo truck with canvas tilt, 6.7 x 2.4 x 2.9 (3 m). Bed floor at y 1.25. o.canvas=false shows an open bed, o.back 'closed' ties the rear flap; otherwise the bed can be climbed into and hides you, o.lights, o.snow |
| van | 2.33 x 4.74 x 1.98 | 3190 | 2 | color, lights, open, windows | Panel van, 4.6 x 1.95 x 2.0. o.color, o.windows, o.lights, o.open (rear doors at -Z, empty load bay you can hide in: floor y 0.5, 1.35 m headroom) |
| wheel_stop | 1.8 x 0.16 x 0.1 | 52 | 0 | w | Concrete wheel stop, 1.8 m. |

## Submarine pen and dock (`dock.ts`)

| Prop | w x d x h (m) | tris | col | Options | Notes |
|---|---|---|---|---|---|
| bollard | 0.6 x 0.58 x 0.59 | 316 | 1 | twin |  |
| cable_reel | 0.65 x 0.98 x 1 | 1304 | 1 | empty, flat, r, w | Wooden cable drum. o.r 0.5, o.flat lies on its side (table), o.empty |
| catwalk | 1.25 x 4.04 x 1.2 | 892 | 3 | hang, l, legs, railMat, rails, w | Steel walkway along Z, deck top at y 0. o.l 4, o.w 1.2, o.rails 'both'/'left'/'right'/'none' (left = -X), o.hang rods upward, o.legs downward (metres) |
| chain_hoist | 0.33 x 0.23 x 2.02; y -2.01..0.01 | 3400 | 0 | drop | Hand chain hoist hanging from the origin. o.drop 1.6 |
| control_cabin | 3.12 x 2.52 x 2.58 | 2334 | 10 | d, on, w | Glazed control hut, 3.0 x 2.4 x 2.6 h, console and chair inside, doorway on -X. o.w, o.d, o.on Glow at [0, 2.39, 0]. |
| crane_hook | 0.4 x 0.21 x 4.9; y -4.89..0 | 402 | 1 | drop | Hook block hanging o.drop metres (4) below the origin on four falls of wire. |
| dock_ladder | 0.43 x 0.19 x 3 | 448 | 1 | h, hoops, mat, top | Fixed steel ladder on a wall or quay. o.h 3, o.hoops safety cage, o.top extends the stringers over the edge |
| gangway | 0.95 x 5.03 x 1.18 | 1044 | 3 | l, rise, w | Bridge from quay to boat along Z. o.l length 5, o.rise height gained at +Z, o.w 0.9 |
| gantry_crane | 10.41 x 2.69 x 1.95 | 3152 | 6 | cab, span, trolley | Overhead travelling crane: twin box girders along X on end carriages. Origin at rail-top height, centre. o.span 10, o.trolley x offset, o.cab. Hook is `crane_hook`, hung at [trolley, -0.4, 0] |
| life_ring | 0.74 x 0.13 x 0.74 | 780 | 0 | hook |  |
| mooring_rope | 1.5 x 0.81 x 0.23 | 804 | 0 | loop, sag, to, y | Coil on the floor; or a sagging line with o.to [x, y, z] (o.sag); o.loop puts an eye round a bollard at the origin |
| oil_drum | 0.59 x 0.59 x 0.88 | 544 | 1 | color, fallen, glow, open | 200 l drum, 0.58 x 0.88. o.color 0..2 texture variant, o.open, o.fallen, o.glow for a brazier |
| submarine | 5.5 x 46.35 x 13.18; y -3.83..9.35 | 9582 | 37 | flag, half, hatch, lights, number, rails, sailplanes | Surfaced diesel-electric boat, 46 m long, bow at +Z. y = 0 is the WATERLINE: deck at y 1.55, keel about y -3.1. Beam 5.2 m. Deck is walkable (flat 2.0 m wide plus sloping casing). Sail at z 1.5..9, bridge floor at y 4.9 (climb the starboard rungs at x 1.05, z 5). o.hatch opens the aft deck hatch (z -5, 0.75 m square hole, ladder); o.rails; o.half cuts everything below y -0.6 (water hides it); o.planes 'down' |
| tool_chest | 0.75 x 0.47 x 1.36 | 826 | 1 | open |  |
| torpedo | 0.54 x 6.16 x 0.52 | 520 | 1 | head, mat | Heavyweight torpedo lying along Z, 6.2 m x 0.53, axis at y 0.27. |
| torpedo_trolley | 1.04 x 5.06 x 0.69 | 962 | 1 | loaded | Rail trolley for a torpedo, 1.0 x 0.55 x 4.2. o.loaded |
| welding_set | 0.99 x 0.93 x 1.55 | 944 | 1 |  | Oxy-acetylene set on a two-wheeled trolley. |
| winch | 1.51 x 1.38 x 1 | 1528 | 1 | wire, wireUp, wireZ | Deck winch with drum and motor, 1.4 x 0.95 x 0.9; the wire leaves towards +Z. |
| work_lamp | 0.88 x 0.82 x 1.71 | 480 | 1 | low, on | Tripod halogen, 1.75 m, aimed along +Z. o.on, o.low for a floor stand Glow at [0, 1.61, 0.1]. |

## Castle (`castle.ts`)

| Prop | w x d x h (m) | tris | col | Options | Notes |
|---|---|---|---|---|---|
| altar | 2.3 x 1.25 x 1.67 | 1514 | 2 | on | Stone altar with linen, cross and candles, 1.8 x 1.0 x 0.8. o.on Glow at [0, 1.45, -0.18]. |
| arch_stone | 4.82 x 0.64 x 4.44 | 636 | 2 | d, h, piers, rise, span, t | Freestanding pointed arch across X. o.span 4 clear width, o.h 4 clear height at the apex, o.d 0.5, o.t 0.34 ring width, o.piers false for the ring only (then y 0 is the springing) |
| banquet_chair | 0.48 x 0.54 x 1.29 | 564 | 2 | arms, mat | High-backed carved chair in red velvet. Sitter faces +Z. |
| banquet_set | 2.36 x 7.22 x 1.38 | 22572 | 41 | ends, gaps, l, panic, seats, seed, used, w | Table along Z with chairs down both sides, some pushed back or knocked over (o.panic). Same options as banquet_table; o.w total footprint about 2.6 |
| banquet_table | 1.39 x 6.18 x 1.38 | 11460 | 5 | cloth, dressed, drop, ends, l, runner, seats, used, w | Long table running along Z. o.l 6, o.w 1.2, o.cloth false for bare oak, o.dressed false for empty, o.on candles, o.used after the meal, o.seats pitch 0.68 |
| battlement | 4 x 0.6 x 1.88 | 346 | 4 | l, seed, snow | Crenellated parapet along X, outer face +Z. o.l 4, low wall 0.9, merlons to 1.8, 0.5 thick. o.snow |
| bearskin | 1.84 x 2.18 x 0.25 | 710 | 0 | white | Bear pelt on the floor, head towards +Z, 1.8 x 2.2 |
| bookcase_old | 1.56 x 0.54 x 2.4 | 1024 | 1 | fill, h, ladder, top, w | Carved open bookcase, 1.4 x 2.4 x 0.42 against a wall. o.w, o.h, o.ladder |
| cable_car | 1.98 x 6 x 4.54 | 2062 | 20 | color, on, open, rope | Cable car cabin, 1.9 x 2.35 x 2.6, floor at y 0.12, hanger rises to the haul rope at y 4.4 (rope runs along Z). Doorway on +X: o.open (default true). Hollow inside; o.on interior lamp, o.color |
| candle_stand | 0.43 x 0.43 x 1.39 | 1442 | 1 | mat, n, on | Floor-standing iron candle stand, five candles; flames at y 1.35. o.on, o.n 1/3/5 Glow at [0, 1.37, 0]. |
| chandelier_chain | 0.24 x 0.23 x 2.03; y -2.03..0 | 780 | 1 | l | Ceiling rose and chain, hanging o.l (2) metres down from the origin; the small collider is the thing to shoot. |
| chandelier_iron | 2.54 x 2.54 x 1.3; y -1.22..0.08 | 6254 | 1 | candles, on, r | Two-tier wrought ring chandelier hanging from the origin; pair with `chandelier_chain` above. o.r 1.1, o.on. Rings at y -0.85 and -0.35: put the light at -0.7. One collider so it can fall as a dynProp. Glow at [0, -0.36, 0]. |
| chapel_pew | 1.82 x 0.72 x 1.05 | 508 | 2 | books, w | Bench seat facing +Z, o.w 1.8 |
| chess_table | 0.62 x 0.62 x 0.78 | 2886 | 2 | chairs | Pedestal table with a game in progress, 0.62 square. o.chairs adds two |
| column_stone | 0.93 x 0.93 x 4 | 664 | 2 | h, plain, r | Clustered pier. o.h 4, o.r 0.32 |
| decanter_tray | 0.48 x 0.31 x 0.26 | 540 | 0 | fill |  |
| fire_logs | 0.83 x 0.51 x 0.44 | 1520 | 0 | on, w | Logs and flames for any hearth, 0.9 x 0.5 x 0.45. o.on, o.w |
| fireplace_stone | 3.52 x 1.4 x 3.2 | 5871 | 5 | candles, dressed, h, on, w | Great hall hearth on a wall: 3.4 wide, breast reaches o.h (3.2), 0.95 deep. o.on, o.w. Firelight at y 0.5, z 0.6 Glow at [0, 1.38, 0.5]. |
| four_poster_bed | 1.94 x 2.29 x 2.2 | 2880 | 7 | curtains, rumpled | 1.9 x 2.25 h x 2.25, headboard at -Z. o.curtains false, o.rumpled |
| globe | 0.68 x 0.68 x 1.02 | 1476 | 1 |  |  |
| gramophone | 0.6 x 0.59 x 0.94 | 980 | 0 |  |  |
| hanging_pans | 1.42 x 0.65 x 1.23; y -1.21..0.02 | 3484 | 0 | drop, w | Ceiling rack, origin at the ceiling. o.drop 0.7, o.w 1.4 |
| kitchen_range | 1.86 x 0.85 x 2.6 | 3080 | 2 | dressed, flue, on | Cast iron range, 1.8 x 0.9 x 0.75, with splashback shelf to 1.5. o.on glows at the fire door Glow at [0, 0.61, 0.39]. |
| kitchen_table_set | 2 x 1.28 x 1.12 | 3232 | 7 | dressed, stools | Scrubbed prep table 2.0 x 0.9 with food being cut. o.dressed, o.stools |
| portcullis | 2.6 x 0.1 x 3 | 3164 | 1 | h, raise, w | o.w 2.6, o.h 3 iron-shod oak grid; o.raise lifts it. Origin at floor centre. |
| sledge | 0.53 x 1.96 x 0.34 | 520 | 1 | loaded |  |
| spiral_stair | 3 x 3 x 4.91 | 960 | 22 | a0, dir, h, newel, r, rope, steps, turn, wall | Stone spiral. o.r 1.5, o.h 4, o.turn total radians (default 1 turn per 3.2 m), o.dir 1/-1, starts at angle o.a0 (0 = +X). Each step has its own collider; rise about 0.19. o.wall adds an outer drum. |
| stained_window | 1.8 x 0.24 x 3.45 | 671 | 0 | h, lights, lit, w | Stone lancet window with leaded glass. o.w 1.4, o.h 3.2, o.lit moonlight or room glow (default 0.45), o.lights 1/2 |
| stone_well | 2.02 x 1.5 x 2.61 | 1468 | 4 | snow | Courtyard well with windlass and shingled roof, 1.5 x 2.5. o.snow |
| stool | 0.35 x 0.32 x 0.46 | 160 | 1 | h | Three-legged milking stool, 0.45 high. |
| suit_of_armour | 0.75 x 0.73 x 2.39 | 2438 | 1 | plume, weapon |  |
| tapestry | 1.52 x 0.09 x 2.43 | 368 | 0 | h, i, seed, w | Wall hanging on a rod. o.i 0..4 (0-2 heraldic banners, 3-4 large pictorial), o.w, o.h; bottom edge at y 0 |
| telephone_ornate | 0.22 x 0.17 x 0.18 | 824 | 0 | offhook |  |
| throne | 0.9 x 0.81 x 2.12 | 1316 | 2 | mat |  |
| trophy_head | 0.85 x 0.5 x 1.17 | 690 | 0 | skull | Red deer on an oak shield, 0.85 x 0.95 x 0.5; origin at the bottom of the shield. o.skull just skull and antlers |
| vault_rib | 4.17 x 0.38 x 2.47; y -0.42..2.05 | 496 | 0 | boss, rise, span | Moulded ceiling rib spanning o.span (4) along X from springing at y 0 to o.rise (2) at the boss; yaw two of them to cross. o.boss |
| wall_torch_electric | 0.15 x 0.27 x 0.54 | 410 | 0 | on | Iron bracket torch with an electric flame bulb; light at y 0.46, z 0.2. o.on Glow at [0, 0.46, 0.2]. |
| wardrobe | 1.54 x 0.8 x 2.24 | 1986 | 5 | nodoors, open | Hide-inside wardrobe, 1.4 x 2.1 x 0.65, coats inside. o.open 0..1 swings both doors, o.nodoors (then add two `wardrobe_door` at [-0.63, 0.16, 0.3] and [0.63, 0.16, 0.3] with right:true) |
| wardrobe_door | 0.61 x 0.08 x 1.72 | 436 | 1 | mat, right | One wardrobe door hung at its left edge (hinge at origin, opens towards +Z with negative yaw). 0.62 x 1.72; o.right hinges on the right edge. |
| weapon_display | 1.06 x 0.1 x 0.87 | 425 | 0 | i, kind, shield | Shield and crossed blades on a wall, 1.2 square. o.kind 'swords' / 'axes' / 'rifles' |
| wine_barrel | 0.72 x 0.96 x 0.86 | 660 | 1 | len, r, upright | o.lying on a cradle (default) 1.0 long along Z x 0.8; o.upright. Tap faces +Z. o.r 0.38 |
| wine_rack | 1.64 x 0.4 x 1.82 | 4392 | 1 | fill | Diamond-grid bottle rack, 1.6 x 1.8 x 0.4, against a wall. o.fill 0..1 |
| wooden_shutter | 0.55 x 0.06 x 1.4 | 272 | 0 | h, mat, open, pair, w | Plank shutter leaf on strap hinges, hinge edge at -X. 0.55 x 1.4; o.pair gives both leaves of a 1.1 window, o.open angle |

## Embassy (`embassy.ts`)

| Prop | w x d x h (m) | tris | col | Options | Notes |
|---|---|---|---|---|---|
| bannister | 2.12 x 0.12 x 1.09 | 1584 | 3 | h, l, newel, rise, white | Turned balusters and handrail along X. o.l 2, o.rise climbs towards +X (total metres; stairs), o.newel 'both'/'left'/'right'/'none', o.h 0.92 |
| barricade | 2.66 x 1.69 x 1.76 | 2266 | 3 |  | Furniture heaped against a door: upturned desk, cabinet, chairs, mattress. 2.4 x 1.6 x 1.1; blocks movement and sight up to about 1.2 m |
| bookcase_glass | 1.32 x 0.5 x 2.2 | 1244 | 2 | w | Glazed bookcase on cupboards, 1.2 x 2.25 x 0.42 against a wall. o.w; glass: sight passes, bullets pass |
| bust | 0.4 x 0.4 x 1.75 | 1240 | 1 | nopedestal | Marble head and shoulders on a column pedestal, 1.75 tall. o.nopedestal for just the bust |
| chaise | 1.78 x 0.68 x 0.91 | 932 | 2 | color | Day bed, 1.7 long along X, raised end at -X. o.color 'red'/'green'/'cream' |
| column_classical | 0.68 x 0.66 x 3.2 | 1556 | 2 | h, mat, order, r | Fluted column. o.h 3.2, o.r 0.28, o.order 'ionic'/'doric', o.mat |
| console_table | 1.2 x 0.4 x 1.21 | 1424 | 3 | dressed, seed | Demi console with marble top, 1.2 x 0.86 x 0.4 against a wall. o.dressed |
| curtain | 2.08 x 0.13 x 2.72 | 1536 | 0 | h, mat, open, pelmet, tied, torn, w | Pair of drapes on a pole. o.w 1.6, o.h 2.7, o.open 0..1 (default 0.75), o.mat 'curtain_red'/'curtain_green'/'curtain_net', o.pelmet, o.torn |
| dining_chair | 0.49 x 0.54 x 0.99 | 348 | 2 | color | Balloon-back dining chair, sitter faces +Z |
| dining_table_set | 3.63 x 2.13 x 1.41 | 9632 | 19 | dressed, on, panic, seed, w | Polished table along X, 3 x 1.2 with 8 chairs (2 m deep in all). o.dressed, o.panic knocks chairs over, o.w |
| drinks_trolley | 0.92 x 0.5 x 1.03 | 2134 | 1 |  | Two-tier brass trolley of bottles, 0.8 x 0.85 x 0.45 |
| fireplace_marble | 1.78 x 0.75 x 1.48 | 2318 | 1 | dressed, mirror, on | Louis-style chimneypiece on a wall, 1.7 x 1.2 x 0.35. o.on fire, o.mirror above, o.dressed Glow at [0, 0.25, 0.19]. |
| flag_stand | 0.57 x 0.33 x 2.42 | 464 | 1 | mat, seed |  |
| glass_shards | 1.16 x 1.1 x 0.02 | 40 | 0 | r | Broken window glass on the floor, 1.2 across. Crunches: give it a glass surface in the level. |
| grand_piano | 1.49 x 2.8 x 1.83 | 1918 | 6 | dressed, lid, on, stool | Boudoir grand, 1.5 wide x 2.1 long; keyboard at +Z, lid propped (o.lid false closes it). o.stool |
| grandfather_clock | 0.51 x 0.33 x 2.22 | 1072 | 1 | nopendulum | Longcase clock, 0.5 x 2.2 x 0.28 against a wall |
| mirror_ornate | 0.95 x 0.07 x 1.39 | 382 | 0 | h, w | Gilt mirror hung on a wall. o.w 0.9, o.h 1.2 |
| painting | 0.99 x 0.06 x 1.01 | 234 | 0 | frame, h, i, light, on, tilt, w | o.i 0..5 picture (0,1,4 portraits), o.w, o.h, o.frame 'gold'/'wood', o.tilt crooked, o.light picture lamp (lit unless o.on false) |
| persian_rug | 3.1 x 2 x 0.01 | 132 | 0 | d, i, ruck, seed, w | 3 x 2 m (long along X). o.i 0/1 pattern, o.w, o.d, o.ruck pushes up a fold |
| rubble | 2.01 x 2.06 x 0.41 | 776 | 1 | r, seed | Fallen plaster, laths and brick after a breach. o.r 0.9 radius |
| side_table_lamp | 0.51 x 0.5 x 1.14 | 1324 | 2 | color, dressed, on, lamp | Round occasional table with a lit lamp; light at y 1.02. `lamp: false` where the mission's own lamp stands on it (table top y 0.6). o.on Glow at [0, 1.02, -0.02]. |
| stanchion | 0.32 x 0.32 x 1.01 | 168 | 1 | to | Brass post; o.to [x, z] slings a red rope to the next one |
| telex_machine | 0.72 x 0.99 x 1.28 | 1922 | 1 | on | Teleprinter on a pedestal with paper, 0.6 x 1.05 x 0.65 |
| umbrella_stand | 0.29 x 0.28 x 0.88 | 498 | 0 |  |  |
| vase | 0.24 x 0.24 x 0.36 | 168 | 0 | flowers, h, kind, mat | o.h 0.36, o.flowers (default by seed), o.kind 0 baluster / 1 bottle / 2 urn |

## Outdoors (`outdoor.ts`)

| Prop | w x d x h (m) | tris | col | Options | Notes |
|---|---|---|---|---|---|
| bench_outdoor | 1.6 x 0.6 x 0.89 | 744 | 2 | snow | Slatted park bench, 1.6 m, seat faces +Z. o.snow |
| bush | 1.43 x 1.32 x 1.01 | 88 | 1 | h, kind, seed, snow | Low scrub, about 1.2 across. o.snow (default) puts a crust on it, o.kind 'fir' for a small spruce shrub |
| dead_tree | 5.54 x 5.91 x 6.73 | 1286 | 1 | birch, h | Bare larch or oak with real limbs. o.h 6, o.snow |
| dumpster | 1.7 x 1.12 x 1.27 | 622 | 1 | mat, open | Wheeled street skip, 1.4 x 1.3 x 1.0. o.open |
| flagpole | 2.15 x 0.8 x 8.14 | 432 | 1 | flag, h, seed |  |
| icicles | 1 x 0.07 x 0.39; y -0.33..0.06 | 402 | 0 | drop, l | Fringe hanging from an edge: origin at the TOP, along X, hangs -Y. o.l 1, o.drop 0.4 |
| log_pile | 2.18 x 0.61 x 1.28 | 1684 | 1 | h, seed, snow, w | Stacked firewood between posts, 2.0 x 1.1 x 0.6. o.w, o.h, o.snow |
| manhole | 0.69 x 0.68 x 0.03 | 212 | 0 |  |  |
| pine_far | 4.91 x 4.91 x 9.29 | 8 | 0 | h | Two crossed cards; for tree lines beyond the playable area. o.h 9 |
| pine_tree | 3.16 x 3.38 x 9.64; y -0.45..9.19 | 740 | 2 | h, kind, lod, snow | Snow-laden spruce. o.h 9, o.kind 0 full / 1 slender / 2 sparse old tree, o.snow false darkens it, o.lod cheap version for distance |
| rock | 1.4 x 1.26 x 1.18 | 352 | 1 | h, mat, s, seed, snow | Angular boulder. o.s size (1.4), o.h height ratio (0.7), o.snow true (default) snowy top, o.mat |
| signpost | 1.38 x 0.42 x 2.42 | 226 | 1 | arms, snow | Alpine finger post. o.arms 3, o.snow |
| ski_rack | 1.4 x 0.32 x 2.03 | 998 | 1 | n | Skis and poles leaning on a rail, 1.4 wide against a wall |
| snow_drift | 2.5 x 1.5 x 0.39 | 160 | 1 | d, h, mat, seed, w, wall | Soft ridge of wind-blown snow, 2.5 x 0.5 x 1.5. o.w, o.h, o.d; o.wall leaves the -Z edge high to lean on a wall |
| snow_pole | 0.05 x 0.04 x 2.04 | 140 | 0 |  | Orange-and-black snow marker stake, 2 m. |
| stone_wall | 3 x 0.53 x 1.23 | 500 | 1 | broken, h, l, seed, snow | Rough stone garden or field wall along X, 3 x 1.1 x 0.5. o.l, o.h, o.snow, o.broken |
| trash_bags | 0.71 x 1.09 x 0.58 | 402 | 1 | n | Tied refuse sacks. o.n 3 |
| tree_stump | 0.81 x 0.73 x 0.45 | 106 | 1 | axe, h, seed, snow |  |

## Trains (`train.ts`)

| Prop | w x d x h (m) | tris | col | Options | Notes |
|---|---|---|---|---|---|
| air_cock | 0.1 x 0.3 x 0.1; y -0.05..0.06 | 124 | 0 | shut | Air cock on the end of the brake pipe: a red handle, along the pipe when open, across it when shut. o.shut; wall piece, pipe along +Z |
| air_hose | 0.92 x 0.16 x 0.38; y -0.35..0.03 | 132 | 0 | parted | Brake hoses between two coaches along X, 0.9 apart, sagging. o.parted: hanging down |
| bell_board | 0.42 x 0.06 x 0.28; y -0.08..0.2 | 228 | 0 | n | Bell board: six little windows, one drops when somebody rings. o.n which one (1..6), wall piece at its own height |
| bell_push | 0.07 x 0.02 x 0.11; y -0.06..0.06 | 76 | 0 |  | Bell push on a brass plate, wall piece at its own height. |
| bellows_light | 1.18 x 1.06 x 2.16 | 48 | 0 |  | Light that comes through the folds of the bellows: seven slits on each side. Its strength is set by the mission. |
| brake_wheel | 0.37 x 0.37 x 1.02 | 420 | 1 |  | Brass hand-wheel of the screw brake on its column, 0.95 high. |
| clothes_niche | 0.97 x 0.67 x 2.25 | 2430 | 4 | mat | Clothes recess in the corner of a sleeping compartment: a panel on one side, a brass rod, two coats, and a heavy curtain with a slit to look through. One can stand in it. 0.7 wide, 0.66 deep, 2.1 high, open side +Z; the panel at +X. o.mat |
| coach_drift | 0.86 x 0.48 x 0.09 | 90 | 0 | d, h, seed, w | Snow blown in through the bellows: a drift along a wall, 0.5 deep, thinning out. o.w 0.9, o.h 0.09, o.seed |
| coach_notice | 0.27 x 0.01 x 0.14; y -0.07..0.07 | 94 | 0 | n, w | Enamel notice, wall piece. o.n 0 lean out, 1 emergency brake, 2 WC, 3 smoking, 4 shut the door, 5 overhead wire, 6 do not open, 7 conductor; o.w 0.26 |
| coach_plate | 0.43 x 0.01 x 0.22; y -0.11..0.11 | 94 | 0 | n, w | Enamel plate with the number and kind of the coach, wall piece. o.n 0..7, o.w 0.42 |
| courier_case | 0.46 x 0.39 x 0.12 | 268 | 0 | chain | THE case: black leather, steel corners, a number plate, 0.46 x 0.34 x 0.12, lying on its back. o.chain a chain of that length leads off to -X |
| door_light | 0.7 x 0.34 x 0.01 | 14 | 0 | mat, w | The light of a corridor under a shut door: a bright line and its reflection on the floor. Origin on the floor under the door, front +Z into the dark room. o.w 0.7, o.mat |
| emergency_brake | 0.2 x 0.09 x 0.13; y -0.07..0.07 | 152 | 0 |  | Emergency brake: red handle in a box on the wall, lead seal. |
| fir_far | 4.8 x 4.8 x 9.35; y -0.2..9.15 | 8 | 0 | h | Spruce with snow lying on its boughs, for distance: three crossed cards, 0.5 wide to 1 high. o.h 9, o.seed |
| hanging_coat | 0.57 x 0.2 x 1.05; y -1.09..-0.04 | 348 | 0 | cap, mat | Overcoat on a hook, 1.05 long. o.mat, o.cap |
| hanging_ladle | 0.08 x 0.08 x 0.37; y -0.37..0 | 138 | 0 |  | Ladle or skimmer on its hook. |
| hanging_lantern | 0.16 x 0.15 x 0.41; y -0.41..0 | 306 | 0 | on | Guard's oil lantern on a hook, 0.42 long. o.on |
| hanging_pan | 0.22 x 0.09 x 0.42; y -0.42..0 | 64 | 0 | copper, r | A saucepan on its hook over the range. o.r 0.11 |
| hanging_strap | 0.13 x 0.12 x 0.26; y -0.26..0 | 180 | 0 |  | Leather strap with a ring, to hold on to. |
| lookout_dome | 1.1 x 0.74 x 0.58; y -0.03..0.55 | 132 | 5 | d, w | Lookout box on a coach roof: four panes in an iron frame under a tin lid, 0.55 high. Origin on the roof. o.w 0.96, o.d 0.6 |
| lookout_step | 0.66 x 0.44 x 2.06 | 232 | 1 |  | What one climbs to sit in the lookout: two iron steps, a foot board at 1.62 and a round leather seat at 2.06, on a pole. |
| mail_frame | 1.51 x 0.5 x 2.11 | 884 | 1 | w | Pigeon-hole frame for sorting mail, 1.5 x 0.32 x 2.1, wall piece, with a sorting shelf at 0.86. |
| mail_sacks | 1.61 x 0.98 x 0.78 | 960 | 1 | n | Mail sacks. o.n 1..6 in a heap; o.hung on a rail |
| pantograph | 2.29 x 1.72 x 2.26 | 844 | 0 |  | Current collector on an engine roof: a hinged diamond of tubes, 2.25 up to the wire, on four insulators. |
| rail_bogie | 3.43 x 2.16 x 0.93 | 1328 | 0 |  | Two-axle bogie, wheels 0.92, 2.5 m between axles; y = 0 at the top of the rail. |
| rail_bridge | 12.14 x 5.74 x 3.99; y -1.05..2.94 | 1064 | 0 |  | Lattice girder on both sides, 12 m, deck below, nothing under it. |
| rail_buffer | 0.57 x 0.41 x 0.42; y -0.21..0.21 | 148 | 0 |  | Side buffer, plate towards +X, 0.6 long. |
| rail_ground | 24 x 352 x 54.85; y -0.89..53.96 | 240 | 0 | from, seed, to | Snow beside and below the track, 24 m. o.from, o.to: how the land lies at both ends (see `lie`), so that every piece meets the next one; o.seed |
| rail_hill | 91.85 x 170 x 69.4; y -1.41..67.99 | 1468 | 0 | seed | The mountainside a tunnel goes into, to stand with `rail_portal`: rock where it is steep, snow where it can lie, firs on the ledges. 170 wide, 84 deep; meets level snow (`rail_ground` with 0, 0). o.seed |
| rail_km_board | 0.85 x 0.5 x 3.3; y -0.8..2.5 | 200 | 0 |  | Board with the kilometre: white, 0.62 x 0.42, on a post on the north side. The number is drawn by the mission. |
| rail_mast | 0.39 x 3.18 x 9.5; y -0.8..8.7 | 1104 | 0 |  | Mast of the overhead line on the south side: lattice, arm, insulators. |
| rail_platform | 24 x 6.45 x 6.2; y -0.35..5.85 | 624 | 0 | kind, style, name | Platform piece on the north side, 24 m: edge, lamps, snow, a bench. o.kind 'plain' | 'house': with the station building behind it (then 29.6 x 17.4 x 13.3, y -1.9..11.4, about 15,500 triangles); o.style 'stone' | 'timber' | 'plaster'; o.name picks the station's name |
| guard_valve | 0.15 x 1.3 x 0.12; y -1.1..0.2 | small | 0 | open | Guard's brake valve on an open end platform: pipe, cock at chest height, red handle. o.open: handle down |
| duct_seams | as long as o.at says | small | 0 | at, w, h | Flat bands with rivets right round the inside of an air duct, at the places o.at along x |
| rail_portal | 5.78 x 13.08 x 9.63; y -1.6..8.03 | 2395 | 0 | back | Tunnel mouth, seen from +X: dressed stone round the arch, a wall with a coping, two stepped wing walls, black inside. The hill is a prop of its own (`rail_hill`). o.back: the far end, without the lamp bracket |
| rail_portal_lamp | 0.8 x 10 x 7.6; y -4.6..3 | 96 | 0 |  | The lamp over a tunnel mouth, with its halo. The mission makes it larger with the distance, as a lamp in the night is. |
| rail_track | 12 x 5.4 x 0.75; y -0.75..0 | 264 | 0 | l | Ballast, sleepers and two rails. o.l 12 |
| rail_tunnel | 12 x 4.4 x 5.54; y -0.6..4.94 | 328 | 0 | l, lamp, mat, niche | Tunnel lining. o.l 12, o.lamp a caged lamp on the north wall, o.niche a refuge in the south wall |
| rail_village | 58.8 x 26.7 x 26.6; y -3..23.5 | 8224 | 0 |  | Church, inn, four houses and a barn on their own footings in the snow, windows lit. Its front faces -Z, towards the line; stands far off. |
| roof_ventilator | 0.5 x 0.16 x 0.28; y -0.04..0.24 | 140 | 0 |  | Torpedo ventilator on a coach roof, 0.5 long along X, origin on the roof. |
| screw_coupling | 1.34 x 0.14 x 0.44; y -0.32..0.12 | 376 | 0 | off, slack | Hook and screw coupling between two coaches along X, 1.3 long. o.slack 0..1, o.off: shackle lifted off and hanging |
| signal_lantern | 0.6 x 0.15 x 0.6; y -0.53..0.07 | 190 | 0 | on | Oil lantern of the guard with a red and a white glass, 0.34 high, hanging from y 0. |
| station_clock | 0.34 x 0.06 x 0.34; y -0.17..0.17 | 332 | 0 | r, t | Station clock with moving hands. o.t seconds since midnight, o.r 0.17; wall piece at its own height, centre at y 0 |
| station_master | 0.74 x 0.53 x 1.81 | 462 | 0 |  | The man on the platform at night, 1.78: long coat, cap, a lantern in his hand. A figure for passing trains; nobody ever stands before him. |
| suitcase | 0.6 x 0.2 x 0.45 | 174 | 0 | h, lying, mat, w, x, y, z | Travelling case, 0.6 x 0.4 x 0.19. o.lying, o.mat, o.w |
| table_glasses | 0.26 x 0.14 x 0.17 | 240 | 0 |  | Two wine glasses and a carafe on a cloth: they tremble. Origin on the table. |
| train_ashtray | 0.15 x 0.15 x 0.04 | 120 | 0 | stand | Brass ashtray and a pack on the wall ledge; standing ashtray 0.62 high with o.stand |
| train_bench | 1.1 x 0.42 x 0.45 | 248 | 1 | w | Slatted bench along a wall, 0.44 high. o.w 1.1 |
| train_berth | 0.8 x 1.84 x 0.7 | 544 | 1 | blanket, made, plush, seat, upper, wood | Sleeping berth, 0.8 x 1.84, head at -Z. o.upper adds the upper berth folded down, o.made false: slept in, o.seat day position with a back at -X. o.plush, o.blanket, o.wood materials |
| train_counter | 1.04 x 0.52 x 1 | 308 | 1 | bar, w | Working counter of steel or, with o.bar, a dark bar with bottles behind it. Wall piece, 0.5 deep, o.w 1 |
| train_curtain | 0.26 x 0.04 x 0.95; y -0.95..0 | 80 | 0 | h, mat, tie, w | One side of a pair of window curtains, gathered, 0.95 long. o.w 0.26, o.h, o.mat |
| train_curtain_rod | 1.23 x 0.06 x 0.03 | 256 | 0 | w | Brass rod with two end knobs for a pair of curtains, wall piece. o.w 1.2 |
| train_diner | 1.91 x 1 x 1.18 | 1540 | 5 | lamp, on, seats, set | Dining table on the car wall, reaching out to +Z, with high-backed seats on both sides. o.seats 4: 0.95 deep, two a side; 2: 0.6 deep. o.set laid, o.on candle lit |
| train_dome_lamp | 0.23 x 0.22 x 0.07; y -0.07..0 | 136 | 0 | on | Opal ceiling dome, 0.22 across. o.on |
| train_flap_table | 0.6 x 0.46 x 0.35 | 100 | 1 | dressed | Folding table under a window, 0.6 x 0.45, wall piece. o.dressed bottle and glass, papers |
| train_fold_seat | 0.38 x 0.36 x 0.91 | 276 | 0 | down | Folding seat of the steward, wall piece. o.down |
| train_heater | 1.02 x 0.07 x 0.22 | 300 | 0 | mat, w | Heater under a window: slotted sheet, warm pipes behind it. o.w 1, o.mat |
| train_luggage_rack | 1.7 x 0.37 x 0.2; y -0.17..0.03 | 240 | 0 | bags, w | Rack of brass and net over the seats, 1.7 long, wall piece at its own height. o.bags |
| train_night_lamp | 0.26 x 0.03 x 0.26; y -0.13..0.13 | 146 | 0 | on | Night light over a compartment door: a blue glass button in a nickel ring, wall piece. o.on |
| train_railing | 2.04 x 0.05 x 1.04 | 516 | 1 | w | Platform railing along X. o.w 2 |
| train_tulip_lamp | 0.09 x 0.12 x 0.15; y -0.03..0.12 | 176 | 0 | on | Small tulip lamp on a brass arm between two compartment doors, wall piece, 0.2 high. o.on |
| train_washstand | 0.56 x 0.44 x 1.7 | 330 | 1 |  | Corner washstand with a lid, 0.52 wide, wall piece. |
