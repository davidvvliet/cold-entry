"""Pistol finishes and ammunition."""
from lib import *
W = 512
def build():
    X, Y = grid(W); ph = photo('Metal046A', W, light=1.2)
    for name, wear, lum in (('gun_steel', .35, .15), ('gun_steel_worn', 1.0, .19)):
        im = grade(ph, lum, .15, '#4a4e54', .8, con=.022); im = speck(im, .05, name, 60, 220); im = mul(im, 1 + .10 * noise(W, 1, 8, 1, name)); w = ss(1.7 - wear * .7, 3.0 - wear * .6, noise(W, 3, 160, .75, name + 'w')); im = lerp(im, C('#8a8a86'), w * .75); im = lerp(im, C('#a5a5a0'), scratches(W, int(30 + 90 * wear), name, length=.14) * (.22 + .3 * wear)); im = lerp(im, C('#4a3020'), ss(1.6, 2.6, noise(W, 5, 90, .8, name + 'r')) * .45 * wear); save(name, im, 'metal', .15, colors=40)
    im = grade(ph, .13, .1, '#3c3e42', .8, con=.02); im = mul(im, .75 + .55 * np.clip(np.cos((X - .25) * 6.2832), -.3, 1)); im = mul(im, 1 + .05 * np.sin(Y * 6.2832 * 64)); w = ss(1.4, 2.6, noise(W, 3, 160, .75, 'sup') + .8 * (np.abs(Y - .03) < .03)); im = lerp(im, C('#77787a'), w * .6); im = lerp(im, C('#8a8a86'), scratches(W, 50, 'sup', length=.2, ang=0) * .3); save('suppressor_black', im, 'metal', .1, colors=40)
    for name, src, t, l in (('gun_grip_wood', 'rosewood_veneer1', '#5c3a22', .20), ('gun_grip_black', 'Leather030', '#26272a', .10)):
        im = grade(photo(src, W, crop=(.1, .1, .5)), l, .6, t, .6, con=.03); b1 = (X * 16 + Y * 12) % 1; b2 = (X * 16 - Y * 12) % 1; dia = np.minimum(1 - 2 * np.abs(b1 - .5), 1 - 2 * np.abs(b2 - .5)); wr = ss(-.6, 1.8, noise(W, 1, 14, 1.1, name))
        im = mul(im, 1 + (relief(blur(dia, 1.2) * 11, .45) - 1) * (1 - .55 * wr) - .35 * (dia < .16) * (1 - .4 * wr)); im = mul(im, 1 + .25 * wr); im = lerp(im, C('#1a120c'), ss(1., 2.4, noise(W, 3, 50, 1, name + 'd')) * .5); save(name, im, 'wood' if 'wood' in name else 'fabric', .08, colors=40)
    for name, t, l in (('brass_case', '#a8823c', .42), ('copper_bullet', '#9a5a38', .32)):
        im = grade(photo('Metal009', W), l, 0, t, 1, con=.03); im = mul(im, .72 + .6 * np.clip(np.cos((X - .3) * 6.2832), -.4, 1)); im = lerp(im, C('#3a2a18'), ss(.5, 2.4, noise(W, 2, 60, 1, name)) * .55); im = lerp(im, C('#e0cfa0') if 'brass' in name else C('#d09a78'), scratches(W, 40, name, length=.15) * .35); save(name, im, 'metal', .03, 64, colors=24)
