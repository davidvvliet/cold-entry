# Sources of the realistic mode

Everything here is CC0 or made for this game.

<!-- materials: written by tools/hd-textures/docs.py -->
## Materials (`public/hd/tex`, `public/hd/materials.json`)

543 materials, masks, decals and skies for the realistic mode. 355 are built on the sources below, 188 are made entirely in code.

Every source is **CC0 1.0 (public domain dedication)**: free to use, change and redistribute, no attribution required.
- Poly Haven licence: https://polyhaven.com/license
- ambientCG licence: https://docs.ambientcg.com/license/
- Cleveland Museum of Art Open Access: https://www.clevelandart.org/open-access

Encoder: Khronos KTX-Software 4.4.2 (Apache 2.0), https://github.com/KhronosGroup/KTX-Software/releases/tag/v4.4.2. Only its output is in the repository.

### Reading materials.json
| Field | Meaning |
|---|---|
| `size`, `fit`, `surface`, `alpha` | as in `src/core/materials.json`: metres per tile, or the real size of a picture that is not a tile |
| `map` | base colour, sRGB; opacity in alpha (`alphaMode` mask or blend) |
| `hue` | r, g, b in sRGB that the colour map is multiplied by: the same picture in another shade (aged gold, warmer plaster) without a second file |
| `normal` | tangent space, OpenGL convention, +Y up |
| `normalXY` | true: X is in red, Y in ALPHA, `z = sqrt(1 - x*x - y*y)`; otherwise ordinary xyz |
| `orm` | R occlusion, G roughness, B metalness, linear |
| `height`, `heightM` | white is highest; full depth in metres, for parallax |
| `detail`, `detailSize`, `detailStrength` | a `detail_*` normal map, metres per tile, strength |
| `bump` | strength of the relief, 1 when absent |
| `stochastic` | true: random-offset tiling is safe. Anything with joints, pictures or lettering is false |
| `clearcoat`, `clearcoatRoughness`, `sheen`, `sheenRoughness`, `translucency`, `transmission`, `anisotropy` | 0..1, the usual physically based meaning (`coat` repeats `clearcoat`) |
| `emissive`, `emissiveMask` | the colour map also glows; suggested gain and which part |
| `kind` | on extras that are not surfaces: detail normal, masks (`channels` lists them), noise, screen, sky |
| `view`, `viewScale`, `meanLuminance`, `brightest` | skies: `file` is the light (HDR), `view` the sharp picture to look at, multiplied by `viewScale` to match it; direction of the moon or brightest lamp in three.js axes |

Images are stored bottom row first, so the UVs used with the classic PNGs fit unchanged.

### Rebuilding
```
cd tools/hd-textures
export HD_RAW=/some/empty/dir HD_WORK=/another KTX=/path/to/ktx     # originals take about 2 GB
python3 fetch.py            # originals at 2K, one at a time
python3 build.py            # everything, or modules or names: python3 build.py castle brick_b
python3 check.py --colour   # files, sizes, coverage, brightness against the classic, weight per mission
node preview.mjs out.png brick,castle_stone 2 300    # plane, sphere and classic side by side
HD_PAGE=wall node preview.mjs out.png brick 1 420     # as a wall at true size, from 1 m and 5 m
python3 docs.py             # this section
```

