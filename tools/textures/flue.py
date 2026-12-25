"""Bricks of the embassy's chimney, made from the finished brick_c: 32 courses of 7.5 cm on 2.4 m. Needs no photos. Run after surfaces."""
import lib
from lib import *
W = 256
def base():
    a = np.asarray(Image.open(f'{OUT}/brick_c.png').convert('RGB')).astype(float) / 255
    return np.tile(a, (2, 2, 1))
def put(name, im):
    save(name, im, 'concrete', 2.4, W); lib.ORIGIN[name] = ['factory_brick']
def build():
    b = base(); X, Y = grid(W)
    # London stock: yellow brick gone brown, single burnt ones, a century of coal smoke
    im = grade(b, .33, .8, '#94785a', .35, con=.085); burnt = ss(.9, 2.2, noise(W, 9, 30, .5, 'stock', ay=.35)); im = mul(im, 1 - .22 * burnt); im = grime(im, .4, 'stock', '#2b2723'); im = mul(im, 1 - .16 * streaks(W, 'stock', th=.8, width=6)); put('brick_stock', im)
    # inside: dull soot over everything, and tar that ran down in black tongues; joints still show
    for name, lum, th, k in (('brick_soot', .155, .5, .72), ('brick_soot_b', .125, .15, .74)):
        im = grade(b, lum, .3, '#4a443f', .6, con=.05 if name[-1] == 't' else .034); run = clip(streaks(W, name, th=th, width=2.6) + .5 * streaks(W, name + 'w', th=.7, width=5)); im = mul(im, 1 - k * run); im = mul(im, 1 + .16 * noise(W, 2, 14, .8, name, ay=.5)); put(name, im)
