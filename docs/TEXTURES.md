# Textures

475 textures in `public/tex`, described by `src/core/materials.json`. 244 use at least one external source, 231 are drawn entirely in code.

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
|---|---|
| [Poly Haven: plastered_wall](https://polyhaven.com/a/plastered_wall) | computer_front, keyboard, light_switch, office_wall, office_wall_lower, plaster_moulding, plastic_cream, plastic_white, terracotta |
| [Poly Haven: painted_plaster_wall](https://polyhaven.com/a/painted_plaster_wall) | military_wall_two_tone, military_wall_two_tone_b, office_wall_b, office_wall_lower_b, render_post |
| [Poly Haven: beige_wall_001](https://polyhaven.com/a/beige_wall_001) | office_wall_c |
| [Poly Haven: worn_plaster_wall](https://polyhaven.com/a/worn_plaster_wall) | plaster_cracked |
| [Poly Haven: damaged_plaster](https://polyhaven.com/a/damaged_plaster) | plaster_cracked_b |
| [Poly Haven: concrete_wall_003](https://polyhaven.com/a/concrete_wall_003) | plaster_cracked_c |
| [Poly Haven: concrete_wall_007](https://polyhaven.com/a/concrete_wall_007) | concrete_stained, concrete_wall, garage_wall_stripe, garage_wall_stripe_b |
| [Poly Haven: dirty_concrete](https://polyhaven.com/a/dirty_concrete) | algae_concrete, bullet_hole_concrete, concrete_stained_b, waterline_concrete |
| [Poly Haven: concrete_floor_02](https://polyhaven.com/a/concrete_floor_02) | concrete_floor_b |
| [Poly Haven: concrete_floor_worn_001](https://polyhaven.com/a/concrete_floor_worn_001) | concrete_floor, hazard_floor |
| [Poly Haven: garage_floor](https://polyhaven.com/a/garage_floor) | garage_floor |
| [Poly Haven: hangar_concrete_floor](https://polyhaven.com/a/hangar_concrete_floor) | concrete_floor_c |
| [Poly Haven: concrete_layers_02](https://polyhaven.com/a/concrete_layers_02) | concrete_wall_b, pen_concrete_b |
| [Poly Haven: concrete_slab_wall](https://polyhaven.com/a/concrete_slab_wall) | concrete_wall_c, pen_concrete |
| [Poly Haven: concrete_moss](https://polyhaven.com/a/concrete_moss) | algae_concrete, waterline_concrete |
| [Poly Haven: european_walnut_veneer_04](https://polyhaven.com/a/european_walnut_veneer_04) | office_panel |
| [Poly Haven: rosewood_veneer1](https://polyhaven.com/a/rosewood_veneer1) | coach_door, coach_door_c, coach_maple, coach_walnut, desk_wood_b, gun_grip_wood |
| [Poly Haven: teak_veneer](https://polyhaven.com/a/teak_veneer) | coach_boards, coach_boards_b, coach_door_b, coach_mahogany, coach_maple, cork_board, desk_wood, door_office, m11_ply, m11_ply_deck, office_panel_b |
| [Poly Haven: dark_wood](https://polyhaven.com/a/dark_wood) | office_wall_lower, office_wall_lower_b |
| [Poly Haven: old_wooden_floor_01](https://polyhaven.com/a/old_wooden_floor_01) | floorboards |
| [Poly Haven: herringbone_parquet](https://polyhaven.com/a/herringbone_parquet) | parquet |
| [Poly Haven: rectangular_parquet](https://polyhaven.com/a/rectangular_parquet) | parquet_b |
| [Poly Haven: wood_table_worn](https://polyhaven.com/a/wood_table_worn) | castle_beam |
| [Poly Haven: medieval_wood](https://polyhaven.com/a/medieval_wood) | castle_door |
| [Poly Haven: weathered_planks](https://polyhaven.com/a/weathered_planks) | castle_wood |
| [Poly Haven: weathered_brown_planks](https://polyhaven.com/a/weathered_brown_planks) | castle_wood_b, crate_wood |
| [Poly Haven: brown_planks_03](https://polyhaven.com/a/brown_planks_03) | castle_wood_c |
| [Poly Haven: raw_plank_wall](https://polyhaven.com/a/raw_plank_wall) | crate_mil, crate_mil_b, crate_wood |
| [Poly Haven: dark_paneled_wood](https://polyhaven.com/a/dark_paneled_wood) | wainscot_b |
| [Poly Haven: wooden_panels](https://polyhaven.com/a/wooden_panels) | wainscot |
| [Poly Haven: linoleum_brown](https://polyhaven.com/a/linoleum_brown) | linoleum, linoleum_b |
| [Poly Haven: decrepit_wallpaper](https://polyhaven.com/a/decrepit_wallpaper) | wallpaper_cream, wallpaper_green, wallpaper_red |
| [Poly Haven: metal_plate](https://polyhaven.com/a/metal_plate) | tread_plate_b |
| [Poly Haven: rusty_metal_03](https://polyhaven.com/a/rusty_metal_03) | painted_metal_yellow |
| [Poly Haven: rusty_metal_04](https://polyhaven.com/a/rusty_metal_04) | m11_cradle, rust_metal, tin_painted, warning_stripe, warning_stripe_red |
| [Poly Haven: rusty_metal_sheet](https://polyhaven.com/a/rusty_metal_sheet) | barrel_side, barrel_side_b, barrel_side_c, breaker_box, control_panel, desk_metal, door_steel, door_steel_b, electrical_panel, file_cabinet, file_cabinet_b, ladder_metal, m11_deckplate, m11_pallet, m11_ply, m11_ply_deck, m11_rib, m11_rubber, m11_skin, m11_skin_b, m11_stringer, m11_tarp_blue, m11_wrinkle, machinery_panel, painted_door, painted_door_b, painted_door_c, painted_metal_grey_b, pipe, pipe_b, pipe_lagged, rivet_plate, server_front, warning_stripe, warning_stripe_red |
| [Poly Haven: green_metal_rust](https://polyhaven.com/a/green_metal_rust) | coach_skin_green, m11_cradle, painted_metal_green, tin_painted |
| [Poly Haven: blue_metal_plate](https://polyhaven.com/a/blue_metal_plate) | hull_black, hull_red, painted_metal_blue |
| [Poly Haven: rust_coarse_01](https://polyhaven.com/a/rust_coarse_01) | barrel_side, barrel_side_b, barrel_side_c, door_steel, door_steel_b, electrical_panel, grating_floor, hull_black, hull_red, ladder_metal, m11_cradle, machinery_panel, pipe, pipe_b, rivet_plate, rust_metal_b, tin_painted |
| [Poly Haven: corrugated_iron](https://polyhaven.com/a/corrugated_iron) | corrugated_c |
| [Poly Haven: worn_corrugated_iron](https://polyhaven.com/a/worn_corrugated_iron) | corrugated |
| [Poly Haven: factory_wall](https://polyhaven.com/a/factory_wall) | corrugated_b |
| [Poly Haven: brick_wall_10](https://polyhaven.com/a/brick_wall_10) | brick |
| [Poly Haven: red_brick](https://polyhaven.com/a/red_brick) | brick_b |
| [Poly Haven: painted_worn_brick](https://polyhaven.com/a/painted_worn_brick) | brick_painted |
| [Poly Haven: whitewashed_brick](https://polyhaven.com/a/whitewashed_brick) | brick_painted_b |
| [Poly Haven: factory_brick](https://polyhaven.com/a/factory_brick) | brick_c, brick_soot, brick_soot_b |
| [Poly Haven: medieval_blocks_03](https://polyhaven.com/a/medieval_blocks_03) | castle_stone, snow_stone_b |
| [Poly Haven: stone_brick_wall_001](https://polyhaven.com/a/stone_brick_wall_001) | castle_stone_d |
| [Poly Haven: stone_block_wall](https://polyhaven.com/a/stone_block_wall) | castle_floor |
| [Poly Haven: old_stone_wall](https://polyhaven.com/a/old_stone_wall) | castle_stone_b |
| [Poly Haven: monastery_stone_floor](https://polyhaven.com/a/monastery_stone_floor) | castle_floor_b |
| [Poly Haven: stone_floor](https://polyhaven.com/a/stone_floor) | castle_floor_c |
| [Poly Haven: castle_wall_varriation](https://polyhaven.com/a/castle_wall_varriation) | castle_stone_c, snow_stone |
| [Poly Haven: roof_slates_03](https://polyhaven.com/a/roof_slates_03) | roof_slate |
| [Poly Haven: grey_roof_01](https://polyhaven.com/a/grey_roof_01) | roof_slate_b |
| [Poly Haven: snow_02](https://polyhaven.com/a/snow_02) | snow_b |
| [Poly Haven: snow_field_aerial](https://polyhaven.com/a/snow_field_aerial) | snow_dirty |
| [Poly Haven: pine_bark](https://polyhaven.com/a/pine_bark) | bark, firewood |
| [Poly Haven: bark_brown_02](https://polyhaven.com/a/bark_brown_02) | bark_b |
| [Poly Haven: rock_face](https://polyhaven.com/a/rock_face) | rock_b |
| [Poly Haven: dark_rock](https://polyhaven.com/a/dark_rock) | rock_c, snow_rock_b |
| [Poly Haven: rock_boulder_dry](https://polyhaven.com/a/rock_boulder_dry) | rock, snow_rock |
| [Poly Haven: withered_grass](https://polyhaven.com/a/withered_grass) | grass_dead |
| [Poly Haven: gravel_floor_02](https://polyhaven.com/a/gravel_floor_02) | gravel |
| [Poly Haven: gravel_floor](https://polyhaven.com/a/gravel_floor) | gravel_b |
| [Poly Haven: brown_mud](https://polyhaven.com/a/brown_mud) | mud |
| [Poly Haven: brown_mud_02](https://polyhaven.com/a/brown_mud_02) | mud_b |
| [Poly Haven: asphalt_02](https://polyhaven.com/a/asphalt_02) | asphalt_b |
| [Poly Haven: asphalt_04](https://polyhaven.com/a/asphalt_04) | asphalt, asphalt_damp, asphalt_wet |
| [Poly Haven: rough_linen](https://polyhaven.com/a/rough_linen) | banquet_cloth, bed_linen, curtain_net, flag_fictional, shirt_blue, shirt_white, tarpaulin, tarpaulin_b |
| [Poly Haven: hessian_230](https://polyhaven.com/a/hessian_230) | sandbag |
| [Poly Haven: hessian_380](https://polyhaven.com/a/hessian_380) | canvas_olive, uniform_soldier, uniform_winter, webbing |
| [Poly Haven: poly_wool_herringbone](https://polyhaven.com/a/poly_wool_herringbone) | suit_black, suit_brown, suit_grey, uniform_castle, uniform_office_guard, wool_olive |
| [Poly Haven: velour_velvet](https://polyhaven.com/a/velour_velvet) | coach_walnut, curtain_green, curtain_red, velvet_red, wool_navy |
| [Poly Haven: curly_teddy_natural](https://polyhaven.com/a/curly_teddy_natural) | fur |
| [Poly Haven: brown_leather](https://polyhaven.com/a/brown_leather) | leather_brown |
| [Poly Haven: fabric_leather_01](https://polyhaven.com/a/fabric_leather_01) | leather_black |
| [Poly Haven: rubber_tiles](https://polyhaven.com/a/rubber_tiles) | tyre |
| [Poly Haven: cotton_jersey](https://polyhaven.com/a/cotton_jersey) | balaclava |
| [Poly Haven model: fir_tree_01 (twig sheet)](https://polyhaven.com/a/fir_tree_01) | pine_branch, pine_branch_b |
| [ambientCG: Carpet012](https://ambientcg.com/a/Carpet012) | carpet_exec, carpet_exec_b, carpet_office |
| [ambientCG: Carpet016](https://ambientcg.com/a/Carpet016) | carpet_office_b |
| [ambientCG: Marble012](https://ambientcg.com/a/Marble012) | marble_floor, marble_floor_b, marble_wall_c |
| [ambientCG: Marble016](https://ambientcg.com/a/Marble016) | marble_floor_b, marble_wall_b |
| [ambientCG: Marble020](https://ambientcg.com/a/Marble020) | marble_floor, marble_wall |
| [ambientCG: Cork003](https://ambientcg.com/a/Cork003) | cork_board |
| [ambientCG: Metal009](https://ambientcg.com/a/Metal009) | brass, brass_case, copper_bullet, elevator_door, galvanised, vent_grate, vent_grate_b, vent_metal, vent_metal_b, vent_seam |
| [ambientCG: Metal021](https://ambientcg.com/a/Metal021) | castle_door, galvanised_b, grating_floor |
| [ambientCG: Metal038](https://ambientcg.com/a/Metal038) | armor_steel |
| [ambientCG: Metal046A](https://ambientcg.com/a/Metal046A) | gun_steel, gun_steel_worn, suppressor_black |
| [ambientCG: Metal055A](https://ambientcg.com/a/Metal055A) | silver |
| [ambientCG: PaintedMetal004](https://ambientcg.com/a/PaintedMetal004) | painted_metal_red |
| [ambientCG: PaintedMetal006](https://ambientcg.com/a/PaintedMetal006) | painted_metal_green_b |
| [ambientCG: PaintedMetal012](https://ambientcg.com/a/PaintedMetal012) | painted_metal_grey |
| [ambientCG: DiamondPlate001](https://ambientcg.com/a/DiamondPlate001) | tread_plate |
| [ambientCG: MetalPlates013](https://ambientcg.com/a/MetalPlates013) | rust_metal_c |
| [ambientCG: Snow006](https://ambientcg.com/a/Snow006) | snow, snow_rock, snow_rock_b, snow_stone, snow_stone_b |
| [ambientCG: Ice003](https://ambientcg.com/a/Ice003) | ice |
| [ambientCG: Ice004](https://ambientcg.com/a/Ice004) | ice_b |
| [ambientCG: Leather030](https://ambientcg.com/a/Leather030) | glove_black, gun_grip_black, plastic_black |
| [ambientCG: Paper001](https://ambientcg.com/a/Paper001) | whiteboard |
| [ambientCG: Paper003](https://ambientcg.com/a/Paper003) | enamel_white, paper_form, wine_label |
| [ambientCG: Paper005](https://ambientcg.com/a/Paper005) | cardboard, parchment |
| [ambientCG: Lava004](https://ambientcg.com/a/Lava004) | embers |
| [Cleveland Museum of Art 172571: Classical Turkish Carpet with the Lotto Pattern, 1600-1650](https://openaccess-api.clevelandart.org/api/artworks/172571) | persian_rug |
| [Cleveland Museum of Art 166488: Turkmen Bag Face, 1800s](https://openaccess-api.clevelandart.org/api/artworks/166488) | persian_rug_b |
| [Cleveland Museum of Art 149423: William Beechey, Portrait of a Man, c. 1800](https://openaccess-api.clevelandart.org/api/artworks/149423) | painting_a |
| [Cleveland Museum of Art 97156: Giulio Campi, Portrait of an Old Man, mid-1500s](https://openaccess-api.clevelandart.org/api/artworks/97156) | painting_b |
| [Cleveland Museum of Art 166506: Jan Griffier, Winter Landscape, c. 1680-1718](https://openaccess-api.clevelandart.org/api/artworks/166506) | painting_c |
| [Cleveland Museum of Art 147464: Salomon van Ruysdael, Castle on a River, 1644](https://openaccess-api.clevelandart.org/api/artworks/147464) | painting_d |
| [Cleveland Museum of Art 152263: Tanzio da Varallo, Portrait of a Man, c. 1620](https://openaccess-api.clevelandart.org/api/artworks/152263) | painting_e |
| [Cleveland Museum of Art 154962: Richard Wilson, Cader Idris, with the Mawddach River, c. 1774](https://openaccess-api.clevelandart.org/api/artworks/154962) | painting_f |
| [Cleveland Museum of Art 136290: Youth (Chateau de Chaumont set), 1512-15](https://openaccess-api.clevelandart.org/api/artworks/136290) | tapestry_d |
| [Cleveland Museum of Art 95190: Giovanni Francesco Romanelli, Dido and Aeneas seek shelter from a storm, 1679](https://openaccess-api.clevelandart.org/api/artworks/95190) | tapestry_e |
| [Cleveland Museum of Art 169651: Andrea Appiani, Portrait of a Musician, c. 1800 (frame only)](https://openaccess-api.clevelandart.org/api/artworks/169651) | gold_frame |

## Drawn entirely in code
alps, backdrop_ball, bare_branch, bare_branch_b, bathroom_tile, bathroom_tile_green, binders, blinds, blinds_shut, blood_mist, blood_pool, blood_spat, blood_spray, bone_china, book_old, books, bottle_glass, box_door, brick_silicate, bullet_hole_glass, bullet_hole_metal, bullet_hole_wood, cable_bundle, canal_brick, canal_ochre, canal_red, canal_rose, canal_shutter, canal_steps, canal_water, canal_window, canal_window_lit, candle_wax, car_paint_blue, car_paint_silver, carpet_blue, ceiling_tile, ceiling_tile_b, ceiling_vent, chain_link, chrome, clock_face, coach_laminate, coach_notices, coach_painted, coach_plates, coach_posters, coach_roof, coach_skin_blue, coach_skin_ochre, coach_skin_red, coach_tiles, crt_cam_a, crt_cam_b, crt_cam_c, crt_static, crt_text, dam_concrete, dam_moss, dam_steel, dam_tide, dust, facade_night, face_a, face_b, face_c, face_d, face_e, face_f, fir_snow, fog_wisp, footprint_snow, frost_pane, glass_dark, glass_dirty, glass_rain, glass_shattered, glow_red, glow_sodium, gridiron, hair_blond, hair_dark, hair_grey, house_curtain, istria, jungle_ground, lamp_panel_off, lamp_panel_on, leaf, light_cone, light_glow, m11_frost, m11_rime, m11_tarp_grey, m11_tarp_hem, m11_tarp_olive, m11_tarp_red, m11_tarp_sand, m7_acoustic, m7_alu, m7_bay, m7_card, m7_carpet, m7_cyc, m7_door, m7_door_t, m7_emblem, m7_enamel, m7_floorgrid, m7_hammer, m7_label, m7_laminate, m7_leatherette, m7_louvre, m7_poster, m7_rota, m7_rounds, m7_signs, m7_slats, m7_spines, m7_terrazzo, m7_veneer, m7_vtr, m8_board, m8_church_plaster, m8_church_wall, m8_dam, m8_frond, m8_gauge, m8_jungle, m8_label, m8_lime, m8_oil, m8_plate, m8_puddle, m8_quarry, m8_render, m8_road, m8_tile, m8_water, m9_board, m9_lampplate, m9_signs, map_wall, muzzle_flash_a, muzzle_flash_b, newspaper, opera_ceiling, opera_damask, opera_gilt, opera_people, opera_playbill, opera_slate_box14, opera_slate_tonight, opera_stucco, opera_stucco_low, opera_terrazzo, opera_velvet, painted_metal_grey_c, paper_stack, plush_blue, poster_a, poster_b, poster_c, poster_d, radar_screen, rail_signs, raindrop, raised_floor, rig_blue, rig_cabinet, rig_chequer, rig_cladding, rig_deck, rig_deck_b, rig_derrick, rig_door, rig_duct, rig_foil, rig_grating, rig_green, rig_grey, rig_helideck, rig_inner, rig_inner_low, rig_inox, rig_iron, rig_leg, rig_module, rig_mud, rig_orange, rig_panel_quarter, rig_pipe, rig_red, rig_steel, rig_wall, rig_yellow, river_mud, scene_canvas, scorch, score_page, shadow_blob, sign_exit, sign_exit_cs, sign_restricted, skin_base, smoke_puff, snowflake, spark, stage_black, stage_boards, stained_glass, stucco_london, tapestry_a, tapestry_b, tapestry_c, upholstery, vent_metal_c, villa_ceiling, villa_plaster, villa_tiles, wall_marks, wall_partition, wall_signs_de, wall_signs_en, wall_signs_es, wall_signs_ru, water_dark, water_gate, window_city_night, woodchip

All names, brands, places, arms, flags and faces are invented.
