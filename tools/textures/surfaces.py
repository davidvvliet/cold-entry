"""Plain tiling surfaces taken from photographs: source, metres per tile, surface sound, then options.
px output size, lum/sat/con/tint grading, g grime amount, plus any photo() option."""
from lib import *

T = {
 # office
 'office_wall':      ('plastered_wall', 2, 'concrete', dict(lum=.49, sat=.55, con=.045, tint='#d8d0b8', g=.22, ao=1.6, light=1.0)),
 'office_wall_b':    ('painted_plaster_wall', 2, 'concrete', dict(lum=.47, sat=.3, con=.05, tint='#d6d2c0', g=.3)),
 'office_wall_c':    ('beige_wall_001', 3, 'concrete', dict(lum=.42, sat=.7, con=.045, tint='#bfae8a', g=.3, light=1.2)),
 'carpet_office':    ('Carpet012', 1, 'carpet', dict(lum=.30, sat=.35, con=.055, tint='#6d7480', g=.4, light=.8)),
 'carpet_office_b':  ('Carpet016', 1, 'carpet', dict(lum=.33, sat=.5, con=.05, tint='#8a7a5c', g=.25, light=.9)),
 'carpet_exec':      ('Carpet012', 1, 'carpet', dict(lum=.24, sat=.2, con=.05, tint='#7a2f2c', tk=.75, g=.25, light=.8)),
 'carpet_exec_b':    ('Carpet012', 1, 'carpet', dict(lum=.24, sat=.2, con=.05, tint='#33513f', tk=.75, g=.25, light=.8)),
 'concrete_wall':    ('concrete_wall_007', 2.2, 'concrete', dict(lum=.42, sat=.5, con=.06, ao=1.4, light=1.0, g=.25)),
 'concrete_wall_b':  ('concrete_layers_02', 2, 'concrete', dict(lum=.40, sat=.7, con=.06, ao=1.3, light=.9)),
 'concrete_wall_c':  ('concrete_slab_wall', 2.3, 'concrete', dict(lum=.42, sat=.6, con=.07, light=.8, g=.25)),
 'concrete_floor':   ('concrete_floor_worn_001', 3, 'concrete', dict(lum=.36, sat=.6, con=.06, ao=1.4, light=1.2, tint='#8a8880', tk=.4, g=.35)),
 'concrete_floor_b': ('concrete_floor_02', 2, 'concrete', dict(lum=.36, sat=.5, con=.08)),
 'concrete_floor_c': ('hangar_concrete_floor', 2, 'concrete', dict(lum=.30, sat=.5, con=.06, light=.9)),
 'garage_floor':     ('garage_floor', 1.9, 'concrete', dict(lum=.32, sat=.35, con=.06, g=.5, ao=1.2, light=.9)),
 'desk_wood':        ('teak_veneer', 1, 'wood', dict(lum=.35, sat=.7, con=.05, tint='#8a5a34', tk=.4, g=.15)),
 'desk_wood_b':      ('rosewood_veneer1', 1.6, 'wood', dict(lum=.24, sat=.65, con=.06)),
 # industrial
 'galvanised_b':     ('Metal021', 1.2, 'metal', dict(lum=.40, sat=.35, con=.07)),
 'rust_metal':       ('rusty_metal_04', 1.6, 'metal', dict(lum=.30, sat=.75, con=.11)),
 'rust_metal_b':     ('rust_coarse_01', 2, 'metal', dict(lum=.28, sat=.75, con=.07, light=1.1, flatten=1.0)),
 'rust_metal_c':     ('MetalPlates013', 1.5, 'metal', dict(lum=.30, sat=.7, con=.09)),
 'painted_metal_green': ('green_metal_rust', 1.2, 'metal', dict(lum=.31, sat=.75, con=.055, g=.25, light=.9)),
 'painted_metal_green_b': ('PaintedMetal006', 1.2, 'metal', dict(lum=.31, sat=.45, con=.08, tint='#5d6b4a', tk=.35)),
 'painted_metal_grey': ('PaintedMetal012', 1.4, 'metal', dict(lum=.42, sat=.7, con=.10, tint='#8f9698', tk=.3, g=.3)),
 'painted_metal_grey_b': ('rusty_metal_sheet', 2, 'metal', dict(lum=.40, sat=.6, con=.07, g=.2)),
 'painted_metal_red': ('PaintedMetal004', 1.2, 'metal', dict(lum=.27, sat=.55, con=.08, g=.45)),
 'painted_metal_yellow': ('rusty_metal_03', 1.35, 'metal', dict(lum=.40, sat=.6, con=.10)),
 'painted_metal_blue': ('blue_metal_plate', 2.5, 'metal', dict(lum=.30, sat=.6, con=.06, g=.25)),
 'corrugated':       ('worn_corrugated_iron', 1.8, 'metal', dict(lum=.40, sat=.6, con=.12, light=.9)),
 'corrugated_b':     ('factory_wall', 3, 'metal', dict(lum=.36, sat=.5, con=.10)),
 'corrugated_c':     ('corrugated_iron', 1.12, 'metal', dict(lum=.42, sat=.5, con=.10, light=.9, g=.3)),
 'brick':            ('brick_wall_10', 1.9, 'concrete', dict(lum=.28, sat=1.0, tint='#8a5a48', tk=.35, con=.08, px=256, light=.7)),
 'brick_b':          ('red_brick', 1.4, 'concrete', dict(lum=.32, sat=.8, con=.08, g=.4)),
 'brick_c':          ('factory_brick', 1.5, 'concrete', dict(lum=.33, sat=.9, tint='#8c6a54', tk=.3, con=.09, g=.35)),
 'brick_painted':    ('painted_worn_brick', 1.8, 'concrete', dict(lum=.46, sat=.45, con=.08, ao=1.2, light=.9, g=.25)),
 'brick_painted_b':  ('whitewashed_brick', 2, 'concrete', dict(lum=.42, sat=.5, con=.08)),
 'plaster_cracked':  ('worn_plaster_wall', 1.8, 'concrete', dict(lum=.42, sat=.6, con=.09, px=256)),
 'plaster_cracked_b': ('damaged_plaster', 1.85, 'concrete', dict(lum=.42, sat=.6, con=.10, px=256)),
 'plaster_cracked_c': ('concrete_wall_003', 3, 'concrete', dict(lum=.46, sat=.45, con=.10, px=256)),
 # embassy
 'parquet':          ('herringbone_parquet', 2.4, 'wood', dict(lum=.33, sat=.75, con=.07, px=256, light=.8, g=.25)),
 'parquet_b':        ('rectangular_parquet', 2.25, 'wood', dict(lum=.30, sat=.6, con=.07, g=.2)),
 'floorboards':      ('old_wooden_floor_01', 2, 'wood', dict(lum=.31, sat=.65, con=.07, g=.3)),
 'marble_wall':      ('Marble020', 1.5, 'stone', dict(lum=.48, sat=.55, con=.07)),
 'marble_wall_b':    ('Marble016', 1.5, 'stone', dict(lum=.22, sat=.5, con=.09)),
 # castle
 'castle_stone':     ('medieval_blocks_03', 2, 'stone', dict(lum=.38, sat=.5, con=.10, px=256, ao=1.2, light=.8)),
 'castle_stone_b':   ('old_stone_wall', 2, 'stone', dict(lum=.38, sat=.5, con=.10, px=256, light=.7)),
 'castle_stone_c':   ('castle_wall_varriation', 2, 'stone', dict(lum=.38, sat=.5, con=.10, px=256, light=.5)),
 'castle_stone_d':   ('stone_brick_wall_001', 1.8, 'stone', dict(crop=(0, .14, .72), lum=.36, sat=.5, con=.10, px=256)),
 'castle_floor':     ('stone_block_wall', 2.1, 'stone', dict(lum=.33, sat=.4, con=.08, px=256, light=.9, g=.25)),
 'castle_floor_b':   ('monastery_stone_floor', 1.8, 'stone', dict(lum=.32, sat=.5, con=.09, px=256)),
 'castle_floor_c':   ('stone_floor', 1.85, 'stone', dict(lum=.34, sat=.45, con=.09)),
 'castle_wood':      ('weathered_planks', 2, 'wood', dict(lum=.25, sat=.8, con=.07, light=.8)),
 'castle_wood_b':    ('weathered_brown_planks', 1.8, 'wood', dict(lum=.28, sat=.7, con=.08)),
 'castle_wood_c':    ('brown_planks_03', 1, 'wood', dict(lum=.27, sat=.8, con=.09)),
 'roof_slate':       ('roof_slates_03', 3, 'stone', dict(lum=.30, sat=.7, con=.09, light=.9)),
 'roof_slate_b':     ('grey_roof_01', 4, 'stone', dict(lum=.28, sat=.7, con=.10, rot=0)),
 'snow_b':           ('snow_02', 3, 'snow', dict(lum=.68, sat=.6, con=.05, tint='#c4d0dc', tk=.5, light=1.0)),
 'snow':             ('Snow006', 3, 'snow', dict(lum=.68, sat=.5, con=.05, tint='#c4d0dc', tk=.5, light=1.2)),
 'snow_dirty':       ('snow_field_aerial', 6, 'snow', dict(lum=.52, sat=.35, con=.10)),
 'bark':             ('pine_bark', 1.2, 'wood', dict(lum=.28, sat=.6, con=.10)),
 'bark_b':           ('bark_brown_02', 1, 'wood', dict(lum=.27, sat=.45, con=.10)),
 # terrain
 'grass_dead':       ('withered_grass', 2, 'grass', dict(lum=.31, sat=.6, con=.14, tint='#7d7550', tk=.6, light=1.6, ao=1.6, px=256)),
 'gravel':           ('gravel_floor_02', 1.6, 'gravel', dict(lum=.38, sat=.6, con=.13, ao=1.3)),
 'gravel_b':         ('gravel_floor', 1.6, 'gravel', dict(lum=.33, sat=.4, tint='#80796a', tk=.5, con=.11)),
 'mud':              ('brown_mud', 1.8, 'dirt', dict(lum=.24, sat=.7, con=.08)),
 'mud_b':            ('brown_mud_02', 1.8, 'dirt', dict(lum=.23, sat=.7, con=.08)),
 'rock':             ('rock_boulder_dry', 2.4, 'stone', dict(lum=.38, sat=.4, con=.11, px=256)),
 'rock_b':           ('rock_face', 2.4, 'stone', dict(lum=.30, sat=.35, con=.09, light=.9)),
 'rock_c':           ('dark_rock', 2.4, 'stone', dict(lum=.22, sat=.6, con=.09, ao=1.1, light=.9)),
 'asphalt':          ('asphalt_04', 3, 'concrete', dict(lum=.28, sat=.4, con=.055, ao=1.3, light=1.2, g=.3)),
 'asphalt_b':        ('asphalt_02', 3, 'concrete', dict(lum=.26, sat=.5, con=.07)),
}

def build():
    for name, (src, m, surf, o) in T.items():
        o = dict(o); px = o.pop('px', 128); g = o.pop('g', 0)
        gr = {k: o.pop(k) for k in ('lum', 'sat', 'con', 'tint', 'tk') if k in o}
        im = photo(src, 512, **{'flatten': .5, **o})
        im = grade(im, **gr)
        if g: im = grime(im, g, name)
        save(name, im, surf, m, px)
    # asphalt after rain: darker, with standing water holding a little sky
    im = grade(photo('asphalt_04', 512, ao=1.3, light=1.2, flatten=.5), .17, .4, '#6a7278', .5, con=.05); n = noise(512, 1, 24, 1.4, 'puddle'); p = ss(.7, 1.7, blur(n, 6)); rim = ss(.1, .6, n) * (1 - p)
    im = mul(im, 1 - .35 * rim); w = lerp(C('#12171b'), C('#3d4850'), ss(-2.2, 2.2, noise(512, 1, 4, 1.5, 'sky'))); im = lerp(im, w, p * .75); im = im + (ss(1.9, 2.6, noise(512, 60, 200, 0, 'glint')) * (1 - p) * .16)[..., None]; save('asphalt_wet', im, 'concrete', 3, 256)