### Sources
| Source | Taken | Used in |
|---|---|---|
| [Poly Haven: plastered_wall](https://polyhaven.com/a/plastered_wall) | 2K maps | box_door, bullet_hole_plaster, bullet_hole_tile, lon_plaster, m8_render, m8_tile, office_wall, office_wall_lower, opera_gilt, opera_plaster, opera_stucco, plaster_moulding, terracotta, villa_ceiling |
| [Poly Haven: painted_plaster_wall](https://polyhaven.com/a/painted_plaster_wall) | 2K maps | office_wall_b, office_wall_lower_b, render_post |
| [Poly Haven: beige_wall_001](https://polyhaven.com/a/beige_wall_001) | 2K maps | office_wall_c |
| [Poly Haven: worn_plaster_wall](https://polyhaven.com/a/worn_plaster_wall) | 2K maps | plaster_cracked |
| [Poly Haven: damaged_plaster](https://polyhaven.com/a/damaged_plaster) | 2K maps | m8_church_plaster, plaster_cracked_b |
| [Poly Haven: concrete_wall_003](https://polyhaven.com/a/concrete_wall_003) | 2K maps | plaster_cracked_c |
| [Poly Haven: concrete_wall_007](https://polyhaven.com/a/concrete_wall_007) | 2K maps | concrete_stained, concrete_stained_b, concrete_wall, garage_wall_stripe, garage_wall_stripe_b |
| [Poly Haven: dirty_concrete](https://polyhaven.com/a/dirty_concrete) | 2K maps | algae_concrete, bullet_hole_brick, bullet_hole_concrete, m8_road, villa_tiles, waterline_concrete |
| [Poly Haven: concrete_floor_02](https://polyhaven.com/a/concrete_floor_02) | 2K maps | concrete_floor_b |
| [Poly Haven: concrete_floor_worn_001](https://polyhaven.com/a/concrete_floor_worn_001) | 2K maps | concrete_floor, hazard_floor |
| [Poly Haven: garage_floor](https://polyhaven.com/a/garage_floor) | 2K maps | garage_floor |
| [Poly Haven: hangar_concrete_floor](https://polyhaven.com/a/hangar_concrete_floor) | 2K maps | concrete_floor_c |
| [Poly Haven: concrete_layers_02](https://polyhaven.com/a/concrete_layers_02) | 2K maps | concrete_wall_b, pen_concrete_b |
| [Poly Haven: concrete_slab_wall](https://polyhaven.com/a/concrete_slab_wall) | 2K maps | concrete_wall_c, pen_concrete |
| [Poly Haven: concrete_moss](https://polyhaven.com/a/concrete_moss) | 2K maps | algae_concrete, dam_moss, dam_steel, dam_tide, waterline_concrete |
| [Poly Haven: european_walnut_veneer_04](https://polyhaven.com/a/european_walnut_veneer_04) | 2K maps | office_panel |
| [Poly Haven: rosewood_veneer1](https://polyhaven.com/a/rosewood_veneer1) | 2K maps | coach_boards, coach_boards_b, coach_door, coach_door_b, coach_door_c, coach_laminate, coach_mahogany, coach_maple, coach_painted, coach_tiles, coach_walnut, desk_wood_b, m7_door |
| [Poly Haven: teak_veneer](https://polyhaven.com/a/teak_veneer) | 2K maps | coach_boards, coach_boards_b, coach_door, coach_door_b, coach_door_c, coach_laminate, coach_mahogany, coach_maple, coach_painted, coach_tiles, coach_walnut, cork_board, desk_wood, door_office, m11_ply, m11_ply_deck, m7_door, m7_slats, m7_veneer, office_panel_b, stage_boards |
| [Poly Haven: dark_wood](https://polyhaven.com/a/dark_wood) | 2K maps | office_wall_lower, office_wall_lower_b |
| [Poly Haven: old_wooden_floor_01](https://polyhaven.com/a/old_wooden_floor_01) | 2K maps | floorboards |
| [Poly Haven: herringbone_parquet](https://polyhaven.com/a/herringbone_parquet) | 2K maps | parquet |
| [Poly Haven: rectangular_parquet](https://polyhaven.com/a/rectangular_parquet) | 2K maps | parquet_b |
| [Poly Haven: wood_table_worn](https://polyhaven.com/a/wood_table_worn) | 2K maps | castle_beam |
| [Poly Haven: medieval_wood](https://polyhaven.com/a/medieval_wood) | 2K maps | castle_door |
| [Poly Haven: weathered_planks](https://polyhaven.com/a/weathered_planks) | 2K maps | canal_shutter, castle_wood, gridiron, scene_canvas, water_gate |
| [Poly Haven: weathered_brown_planks](https://polyhaven.com/a/weathered_brown_planks) | 2K maps | castle_wood_b, crate_wood, crate_wood_en, crate_wood_ru |
| [Poly Haven: brown_planks_03](https://polyhaven.com/a/brown_planks_03) | 2K maps | castle_wood_c |
| [Poly Haven: raw_plank_wall](https://polyhaven.com/a/raw_plank_wall) | 2K maps | bullet_hole_wood, crate_mil, crate_mil_b, crate_mil_b_de, crate_mil_b_ru, crate_mil_de, crate_mil_ru, crate_wood, crate_wood_en, crate_wood_ru |
| [Poly Haven: dark_paneled_wood](https://polyhaven.com/a/dark_paneled_wood) | 2K maps | wainscot_b |
| [Poly Haven: wooden_panels](https://polyhaven.com/a/wooden_panels) | 2K maps | wainscot |
| [Poly Haven: linoleum_brown](https://polyhaven.com/a/linoleum_brown) | 2K maps | linoleum, linoleum_b |
| [Poly Haven: decrepit_wallpaper](https://polyhaven.com/a/decrepit_wallpaper) | 2K maps | wallpaper_cream, wallpaper_green, wallpaper_green_silk, wallpaper_red, wallpaper_red_silk |
| [Poly Haven: metal_plate](https://polyhaven.com/a/metal_plate) | 2K maps | rig_chequer, tread_plate_b |
| [Poly Haven: rusty_metal_03](https://polyhaven.com/a/rusty_metal_03) | 2K maps | painted_metal_yellow, rig_leg |
| [Poly Haven: rusty_metal_04](https://polyhaven.com/a/rusty_metal_04) | 2K maps | dam_steel, m11_cradle, m8_church_plaster, m8_gauge, rig_chequer, rig_cladding, rig_deck, rig_deck_b, rig_derrick, rig_grating, rig_helideck, rig_leg, rig_mud, rig_pipe, rig_wall, rig_yellow, rust_metal, tin_painted, villa_plaster |
| [Poly Haven: rusty_metal_sheet](https://polyhaven.com/a/rusty_metal_sheet) | 2K maps | barrel_side, barrel_side_b, barrel_side_c, breaker_box, breaker_box_en, breaker_box_ru, ceiling_vent, control_panel, control_panel_en, control_panel_ru, crate_mil, crate_mil_b, crate_mil_b_de, crate_mil_b_ru, crate_mil_de, crate_mil_ru, desk_metal, door_office, door_steel, electrical_panel, electrical_panel_en, electrical_panel_ru, file_cabinet, file_cabinet_b, ladder_metal, lamp_panel_off, lamp_panel_on, m11_deckplate, m11_pallet, m11_ply, m11_ply_deck, m11_rib, m11_rubber, m11_skin, m11_skin_b, m11_stringer, m11_tarp_blue, m11_wrinkle, m8_board, machinery_panel, painted_door, painted_door_b, painted_door_c, painted_metal_grey_b, pipe, pipe_b, rig_chequer, rig_deck, rig_deck_b, rig_derrick, rig_grating, rig_helideck, rig_panel_quarter, rig_yellow, rivet_plate, server_front, server_front_en, server_front_ru, sign_exit, sign_exit_cs, sign_exit_en, sign_exit_ru, tin_old, villa_tiles, warning_stripe, warning_stripe_red, whiteboard |
| [Poly Haven: green_metal_rust](https://polyhaven.com/a/green_metal_rust) | 2K maps | coach_skin_blue, coach_skin_green, coach_skin_ochre, coach_skin_red, dam_steel, m11_cradle, painted_metal_green, rig_cladding, rig_deck, rig_deck_b, rig_leg, rig_mud, rig_wall, rig_yellow, tin_painted |
| [Poly Haven: blue_metal_plate](https://polyhaven.com/a/blue_metal_plate) | 2K maps | hull_black, hull_red, painted_metal_blue |
| [Poly Haven: rust_coarse_01](https://polyhaven.com/a/rust_coarse_01) | 2K maps | armor_steel, barrel_side, barrel_side_b, barrel_side_c, breaker_box, breaker_box_en, breaker_box_ru, canal_shutter, castle_door, chain_link, control_panel, control_panel_en, control_panel_ru, crate_mil, crate_mil_b, crate_mil_b_de, crate_mil_b_ru, crate_mil_de, crate_mil_ru, dam_steel, door_steel, electrical_panel, electrical_panel_en, electrical_panel_ru, file_cabinet, file_cabinet_b, grating_floor, hull_black, hull_red, ladder_metal, m11_cradle, m8_gauge, m9_board, m9_signs, machinery_panel, painted_door, painted_door_b, painted_door_c, pipe, pipe_b, rig_chequer, rig_cladding, rig_deck, rig_deck_b, rig_derrick, rig_door, rig_foil, rig_grating, rig_inner, rig_inner_low, rig_leg, rig_module, rig_mud, rig_pipe, rig_steel, rig_wall, rig_yellow, rivet_plate, rust_metal_b, sign_restricted, sign_restricted_en, sign_restricted_ru, tin_old, tin_painted, warning_stripe, warning_stripe_red, water_gate |
| [Poly Haven: corrugated_iron](https://polyhaven.com/a/corrugated_iron) | 2K maps | corrugated_c |
| [Poly Haven: worn_corrugated_iron](https://polyhaven.com/a/worn_corrugated_iron) | 2K maps | corrugated |
| [Poly Haven: factory_wall](https://polyhaven.com/a/factory_wall) | 2K maps | corrugated_b |
| [Poly Haven: brick_wall_10](https://polyhaven.com/a/brick_wall_10) | 2K maps | brick |
| [Poly Haven: red_brick](https://polyhaven.com/a/red_brick) | 2K maps | brick_b |
| [Poly Haven: painted_worn_brick](https://polyhaven.com/a/painted_worn_brick) | 2K maps | brick_painted |
| [Poly Haven: whitewashed_brick](https://polyhaven.com/a/whitewashed_brick) | 2K maps | brick_painted_b |
| [Poly Haven: factory_brick](https://polyhaven.com/a/factory_brick) | 2K maps | brick_c |
| [Poly Haven: medieval_blocks_03](https://polyhaven.com/a/medieval_blocks_03) | 2K maps | castle_stone, snow_stone_b |
| [Poly Haven: stone_brick_wall_001](https://polyhaven.com/a/stone_brick_wall_001) | 2K maps | castle_stone_d |
| [Poly Haven: stone_block_wall](https://polyhaven.com/a/stone_block_wall) | 2K maps | castle_floor |
| [Poly Haven: old_stone_wall](https://polyhaven.com/a/old_stone_wall) | 2K maps | castle_stone_b |
| [Poly Haven: monastery_stone_floor](https://polyhaven.com/a/monastery_stone_floor) | 2K maps | castle_floor_b |
| [Poly Haven: stone_floor](https://polyhaven.com/a/stone_floor) | 2K maps | castle_floor_c |
| [Poly Haven: castle_wall_varriation](https://polyhaven.com/a/castle_wall_varriation) | 2K maps | castle_stone_c, snow_stone |
| [Poly Haven: roof_slates_03](https://polyhaven.com/a/roof_slates_03) | 2K maps | roof_slate |
| [Poly Haven: grey_roof_01](https://polyhaven.com/a/grey_roof_01) | 2K maps | roof_slate_b |
| [Poly Haven: snow_02](https://polyhaven.com/a/snow_02) | 2K maps | snow_b |
| [Poly Haven: snow_field_aerial](https://polyhaven.com/a/snow_field_aerial) | 2K maps | snow_dirty |
| [Poly Haven: pine_bark](https://polyhaven.com/a/pine_bark) | 2K maps | bark, firewood, pine_branch, pine_branch_b |
| [Poly Haven: bark_brown_02](https://polyhaven.com/a/bark_brown_02) | 2K maps | bare_branch, bare_branch_b, bark_b, jungle_ground |
| [Poly Haven: rock_face](https://polyhaven.com/a/rock_face) | 2K maps | rock_b, slate_face |
| [Poly Haven: dark_rock](https://polyhaven.com/a/dark_rock) | 2K maps | bullet_hole_stone, rock_c, snow_rock_b, snow_stone |
| [Poly Haven: rock_boulder_dry](https://polyhaven.com/a/rock_boulder_dry) | 2K maps | rock, snow_rock |
| [Poly Haven: withered_grass](https://polyhaven.com/a/withered_grass) | 2K maps | grass_dead |
| [Poly Haven: gravel_floor_02](https://polyhaven.com/a/gravel_floor_02) | 2K maps | gravel |
| [Poly Haven: gravel_floor](https://polyhaven.com/a/gravel_floor) | 2K maps | gravel_b |
| [Poly Haven: brown_mud](https://polyhaven.com/a/brown_mud) | 2K maps | bullet_hole_dirt, jungle_ground, mud, rig_mud, river_mud |
| [Poly Haven: brown_mud_02](https://polyhaven.com/a/brown_mud_02) | 2K maps | mud_b |
| [Poly Haven: asphalt_02](https://polyhaven.com/a/asphalt_02) | 2K maps | asphalt_b |
| [Poly Haven: asphalt_04](https://polyhaven.com/a/asphalt_04) | 2K maps | asphalt, asphalt_wet |
| [Poly Haven: rough_linen](https://polyhaven.com/a/rough_linen) | 2K maps | banquet_cloth, bed_linen, bellows_canvas, curtain_net, flag_fictional, pipe_lagged, scene_canvas, shirt_blue, shirt_white, tarpaulin, tarpaulin_b |
| [Poly Haven: hessian_230](https://polyhaven.com/a/hessian_230) | 2K maps | sandbag |
| [Poly Haven: hessian_380](https://polyhaven.com/a/hessian_380) | 2K maps | bullet_hole_fabric, canvas_olive, uniform_soldier, uniform_winter, webbing |
| [Poly Haven: poly_wool_herringbone](https://polyhaven.com/a/poly_wool_herringbone) | 2K maps | suit_black, suit_brown, suit_grey, uniform_castle, uniform_office_guard, wool_olive |
| [Poly Haven: velour_velvet](https://polyhaven.com/a/velour_velvet) | 2K maps | coach_boards, coach_boards_b, coach_laminate, coach_mahogany, coach_maple, coach_painted, coach_tiles, coach_walnut, curtain_green, curtain_red, opera_velvet, velvet_red, woodchip, wool_navy |
| [Poly Haven: curly_teddy_natural](https://polyhaven.com/a/curly_teddy_natural) | 2K maps | fur |
| [Poly Haven: brown_leather](https://polyhaven.com/a/brown_leather) | 2K maps | leather_brown |
| [Poly Haven: fabric_leather_01](https://polyhaven.com/a/fabric_leather_01) | 2K maps | binders, book_old, books, leather_black |
| [Poly Haven: rubber_tiles](https://polyhaven.com/a/rubber_tiles) | 2K maps | tyre |
| [Poly Haven: cotton_jersey](https://polyhaven.com/a/cotton_jersey) | 2K maps | balaclava |
| [Poly Haven: white_maple_veneer](https://polyhaven.com/a/white_maple_veneer) | 2K maps | m11_ply, m11_ply_deck |
| [Poly Haven: worn_mossy_plasterwall](https://polyhaven.com/a/worn_mossy_plasterwall) | 2K maps | dam_concrete, dam_moss, dam_steel, dam_tide, fibre_cement, m11_cradle, m11_panel_cream, m11_panel_grey, m11_quilt, m8_church_plaster, m8_dam, m8_gauge, m8_road, rig_cladding, rig_leg, rig_wall, villa_plaster |
| [Poly Haven: mossy_stone_wall](https://polyhaven.com/a/mossy_stone_wall) | 2K maps | m8_church_wall |
| [Poly Haven: rusty_metal_02](https://polyhaven.com/a/rusty_metal_02) | 2K maps | rig_cladding, rig_wall, rig_yellow |
| [Poly Haven: yellow_plaster](https://polyhaven.com/a/yellow_plaster) | 2K maps | m8_church_plaster, m8_church_wall, render_post, villa_plaster |
| [Poly Haven: leaves_forest_ground](https://polyhaven.com/a/leaves_forest_ground) | 2K maps | jungle_ground |
| [Poly Haven: river_small_rocks](https://polyhaven.com/a/river_small_rocks) | 2K maps | river_mud |
| [Poly Haven: rusty_metal_05](https://polyhaven.com/a/rusty_metal_05) | 2K maps | rig_pipe |
| [Poly Haven: brown_mud_03](https://polyhaven.com/a/brown_mud_03) | 2K maps | rig_mud, river_mud |
| [Poly Haven: forest_leaves_02](https://polyhaven.com/a/forest_leaves_02) | 2K maps | jungle_ground |
| [Poly Haven: red_plaster_weathered](https://polyhaven.com/a/red_plaster_weathered) | 2K maps | canal_ochre, canal_red, canal_rose, villa_plaster |
| [Poly Haven: worn_cracked_plaster](https://polyhaven.com/a/worn_cracked_plaster) | 2K maps | m8_church_plaster |
| [Poly Haven: yellow_brick](https://polyhaven.com/a/yellow_brick) | 2K maps | brick_stock |
| [Poly Haven: red_bricks_04](https://polyhaven.com/a/red_bricks_04) | 2K maps | brick_works, canal_brick, front_marks, wall_falls |
| [Poly Haven: hansaplatz](https://polyhaven.com/a/hansaplatz) | sky, 4K | sky_embassy |
| [Poly Haven: kloppenheim_02_puresky](https://polyhaven.com/a/kloppenheim_02_puresky) | sky, 4K | sky_harbour |
| [Poly Haven: kloppenheim_07_puresky](https://polyhaven.com/a/kloppenheim_07_puresky) | sky, 4K | sky_storm |
| [Poly Haven: night_bridge](https://polyhaven.com/a/night_bridge) | sky, 4K | sky_snowtown |
| [Poly Haven: qwantani_moon_noon_puresky](https://polyhaven.com/a/qwantani_moon_noon_puresky) | sky, 4K | sky_mountain |
| [Poly Haven: rooftop_night](https://polyhaven.com/a/rooftop_night) | sky, 4K | sky_city |
| [Poly Haven model: fir_tree_01 (twig sheet)](https://polyhaven.com/a/fir_tree_01) | colour and mask | pine_branch |
| [ambientCG: Carpet012](https://ambientcg.com/a/Carpet012) | 2K maps | carpet_exec, carpet_exec_b, carpet_office |
| [ambientCG: Carpet016](https://ambientcg.com/a/Carpet016) | 2K maps | carpet_office_b |
| [ambientCG: Marble012](https://ambientcg.com/a/Marble012) | 2K maps | canal_steps, canal_steps_low, lon_marble, marble_floor, marble_wall_c |
| [ambientCG: Marble016](https://ambientcg.com/a/Marble016) | 2K maps | lon_marble, marble_floor, marble_wall_b, opera_stucco |
| [ambientCG: Marble020](https://ambientcg.com/a/Marble020) | 2K maps | marble_floor, marble_wall |
| [ambientCG: Cork003](https://ambientcg.com/a/Cork003) | 2K maps | cork_board |
| [ambientCG: Metal009](https://ambientcg.com/a/Metal009) | 2K maps | brass, elevator_door |
| [ambientCG: Metal021](https://ambientcg.com/a/Metal021) | 2K maps | castle_door, galvanised_b, grating_floor |
| [ambientCG: Metal038](https://ambientcg.com/a/Metal038) | 2K maps | armor_steel |
| [ambientCG: Metal055A](https://ambientcg.com/a/Metal055A) | 2K maps | silver |
| [ambientCG: PaintedMetal004](https://ambientcg.com/a/PaintedMetal004) | 2K maps | painted_metal_red |
| [ambientCG: PaintedMetal006](https://ambientcg.com/a/PaintedMetal006) | 2K maps | painted_metal_green_b |
| [ambientCG: PaintedMetal012](https://ambientcg.com/a/PaintedMetal012) | 2K maps | painted_metal_grey |
| [ambientCG: DiamondPlate001](https://ambientcg.com/a/DiamondPlate001) | 2K maps | tread_plate |
| [ambientCG: MetalPlates013](https://ambientcg.com/a/MetalPlates013) | 2K maps | rust_metal_c |
| [ambientCG: Snow006](https://ambientcg.com/a/Snow006) | 2K maps | bare_branch, bare_branch_b, bullet_hole_snow, footprint_snow, footprint_snow_b, pine_branch, pine_branch_b, snow, snow_rock, snow_rock_b, snow_stone, snow_stone_b |
| [ambientCG: Ice003](https://ambientcg.com/a/Ice003) | 2K maps | bullet_hole_ice, ice |
| [ambientCG: Ice004](https://ambientcg.com/a/Ice004) | 2K maps | ice_b |
| [ambientCG: Leather030](https://ambientcg.com/a/Leather030) | 2K maps | glove_black |
| [ambientCG: Paper001](https://ambientcg.com/a/Paper001) | 2K maps | newspaper, newspaper_en, newspaper_ru, score_page |
| [ambientCG: Paper003](https://ambientcg.com/a/Paper003) | 2K maps | map_wall, map_wall_ru, paper_form, paper_form_en, paper_form_ru, wine_label |
| [ambientCG: Paper005](https://ambientcg.com/a/Paper005) | 2K maps | cardboard, parchment |
| [ambientCG: Lava004](https://ambientcg.com/a/Lava004) | 2K maps | embers |
| [ambientCG: Scratches003](https://ambientcg.com/a/Scratches003) | 2K maps | mask_wear |
| [ambientCG: Fingerprints004](https://ambientcg.com/a/Fingerprints004) | 2K maps | mask_wear |
| [ambientCG: Leaking001](https://ambientcg.com/a/Leaking001) | 2K maps | mask_dirt |
| [ambientCG: Concrete034](https://ambientcg.com/a/Concrete034) | 2K maps | dam_concrete, dam_moss, dam_tide, fibre_cement, m8_dam |
| [ambientCG: Moss001](https://ambientcg.com/a/Moss001) | 2K maps | dam_marks, dam_moss, jungle_ground, m8_dam, m8_jungle, m8_road |
| [ambientCG: Moss002](https://ambientcg.com/a/Moss002) | 2K maps | dam_marks, dam_moss, jungle_ground, m8_dam, m8_road |
| [ambientCG: Moss004](https://ambientcg.com/a/Moss004) | 2K maps | m8_jungle |
| [ambientCG: Concrete026](https://ambientcg.com/a/Concrete026) | 2K maps | dam_moss |
| [ambientCG: Concrete025](https://ambientcg.com/a/Concrete025) | 2K maps | m8_road |
| [Cleveland Museum of Art 172571: Classical Turkish Carpet with the Lotto Pattern, 1600-1650](https://openaccess-api.clevelandart.org/api/artworks/172571) | photograph of the work | persian_rug |
| [Cleveland Museum of Art 166488: Turkmen Bag Face, 1800s](https://openaccess-api.clevelandart.org/api/artworks/166488) | photograph of the work | persian_rug_b |
| [Cleveland Museum of Art 149423: William Beechey, Portrait of a Man, c. 1800](https://openaccess-api.clevelandart.org/api/artworks/149423) | photograph of the work | painting_a, rig_panel_quarter, woodchip |
| [Cleveland Museum of Art 97156: Giulio Campi, Portrait of an Old Man, mid-1500s](https://openaccess-api.clevelandart.org/api/artworks/97156) | photograph of the work | painting_b |
| [Cleveland Museum of Art 166506: Jan Griffier, Winter Landscape, c. 1680-1718](https://openaccess-api.clevelandart.org/api/artworks/166506) | photograph of the work | painting_c |
| [Cleveland Museum of Art 147464: Salomon van Ruysdael, Castle on a River, 1644](https://openaccess-api.clevelandart.org/api/artworks/147464) | photograph of the work | painting_d |
| [Cleveland Museum of Art 152263: Tanzio da Varallo, Portrait of a Man, c. 1620](https://openaccess-api.clevelandart.org/api/artworks/152263) | photograph of the work | painting_e |
| [Cleveland Museum of Art 154962: Richard Wilson, Cader Idris, with the Mawddach River, c. 1774](https://openaccess-api.clevelandart.org/api/artworks/154962) | photograph of the work | painting_f |
| [Cleveland Museum of Art 136290: Youth (Chateau de Chaumont set), 1512-15](https://openaccess-api.clevelandart.org/api/artworks/136290) | photograph of the work | tapestry_d |
| [Cleveland Museum of Art 95190: Giovanni Francesco Romanelli, Dido and Aeneas seek shelter from a storm, 1679](https://openaccess-api.clevelandart.org/api/artworks/95190) | photograph of the work | tapestry_e |
| [Cleveland Museum of Art 169651: Andrea Appiani, Portrait of a Musician, c. 1800 (frame only)](https://openaccess-api.clevelandart.org/api/artworks/169651) | photograph of the work | gold_frame |
| [Cleveland Museum of Art 97141: Sketch for a Ceiling, 1750s](https://openaccess-api.clevelandart.org/api/artworks/97141) | photograph of the work | opera_ceiling |
| [Cleveland Museum of Art 143770: Study for "The Apotheosis of Ferdinand IV and Maria Carolina", c. 1781](https://openaccess-api.clevelandart.org/api/artworks/143770) | photograph of the work | opera_ceiling |
| [Cleveland Museum of Art 129821: Two Large Damask Cloths, 1600s](https://openaccess-api.clevelandart.org/api/artworks/129821) | photograph of the work | lon_paper_ball |
| [Cleveland Museum of Art 130777: Length of Silk Damask Textile, 1700s](https://openaccess-api.clevelandart.org/api/artworks/130777) | photograph of the work | lon_paper_chancery, lon_paper_dining, lon_plaster |
| [Cleveland Museum of Art 130189: Length of Silk Textile, 1600s](https://openaccess-api.clevelandart.org/api/artworks/130189) | photograph of the work | lon_paper_bed |
| [Cleveland Museum of Art 117132: Marigold, William Morris, designed 1875](https://openaccess-api.clevelandart.org/api/artworks/117132) | photograph of the work | lon_paper_hall |

### Made entirely in code
backdrop_ball, bathroom_tile, bathroom_tile_green, blinds, blinds_shut, blood_mist, blood_pool, blood_spat, blood_spray, blue_noise, bone_china, bottle_glass, brass_case, brick_silicate, bullet_hole_glass, bullet_hole_metal, cable_bundle, canal_window, canal_window_lit, candle_wax, car_paint_blue, car_paint_silver, carpet_blue, carpet_wine, ceiling_tile, ceiling_tile_b, chrome, clock_face, clock_face_en, clock_face_ru, coach_notices, coach_plates, coach_posters, coach_roof, computer_front, computer_front_de, computer_front_ru, copper_bullet, crt_cam_a, crt_cam_a_de, crt_cam_b, crt_cam_b_de, crt_cam_b_ru, crt_cam_c, crt_cam_c_de, crt_static, crt_text, crt_text_en, crt_text_ru, detail_canvas, detail_concrete, detail_fabric, detail_leather, detail_metal, detail_paper, detail_plaster, detail_snow, detail_wood, door_steel_b, dust, enamel_white, facade_night, fog_wisp, footprint_mud, frost_pane, galvanised, glass_dark, glass_dirty, glass_rain, glass_shattered, glow_red, glow_sodium, istria, keyboard, keyboard_en, keyboard_ru, leaf, lens_dirt, light_cone, light_glow, light_switch, lon_brass, lon_brick, lon_ceiling, lon_flags, lon_lath, lon_lead, lon_mahogany, lon_marks, lon_paper_study, lon_soot, lon_tile, lon_tile_green, m11_frost, m11_rime, m11_tarp_grey, m11_tarp_hem, m11_tarp_olive, m11_tarp_red, m11_tarp_sand, m7_acoustic, m7_alu, m7_bay, m7_card, m7_carpet, m7_cyc, m7_door_t, m7_emblem, m7_enamel, m7_hammer, m7_label, m7_laminate, m7_leatherette, m7_louvre, m7_poster, m7_rota, m7_rounds, m7_signs, m7_spines, m7_terrazzo, m7_vtr, m8_frond, m8_label, m8_lime, m8_oil, m8_plate, m8_puddle, m8_quarry, marble_floor_b, mask_puddle, military_wall_two_tone, military_wall_two_tone_b, muzzle_flash_a, muzzle_flash_b, opera_damask, opera_stucco_low, opera_terrazzo, painted_metal_grey_c, paper_stack, plastic_black, plastic_cream, plastic_white, plush_blue, poster_a, poster_a_ru, poster_b, poster_b_de, poster_b_ru, poster_c, poster_c_de, poster_c_ru, poster_d, poster_d_en, poster_d_ru, radar_screen, raindrop, raised_floor, rig_blue, rig_cabinet, rig_duct, rig_green, rig_grey, rig_inox, rig_iron, rig_orange, rig_red, scorch, shadow_blob, shingle_split, smoke_puff, snowflake, spark, stage_black, stained_glass, stucco_london, tapestry_a, tapestry_b, tapestry_c, upholstery, vent_grate, vent_grate_b, vent_metal, vent_metal_b, vent_metal_c, vent_seam, wall_partition, water_dark, window_city_night

All names, places, flags, arms and makers shown are invented.
<!-- end materials -->

## People (`public/hd/people`)
| Source | Used for |
|---|---|
| [MakeHuman base mesh hm08, shape targets, default skeleton and weights](https://github.com/makehumancommunity/makehuman) (CC0) | the body under the clothes, eye region, eyeballs and hands; same body as the classic people |

Clothes, helmets, straps, pouches, gloves, boots and all their maps are made in code (`tools/hd-people`); folds come from a cloth simulation in Blender. No real maker's or force's insignia.

## Landscape (`public/hd/land`)
Made from numbers alone by the scripts in `tools/hd-land`: ridges, water, frost, scree, stones and snow, starting from the shapes of the classic level. No height data of real places, no scans. The materials on it are those of the first section.

## Ducts (`public/hd/arch`)

No outside pictures or models: zinc, grime, dust, the crawl track, cobwebs, fluff, the moth and the stencils are drawn in code (`tools/hd-arch/textures.py`), the sheet metal is built in code (`ducts.py`, what lies in it: `stories.py`). Photographs of ducts were looked at for reference only; nothing of them is in the files.

<!-- props: written by tools/hd-props/docs.py -->
## Props (`public/hd/props`)
Shapes are built in Blender by the scripts in `tools/hd-props` (one function per piece in `sets/`), or adapted from the CC0 models below: scaled to the classic sizes, parts removed or added, colours changed, textures reduced. Tiled materials are those of the section above. The label sheet (dials, gauges, letters, stencils in four languages) and the wear picture are drawn in code; every name and maker on them is invented.

### Rebuilding
```sh
python3 tools/hd-props/textures.py cache    # pictures for Blender; also: grunge, labels, derive
node tools/hd-props/run.mjs tools/hd-props/build.py -- desk typewriter.0 set:lights --shots   # build and render
node tools/hd-props/pack.mjs desk typewriter   # detail levels and compression into public/hd/props
node tools/hd-props/check.mjs                  # holes and faces turned inside out, at every detail level
node tools/hd-props/budget.mjs                 # download size per mission
```

### Sources
All of these are CC0 ([licence](https://polyhaven.com/license)).

| Source | Taken | Used in |
|---|---|---|
| [Poly Haven: adjustable_wrench](https://polyhaven.com/a/adjustable_wrench) | model with its maps | tool_board, workbench_set |
| [Poly Haven: ammo_box](https://polyhaven.com/a/ammo_box) | model with its maps | ammo_box, gun_rack |
| [Poly Haven: antique_ceramic_vase_01](https://polyhaven.com/a/antique_ceramic_vase_01) | model with its maps | vase |
| [Poly Haven: antique_estoc](https://polyhaven.com/a/antique_estoc) | model with its maps | weapon_display |
| [Poly Haven: Barrel_01](https://polyhaven.com/a/Barrel_01) | model with its maps | barrel, barrel_group, oil_drum |
| [Poly Haven: barrel_03](https://polyhaven.com/a/barrel_03) | model with its maps | barrel, barrel_group, oil_drum |
| [Poly Haven: barrel_stove](https://polyhaven.com/a/barrel_stove) | model with its maps | barrel, barrel_group, oil_drum |
| [Poly Haven: boombox](https://polyhaven.com/a/boombox) | model with its maps | radio_transistor |
| [Poly Haven: brass_candleholders](https://polyhaven.com/a/brass_candleholders) | model with its maps | banquet_table, candelabra, candle, fireplace_marble, fireplace_stone |
| [Poly Haven: cardboard_box_01](https://polyhaven.com/a/cardboard_box_01) | model with its maps | cardboard_box, projector |
| [Poly Haven: chess_set](https://polyhaven.com/a/chess_set) | model with its maps | chess_table |
| [Poly Haven: ClassicConsole_01](https://polyhaven.com/a/ClassicConsole_01) | model with its maps | console_table |
| [Poly Haven: clipboard](https://polyhaven.com/a/clipboard) | model with its maps | clipboard, control_desk |
| [Poly Haven: combination_wrench](https://polyhaven.com/a/combination_wrench) | model with its maps | cleaning_cart, tool_board, toolbox, workbench_set |
| [Poly Haven: concrete_road_barrier_02](https://polyhaven.com/a/concrete_road_barrier_02) | model with its maps | jersey_barrier |
| [Poly Haven: cross_pein_hammer](https://polyhaven.com/a/cross_pein_hammer) | model with its maps | cleaning_cart, tool_board, toolbox, workbench_set |
| [Poly Haven: GothicBed_01](https://polyhaven.com/a/GothicBed_01) | model with its maps | four_poster_bed |
| [Poly Haven: handsaw_wood](https://polyhaven.com/a/handsaw_wood) | model with its maps | tool_board, workbench_set |
| [Poly Haven: kite_shield](https://polyhaven.com/a/kite_shield) | model with its maps | fireplace_stone, weapon_display |
| [Poly Haven: Lantern_01](https://polyhaven.com/a/Lantern_01) | model with its maps | lantern |
| [Poly Haven: lifebuoy](https://polyhaven.com/a/lifebuoy) | model with its maps | life_ring |
| [Poly Haven: mantel_clock_01](https://polyhaven.com/a/mantel_clock_01) | model with its maps | fireplace_marble |
| [Poly Haven: marble_bust_01](https://polyhaven.com/a/marble_bust_01) | model with its maps | bust |
| [Poly Haven: metal_jerrycan_green](https://polyhaven.com/a/metal_jerrycan_green) | model with its maps | jeep, jerry_can, workbench_set |
| [Poly Haven: metal_office_desk](https://polyhaven.com/a/metal_office_desk) | model with its maps | desk |
| [Poly Haven: metal_tool_chest](https://polyhaven.com/a/metal_tool_chest) | model with its maps | tool_chest |
| [Poly Haven: metal_toolbox](https://polyhaven.com/a/metal_toolbox) | model with its maps | cleaning_cart, toolbox, workbench_set |
| [Poly Haven: old_bed_frame](https://polyhaven.com/a/old_bed_frame) | model with its maps | barrack_bed |
| [Poly Haven: old_gas_mask](https://polyhaven.com/a/old_gas_mask) | model with its maps | gas_mask, m4_set |
| [Poly Haven: pipe_wrench](https://polyhaven.com/a/pipe_wrench) | model with its maps | tool_board, workbench_set |
| [Poly Haven: pliers](https://polyhaven.com/a/pliers) | model with its maps | cleaning_cart, tool_board, toolbox, workbench_set |
| [Poly Haven: portable_welding_cart](https://polyhaven.com/a/portable_welding_cart) | model with its maps | welding_set |
| [Poly Haven: power_box_01](https://polyhaven.com/a/power_box_01) | model with its maps | breaker_panel |
| [Poly Haven: rubber_boots](https://polyhaven.com/a/rubber_boots) | model with its maps | boots |
| [Poly Haven: screwdriver](https://polyhaven.com/a/screwdriver) | model with its maps | cleaning_cart, tool_board, toolbox, workbench_set |
| [Poly Haven: side_table_tall_01](https://polyhaven.com/a/side_table_tall_01) | model with its maps | chess_table |
| [Poly Haven: standing_picture_frame_01](https://polyhaven.com/a/standing_picture_frame_01) | model with its maps | exec_desk, photo_frame |
| [Poly Haven: stationery_supplies](https://polyhaven.com/a/stationery_supplies) | model with its maps | pen_pot |
| [Poly Haven: trashbag](https://polyhaven.com/a/trashbag) | model with its maps | trash_bags |
| [Poly Haven: vintage_cabinet_01](https://polyhaven.com/a/vintage_cabinet_01) | model with its maps | bookcase_glass |
| [Poly Haven: vintage_grandfather_clock_01](https://polyhaven.com/a/vintage_grandfather_clock_01) | model with its maps | grandfather_clock |
| [Poly Haven: vintage_suitcase](https://polyhaven.com/a/vintage_suitcase) | model with its maps | briefcase |
| [Poly Haven: wine_barrel_01](https://polyhaven.com/a/wine_barrel_01) | model with its maps | wine_barrel |
| [Poly Haven: wooden_military_crate](https://polyhaven.com/a/wooden_military_crate) | model with its maps | crates, footlocker |
| [Poly Haven: wooden_stool_01](https://polyhaven.com/a/wooden_stool_01) | model with its maps | kitchen_table_set, stool |
| [Poly Haven: WoodenChair_01](https://polyhaven.com/a/WoodenChair_01) | model with its maps | throne |
| [Poly Haven: old_room](https://polyhaven.com/a/old_room) | light for the test renders only, not shipped | none |
| [Poly Haven: caban](https://polyhaven.com/a/caban) | colour and normal, regraded | wool of blankets, bunting and upholstery (`ph_wool`) |
| [Poly Haven: coated_pine](https://polyhaven.com/a/coated_pine) | colour and normal, regraded | case and pallet wood (`ph_deal`) |
| [Poly Haven: hessian_380](https://polyhaven.com/a/hessian_380) | colour and normal, regraded | canvas, webbing and rope (`ph_canvas`) |
| own scripts `gilt.py`, `velvet.py`, `prints.py` | `ph_gilt`, `ph_giltb` (carved ornament), `ph_velvet`, `ph_print_*` (printed matter, listed in WORDING.md): drawn in code, no outside picture | opera, train |
| own scripts in `tools/hd-props` (`textures.py`, `marks.py`, `radar.py`, `plates.py`, `words.py`) | `tex/props_*.ktx2`: dirt, grain, labels, marks of use, radar and oscilloscope pictures, drawn by the scripts | all |
| the game's own picture `crt_cam_b` (see Textures) | `tex/photo_b*.ktx2`: the same in grey with a white border | cork_board |
| [Cleveland Museum of Art 168322: Icon of the Mother of God and Infant Christ (Virgin Eleousa), c. 1425-50](https://openaccess-api.clevelandart.org/api/artworks/168322), CC0; the worn upper corners filled with gold from the same picture | `tex/icon_mary.ktx2` | m4_icon |
<!-- end props -->
## Built into the rooms (`src/core/hd/rooms.ts`)
No outside pictures or models: skirting, clamps, conduit, switches, ceiling rails and frames are built in code while loading, the marks people leave (`public/hd/tex/room_marks.ktx2`) are drawn in code (`tools/hd-arch/marks.py`).
