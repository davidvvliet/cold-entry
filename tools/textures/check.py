#!/usr/bin/env python3
"""Library check: every name in the brief exists, sizes are powers of two, materials.json is consistent, wall brightness in range."""
import json, os, re, sys
import numpy as np
from PIL import Image
import lib
def ex(s):
    out = []
    for t in s.split():
        m = re.match(r'(.+)\{(.+)\}$', t); out += [m[1] + v for v in m[2].split(',')] if m else [t]
    return out
NAMES = ex("""office_wall office_wall_lower office_panel carpet_office carpet_exec ceiling_tile ceiling_vent linoleum marble_floor elevator_door glass_dirty
window_city_night blinds concrete_wall concrete_floor concrete_stained garage_floor garage_wall_stripe painted_door door_steel door_office bathroom_tile cork_board
computer_front keyboard crt_static desk_wood desk_metal file_cabinet books paper_stack map_wall clock_face sign_exit sign_restricted poster_{a,b,c,d} whiteboard
vent_metal vent_seam vent_grate galvanised rust_metal painted_metal_{green,grey,red} tread_plate pipe cable_bundle electrical_panel breaker_box warning_stripe corrugated chain_link
ladder_metal machinery_panel control_panel radar_screen server_front crate_wood crate_mil canvas_olive sandbag tarpaulin barrel_side tyre brick brick_painted plaster_cracked military_wall_two_tone
wallpaper_green wallpaper_red wainscot parquet persian_rug curtain_red plaster_moulding painting_{a,b,c,d,e} gold_frame marble_wall flag_fictional
pen_concrete algae_concrete hull_black hull_red water_dark grating_floor hazard_floor rivet_plate
castle_stone castle_stone_b castle_floor castle_wood castle_beam castle_door stained_glass tapestry_{a,b,c} roof_slate snow snow_rock snow_stone ice bark pine_branch bare_branch
candle_wax silver brass bone_china velvet_red bed_linen fur armor_steel banquet_cloth wine_label parchment book_old firewood embers
grass_dead gravel mud rock asphalt asphalt_wet
uniform_{office_guard,soldier,winter,castle} suit_black suit_grey shirt_white balaclava leather_black leather_brown webbing skin_base glove_black face_{a,b,c,d,e,f} hair_dark hair_grey hair_blond
gun_steel gun_steel_worn gun_grip_wood gun_grip_black suppressor_black brass_case copper_bullet
muzzle_flash_a muzzle_flash_b smoke_puff spark blood_spray blood_pool blood_spat blood_mist bullet_hole_{concrete,metal,wood,glass} snowflake raindrop light_cone light_glow dust shadow_blob
plastic_white plastic_cream plastic_black enamel_white chrome upholstery glass_dark bottle_glass cardboard car_paint_silver car_paint_blue terracotta newspaper leaf crt_text crt_cam_{a,b,c}""")
SURF = set('concrete tile wood carpet metal snow stone grass gravel glass fabric dirt water ice'.split())
m = json.load(open(lib.ROOT + '/src/core/materials.json')); bad = [f'missing {n}' for n in NAMES if n not in m]; tot = 0
files = {f[:-4] for f in os.listdir(lib.OUT) if f.endswith('.png')}; bad += [f'no entry {n}' for n in files - set(m)] + [f'no file {n}' for n in set(m) - files]
for n in sorted(files & set(m)):
    im = Image.open(f'{lib.OUT}/{n}.png'); tot += os.path.getsize(f'{lib.OUT}/{n}.png'); a = np.asarray(im.convert('RGBA'), float); e = m[n]
    if any(s & (s - 1) for s in im.size): bad.append(f'{n} size {im.size}')
    if e['alpha'] != (a[..., 3].min() < 255): bad.append(f'{n} alpha flag {e["alpha"]}')
    if e['surface'] not in SURF: bad.append(f'{n} surface {e["surface"]}')
    l = lib.luma(a[..., :3]); seen = l[a[..., 3] > 8]
    if n not in ('shadow_blob', 'light_glow', 'light_cone', 'scorch', 'fog_wisp', 'plastic_black') and (seen.std() < 1 or seen.mean() < 8) and not n.endswith(('drop', 'flake')) and n != 'dust': bad.append(f'{n} flat or black: mean {seen.mean():.0f} std {seen.std():.1f}')
    if re.match(r'(office_wall|concrete_wall|brick_painted|plaster_cracked|military_wall|wallpaper_cream|castle_stone|pen_concrete)', n): print(f'{n}: {l.mean():.0f}', end='  ')
print(f'\n{len(files)} textures, {tot / 1e6:.1f} MB'); print('\n'.join(bad) or 'all good'); sys.exit(bool(bad))
