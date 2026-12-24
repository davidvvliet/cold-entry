#!/usr/bin/env python3
"""Contact sheet, every texture tiled 2x2: python3 sheet.py out.png [cell px] name name ...   or  @module names from a build module's origin"""
import sys, os
from PIL import Image, ImageDraw
import lib
out, S = sys.argv[1], int(sys.argv[2]); names = sys.argv[3:]; W = max(1, 1560 // (S + 4))
im = Image.new('RGB', (W * (S + 4), -(-len(names) // W) * (S + 16)), (40, 0, 40)); d = ImageDraw.Draw(im)
one = ('*',)
for n, k in enumerate(names):
    single = k.endswith('!'); k = k.rstrip('!'); t = Image.open(f'{lib.OUT}/{k}.png').convert('RGBA'); bg = Image.new('RGBA', t.size, (96, 100, 110, 255))
    dd = ImageDraw.Draw(bg); q = max(4, t.size[0] // 16)
    if t.getextrema()[3][0] < 255: [dd.rectangle([x, y, x + q - 1, y + q - 1], fill=(60, 62, 70, 255)) for x in range(0, t.size[0], q * 2) for y in range(0, t.size[1], q * 2)]
    t = Image.alpha_composite(bg, t).convert('RGB'); w, h = t.size
    if not single:
        u = Image.new('RGB', (w * 2, h * 2)); [u.paste(t, (x, y)) for x in (0, w) for y in (0, h)]; t = u
    r = S / max(t.size); t = t.resize((max(1, int(t.size[0] * r)), max(1, int(t.size[1] * r))), Image.NEAREST if r >= 1 else Image.LANCZOS)
    x, y = n % W * (S + 4), n // W * (S + 16); im.paste(t, (x, y)); d.text((x + 2, y + S + 1), k, fill='yellow')
im.save(out)
