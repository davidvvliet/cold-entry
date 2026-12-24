"""Every external source used by the texture library. All are CC0.
ids: Poly Haven asset ids and ambientCG asset ids."""
POLYHAVEN = """plastered_wall painted_plaster_wall beige_wall_001 worn_plaster_wall damaged_plaster concrete_wall_003
concrete_wall_007 dirty_concrete concrete_floor_02 concrete_floor_worn_001 garage_floor hangar_concrete_floor
concrete_layers_02 concrete_slab_wall concrete_moss european_walnut_veneer_04 rosewood_veneer1 teak_veneer dark_wood
old_wooden_floor_01 herringbone_parquet rectangular_parquet wood_table_worn medieval_wood weathered_planks
weathered_brown_planks brown_planks_03 raw_plank_wall dark_paneled_wood wooden_panels linoleum_brown
decrepit_wallpaper metal_plate rusty_metal_03 rusty_metal_04 rusty_metal_sheet green_metal_rust blue_metal_plate
rust_coarse_01 corrugated_iron worn_corrugated_iron factory_wall brick_wall_10 red_brick painted_worn_brick
whitewashed_brick factory_brick medieval_blocks_03 stone_brick_wall_001 stone_block_wall old_stone_wall
monastery_stone_floor stone_floor castle_wall_varriation roof_slates_03 grey_roof_01 snow_02 snow_field_aerial
pine_bark bark_brown_02 rock_face dark_rock rock_boulder_dry withered_grass gravel_floor_02 gravel_floor brown_mud
brown_mud_02 asphalt_02 asphalt_04 rough_linen hessian_230 hessian_380 poly_wool_herringbone velour_velvet
curly_teddy_natural brown_leather fabric_leather_01 rubber_tiles cotton_jersey""".split()
AMBIENTCG = """Carpet012 Carpet016 Marble012 Marble016 Marble020 Cork003 Metal009 Metal021 Metal038 Metal046A Metal055A
PaintedMetal004 PaintedMetal006 PaintedMetal012 DiamondPlate001 MetalPlates013 Snow006 Ice003 Ice004 Leather030
Paper001 Paper003 Paper005 Lava004""".split()
# (folder, Poly Haven model id, colour map key, alpha map key): foliage sheets taken from CC0 models
POLYHAVEN_MODEL_MAPS = [('fir_twig', 'fir_tree_01', 'twig_diff', 'twig_alpha')]
# Cleveland Museum of Art Open Access (CC0) ids -> what we use them for
CLEVELAND = {172571: 'persian_rug', 166488: 'persian_rug_b', 149423: 'painting_a', 97156: 'painting_b', 166506: 'painting_c',
             147464: 'painting_d', 152263: 'painting_e', 154962: 'painting_f', 136290: 'tapestry_d', 95190: 'tapestry_e', 169651: 'gold_frame'}
