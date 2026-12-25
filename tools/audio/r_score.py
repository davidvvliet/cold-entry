"""The opera that is given that evening. Made up for this game and played by nobody: every instrument is synthesised, there is no recording in it.
D minor, like the rest of the score. The pieces are as long as the scenes of the act, see CUE in src/missions/m10/plan.ts.
Notes are written as they are read: name, octave, colon, beats; `_` is a rest, `|` a bar line that counts for nothing."""
import numpy as np
from dsp import *
from cuts import *
from r_gun import thump
from r_music import strings, hall, wrap, nt
RECIPES, recipe = reg()
STEP = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
def key(s): return 12 * (int(s[-1]) + 1) + STEP[s[0]] + s.count('#') - s[1:-1].count('b')
def read(text, at=0.):
    """[(beat, midi, beats)]"""
    out = []
    for w in text.replace('|', ' ').split():
        a, d = w.split(':'); d = float(d)
        if a != '_': out.append((at, key(a), d))
        at += d
    return out
def chord(s): return [key(x) for x in s.split('-')]

# ---------- the players ----------
def mono(x): return x if x.ndim == 1 else x.mean(1)
def fiddles(m, sec, loud_=1., bright=2300, players=5, a=.05, r=.22, trem=0.): return mono(strings(m, max(.05, sec), bright * (.7 + .3 * loud_), players, a, r, trem, .0042 if sec > .3 else .001, .05)) * loud_ * 1.9
def pizz(m, sec, v=1.):
    f = nt(m); t = tt(min(1.1, .35 + 45 / f)); y = sum(np.sin(2 * np.pi * f * h * (1 + R(-.0015, .0015)) * t + R(0, 1)) / h ** 1.35 * np.exp(-t * (3.2 + f / 260) * (1 + .5 * h)) for h in range(1, int(min(13, 6500 / f)) + 1))
    return fade((y + .05 * noise(len(t) / SR, 300, 2400) * np.exp(-t / .008)) * (1 - np.exp(-t / .0016)) * v, 0, .05)
def harp(m, sec, v=1.):
    f = nt(m); t = tt(2.2); return fade(sum(np.sin(2 * np.pi * f * h * t + R(0, .5)) / h ** 1.7 * np.exp(-t * (1.1 + f / 900) * (1 + .6 * h)) for h in range(1, int(min(10, 7000 / f)) + 1)) * (1 - np.exp(-t / .003)) * v, 0, .5)
def brass(m, sec, v=1., men=3, dark=1.):
    f = nt(m); t = tt(sec + .16); e = (1 - np.exp(-t / .028)) * np.clip((sec + .16 - t) / .16, 0, 1); cut = (380 + 2100 * v * (.55 + .45 * np.exp(-t / .22)) * (1 - np.exp(-t / .035))) * dark + f; y = 0
    for _ in range(men): ph = 2 * np.pi * np.cumsum(f * (1 + R(-.003, .003)) * (1 - .025 * np.exp(-t / .022)) * (1 + .002 * np.sin(2 * np.pi * R(4.6, 5.4) * t + R(0, 6)))) / SR + R(0, 6); y = y + sum(np.sin(h * ph) / h ** .8 / np.sqrt(1 + (h * f / cut) ** 5) for h in range(1, int(min(24, 9000 / f)) + 1))
    return y * e * v / men
def wood(m, sec, v=1., kind='clarinet'):
    f = nt(m); t = tt(sec + .1); vib = 1 + (.0045 if kind != 'clarinet' else .001) * np.sin(2 * np.pi * R(5, 5.8) * t) * np.minimum(1, t / .35); ph = 2 * np.pi * np.cumsum(f * vib) / SR
    H = {'clarinet': [1, .05, .55, .06, .32, .08, .18, .06, .08], 'flute': [1, .42, .14, .05, .02], 'oboe': [.55, .8, 1, .7, .42, .3, .2, .12, .08, .05]}[kind]
    y = sum(g * np.sin((h + 1) * ph + h) for h, g in enumerate(H) if f * (h + 1) < 10000) + (.05 if kind == 'flute' else .012) * noise(sec + .1, f, min(9000, f * 5)); e = np.minimum(1, t / .035) * np.clip((sec + .1 - t) / .1, 0, 1); return y * e * v / sum(H) * 1.7
def drum(m, sec, v=1.):
    f = nt(m); t = tt(1.9); y = sum(g * np.sin(2 * np.pi * f * q * t + R(0, 6)) * np.exp(-t / d) for q, g, d in [(1, 1, .55), (1.5, .55, .38), (1.99, .32, .26), (2.44, .2, .18), (.5, .2, .1)]); return fade((y * (1 - np.exp(-t / .002)) + .5 * noise(1.9, 80, 500) * np.exp(-t / .02)) * v, 0, .3)
def ring(v=1., sec=1.2): t = tt(sec); return sum(np.sin(2 * np.pi * f * t + R(0, 6)) * np.exp(-t / d) for f, d in [(3710, .5), (5230, .4), (6890, .3), (8420, .22)]) * v * .3
def plates(v=1., sec=2.6): t = tt(sec); return (noise(sec, 2600, 12000, 6) * (.4 * np.exp(-t / .05) + .6 * np.exp(-t / .75)) + .4 * noise(sec, 350, 2600, 6) * np.exp(-t / .35)) * (1 - np.exp(-t / .003)) * v
def voice(notes, beat, sec, high=True):
    """A singer far away in a large hall: one breath, a line that glides from note to note, a vibrato that comes late, and the ring trained voices have near 3 kHz."""
    T = tt(sec); f = np.zeros(len(T)); g = np.zeros(len(T)); vow = np.zeros(len(T)); last = notes[0][1]; mark = np.zeros(len(T))
    for i, (b, m, d) in enumerate(notes):
        a, z = n(b * beat), min(len(T), n((b + d) * beat)); f[a:] = nt(m); u = np.arange(z - a) / SR; end = i + 1 == len(notes) or notes[i + 1][0] > b + d + .01
        g[a:z] = (.82 + .18 * np.sin(np.pi * np.clip(u / max(.01, d * beat), 0, 1))) * (np.clip((d * beat - u) / .16, 0, 1) if end else 1); vow[a:] = [0, .5, 0, 1, .3][i % 5]; mark[a:z] = u
    f[:max(1, n(notes[0][0] * beat))] = nt(notes[0][1]); soft = lambda x, s: np.convolve(np.pad(x, (n(s) // 2, n(s) - n(s) // 2 - 1), mode='edge'), np.hanning(n(s)) / np.hanning(n(s)).sum(), 'valid')[:len(x)]
    f = np.exp(soft(np.log(f), .11)); g = soft(g, .09); vow = soft(vow, .12); f = f * (1 + .0125 * np.sin(2 * np.pi * np.cumsum(5.5 + .3 * slow_noise(sec, 1)) / SR) * np.clip((mark - .12) / .45, 0, 1)) * (1 + .002 * slow_noise(sec, 6)); ph = 2 * np.pi * np.cumsum(f) / SR; y = np.zeros(len(T))
    # a, or a darker o: first and second formant move, the singer's ring stays
    F = [(lambda v: (880 if high else 680) - 260 * v, 110, 1.), (lambda v: (1250 if high else 1120) - 330 * v, 130, .55), (lambda v: 2950 + 0 * v if high else 2750 + 0 * v, 330, .42), (lambda v: 3900 + 0 * v, 420, .15)]
    for h in range(1, int(8000 / f.min()) + 1):
        q = f * h; A = sum(k / (1 + ((q - c(vow)) / w) ** 2) for c, w, k in F) + (.35 if h == 1 else .02); y += np.sin(h * ph + h * .7) * A / h ** .75 * (q < 8500)
    y += .02 * noise(sec, 1500, 6000) * g; return y * g

class Stage:
    """Puts the players on their chairs: notes go in by beat, a hall comes out."""
    def __init__(s, bpm, beats, tail=0.): s.b = 60 / bpm; s.L = beats * s.b; s.y = np.zeros(n(s.L + tail + 6)); s.n = {}
    def put(s, x, beat, v=1., loose=.007): i = max(0, n(beat * s.b + R(-loose, loose))); x = x[:len(s.y) - i]; s.y[i:i + len(x)] += x * v
    def play(s, who, notes, v=1., legato=.96, up=0, **k):
        for b, m, d in notes:
            K = (who.__name__, m + up, round(d, 2), round(v, 2), tuple(sorted(k.items()))); bank = s.n.setdefault(K, [])   # two takes of every note, then by turns
            if len(bank) < 2: bank.append(who(m + up, d * s.b * legato, 1., **k)); x = bank[-1]
            else: bank.append(bank.pop(0)); x = bank[-1]
            s.put(x, b, v)
    def add(s, x, v=1., beat=0.): i = n(beat * s.b); x = x[:len(s.y) - i]; s.y[i:i + len(x)] += x * v
    def out(s, wet=-5, t60=1.9): y = mono(hall(s.y, t60, 4200, wet, .024)); return y / rms(y)

# ---------- interval ----------
@recipe('opera_tuning')
def _(name): # the oboe gives the A, the strings take it, everybody tries the hard place once more
    s = Stage(60, 15); s.play(wood, [(.3, 69, 3.4), (4.1, 69, 1.6)], .7, kind='oboe')
    for i in range(16): t = 1.8 + R(0, 6.5); m = [69, 69, 62, 64, 57, 76, 50, 69][i % 8]; s.play(fiddles, [(t, m, R(1.4, 2.8))], R(.35, .7), players=2, a=.3, r=.5); s.play(fiddles, [(t + .3, m - 7 if m > 52 else m + 7, R(1, 2))], .3, players=2, a=.3, r=.5)
    for i in range(9):
        t, m, up = 5 + R(0, 6.5), int(R(60, 82)), i % 2; who, k = [(wood, dict(kind='clarinet')), (wood, dict(kind='flute')), (fiddles, dict(players=1, a=.02, r=.06)), (brass, dict(men=1, dark=.6))][i % 4]
        for j in range(int(R(5, 10))): s.play(who, [(t + j * R(.10, .13), m + (1 if up else -1) * [0, 2, 3, 5, 7, 8, 10, 12, 14, 15][j], .12)], .28 if who is brass else .4, **k)
    s.play(drum, [(7.2, 38, 1), (7.7, 45, 1), (9.4, 45, 1)], .35); return [fade(s.out(-4)[:n(14.5)], .05, 3.0)]

# ---------- act three: the storm ----------
@recipe('opera_storm')
def _(name): # 28 bars of four, 50.9 s, over and over: strings that shake, runs like gusts, and the tenor against it
    s = Stage(132, 112); H = ['D3-F4-A4-D5', 'D3-F4-A4-D5', 'D3-F4-Bb4-D5', 'D3-F4-A4-D5', 'G2-G4-Bb4-D5', 'G2-G4-Bb4-D5', 'C#3-E4-A4-C#5', 'A2-E4-G4-C#5', 'D3-F4-A4-D5', 'D3-F4-A4-D5', 'Bb2-F4-Bb4-D5', 'Bb2-G4-Bb4-D5', 'G2-Eb4-G4-Bb4', 'G2-Eb4-Bb4-Eb5', 'A2-E4-A4-C#5', 'A2-E4-G4-C#5',
        'F2-F4-A4-C5', 'F2-F4-A4-C5', 'C3-E4-G4-C5', 'C3-E4-G4-C5', 'G2-D4-G4-Bb4', 'G2-D4-G4-Bb4', 'G#2-D4-F4-B4', 'G#2-F4-B4-D5', 'A2-E4-A4-C#5', 'A2-F4-A4-D5', 'A2-E4-G4-C#5', 'A2-G4-Bb4-C#5']
    for i, h in enumerate(H):
        b, (lo, *up) = i * 4, chord(h); gust = [.7, .85, 1., .8][i % 4] * (1.15 if i > 23 else 1); s.play(fiddles, [(b, m, 4) for m in up], .38 * gust, legato=1., players=4, a=.1, r=.2, trem=12.5)
        s.play(fiddles, [(b + k * .5, lo + [0, 0, 7, 0, 12, 7, 0, 7][k], .5) for k in range(8)], .8 * (1 if i % 2 else .85), legato=.7, players=3, a=.012, r=.08, bright=1100); s.play(fiddles, [(b, lo - 12, 1.8), (b + 2, lo - 12, 1.8)], .7, players=3, a=.03, bright=700)
        if i % 4 in (0, 3): s.play(brass, [(b, m - 12, .8) for m in up] + [(b + 1.5, m - 12, .4) for m in up], .42); s.play(drum, [(b, 38 if (lo % 12) in (2, 10, 5) else 45, 1)], .9)
        if i % 8 == 6: s.put(plates(.5), b)
    scale = [62, 64, 65, 67, 69, 70, 73, 74, 76, 77, 79, 81, 82, 85, 86]                                 # D, harmonic minor
    for bar, first in [(1, 0), (3, 2), (5, 1), (7, 3), (15, 3), (19, 2), (23, 1), (25, 2), (27, 3)]: s.play(fiddles, [(bar * 4 + k * .25, scale[min(14, first + (k if k < 9 else 17 - k))], .25) for k in range(16)], .75, legato=.95, players=4, a=.01, r=.05, bright=3200); s.play(wood, [(bar * 4 + k * .25, scale[min(14, first + (k if k < 9 else 17 - k))] + 12, .25) for k in range(0, 10)], .22, kind='flute')
    for a, z in [(28, 32), (60, 64), (96, 111.6)]:
        for k in range(int((z - a) * 6)): s.play(drum, [(a + k / 6, 45, .3)], .1 + .4 * (k / ((z - a) * 6)) ** 1.6)
    line = read('D4:2 F4:1 A4:1 | A4:3 G4:1 | Bb4:3 A4:1 | G4:2 F4:2 | Eb4:2 G4:2 | G4:3 F4:1 | E4:4', 32) + read('F4:2 A4:2 | C5:3 Bb4:1 | G4:2 E4:2 | E4:3 F4:1 | G4:2 Bb4:2 | Bb4:3 A4:1 | G#4:2 B4:2 | B4:4 | A4:7', 64)
    v = voice(line, s.b, s.L + 1, False); s.add(v / rms(v[n(32 * s.b):n(60 * s.b)]) * rms(s.y[:n(s.L)]) * .95); s.play(fiddles, line, .5, players=4, a=.05, bright=1500); y = s.out(-5); return [wrap(y, s.L)]

# ---------- the aria ----------
@recipe('opera_aria')
def _(name): # six slow bars after the dark: harp, muted strings, a clarinet, and one voice over them. The house applauds into its last note
    s = Stage(66, 26); H = ['D3-A3-D4-F#4', 'B2-F#3-B3-D4', 'G2-D3-B3-G4', 'A2-E3-G3-C#4', 'F#2-D3-A3-D4', 'D2-A3-D4-F#4']
    for i, h in enumerate(H):
        c = chord(h); b = i * 4; c2 = chord('A2-E3-C#4-E4') if i == 4 else c; s.play(harp, [(b + k * .5, ((c if k < 4 else c2) + [c[1] + 12, c[2] + 12])[[0, 1, 2, 3, 4, 3, 2, 1][k]], .5) for k in range(8 if i < 5 else 1)], .55)
        s.play(fiddles, [(b, m, 4 if i != 4 else 2) for m in c] + ([(b + 2, m, 2) for m in c2] if i == 4 else []), .3, legato=1.03, players=5, a=.5, r=.7, bright=800)
    s.play(wood, read('_:4 F#4:4 | G4:3 A4:1 | E4:4 | F#4:2 G4:2 | F#4:4'), .32); line = read('F#5:2.5 E5:0.5 D5:1 | B4:1 D5:2 F#5:1 | G5:1 B5:2 A5:1 | G5:1 F#5:0.5 E5:0.5 A5:2 | F#5:1 G5:1 E5:1.5 D5:0.5 | D5:4')
    v = voice(line, s.b, s.L + 1); s.add(v / rms(v[:n(20 * s.b)]) * rms(s.y[:n(20 * s.b)]) * 1.9); s.play(fiddles, line, .28, players=3, a=.12, r=.3, bright=1500); return [fade(s.out(-4, 2.3)[:n(25.5)], .02, 2.2)]

# ---------- the waltz of the masks, and what comes before it ----------
WA = 'D5:2 E5:1 | F5:2 A5:1 | G5:2 E5:1 | C#5:3 | E5:2 F5:1 | G5:2 Bb5:1 | A5:2 F5:1 | D5:3 | F#5:2 A5:1 | C6:2 D6:1 | Bb5:2 G5:1 | Bb5:3 | A5:2 F5:1 | E5:1 G5:1 C#5:1 | D5:3 | _:3'
HA = 'D3-F4-A4 D3-F4-A4 A2-E4-G4 A2-E4-G4 A2-E4-G4 E3-G4-C#5 D3-F4-A4 D3-F4-A4 D3-F#4-C5 A2-F#4-C5 G2-G4-Bb4 G2-D4-Bb4 A2-F4-A4 A2-E4-G4 D3-F4-A4 A2-E4-G4'.split()
WB = 'C6:1 A5:1 F5:1 | C6:3 | Bb5:1 G5:1 E5:1 | Bb5:3 | D6:1 Bb5:1 G5:1 | C6:2 Bb5:1 | A5:3 | C6:3 | D6:2 C6:1 | Bb5:3 | C6:2 A5:1 | A5:2 F#5:1 | G5:2 Bb5:1 | E5:2 G5:1 | F5:3 | E5:1 G5:1 C#6:1'
HB = 'F2-F4-A4 C3-F4-A4 C3-E4-Bb4 G2-E4-Bb4 C3-E4-Bb4 C3-E4-Bb4 F2-F4-A4 F2-Eb4-A4 Bb2-D4-F4 Bb2-D4-F4 C3-F4-A4 D3-F#4-C5 G2-D4-Bb4 C3-E4-Bb4 F2-F4-A4 A2-E4-G4'.split()
WC = 'D6:2 A5:1 | F5:2 A5:1 | Bb5:2 G5:1 | D6:3 | C#6:2 Bb5:1 | G5:2 E5:1 | D6:3 | A5:1 G5:1 E5:1'
HC = 'D3-F4-A4 A2-F4-A4 G2-G4-Bb4 G2-D4-Bb4 A2-E4-G4 A2-G4-C#5 D3-F4-A4 A2-E4-G4'.split()
@recipe('opera_ball')
def _(name): # forty bars, forty seconds; one turn of a couple is a bar long
    s = Stage(180, 120)
    for i, h in enumerate(HA + HB + HC):
        c, b, big = chord(h), i * 3, i >= 32; s.play(pizz, [(b, c[0], 1), (b, c[0] - 12, 1)], 1.15); s.play(fiddles, [(b, c[0], .9)], .7 if big else .5, players=3, a=.015, r=.12, bright=900)
        for k in (.97, 2): s.play(fiddles, [(b + k, m, .55) for m in c[1:]], .42, players=3, a=.012, r=.09, bright=1500); s.play(brass, [(b + k, m - (12 if m > 66 else 0), .5) for m in c[1:]], .13 + .08 * big, men=2, dark=.5)
        if i >= 16 or i % 4 == 0: s.put(ring(.16 if i >= 16 else .1), b)
        if big: s.play(drum, [(b, 38 if c[0] % 12 != 9 else 45, 1)], .5)
        if i in (0, 32, 36): s.put(plates(.32), b)
    s.play(fiddles, read(WA), .95, players=6, a=.04, r=.14, bright=2700); s.play(fiddles, read(WA), .5, up=-12, players=4, a=.04, r=.14, bright=1800); s.play(wood, read(WB, 48), .8, kind='flute'); s.play(wood, read(WB, 48), .55, up=-12); s.play(fiddles, read(WB, 48), .45, players=5, a=.03, r=.12)
    s.play(fiddles, read(WC, 96), 1.05, players=6, a=.03, r=.14, bright=3000); s.play(fiddles, read(WC, 96), .7, up=-12, players=5, a=.03, r=.14, bright=2200); s.play(brass, read(WC, 96), .42, up=-12, men=2); y = s.out(-7, 1.7); return [wrap(y, s.L)]
@recipe('opera_change')
def _(name): # the scene is changed behind the curtain: the same waltz from far away, slowly, on plucked strings
    s = Stage(126, 48)
    for i, h in enumerate(HA): c, b = chord(h), i * 3; s.play(pizz, [(b, c[0], 1)], 1.); [s.play(pizz, [(b + k, m, 1)], .4) for k in (1, 2) for m in c[1:]]; s.play(fiddles, [(b, m, 3) for m in c[1:]], .13, legato=1.02, players=4, a=.3, r=.4, bright=700)
    s.play(wood, read(WA), .62, legato=1., up=-12); s.play(harp, read(WA), .3); y = s.out(-4); return [wrap(y, s.L)]
@recipe('opera_roll')
def _(name): # the tenor lifts the pistol: a roll on the drum, strings that climb by half steps. It breaks off when he fires
    s = Stage(60, 6); [s.play(drum, [(k / 14, 38, .2)], .12 + .75 * (k / 84) ** 1.7) for k in range(84)]; [s.play(fiddles, [(i * .75, m, .8) for m in (62 + i, 65 + i, 71 + i)], .22 + .07 * i, legato=1.02, players=4, a=.06, r=.12, trem=13) for i in range(8)]
    y = s.out(-9, 1.4)[:n(6.02)]; return [fade(y, .05, .05)]
@recipe('opera_finale')
def _(name): # thirteen bars of D major down to the curtain
    s = Stage(144, 54); H = 'D3-F#4-A4-D5 C#3-E4-A4-C#5 B2-F#4-B4-D5 G2-G4-B4-D5 A2-F#4-A4-D5 A2-G4-C#5-E5 Bb2-F4-Bb4-D5 C3-G4-C5-E5 D3-F#4-A4-D5 G2-G4-B4-D5 A2-G4-C#5-E5 D3-F#4-A4-D5'.split()
    for i, h in enumerate(H):
        c, b = chord(h), i * 4; s.play(fiddles, [(b + k * .5, m, .5) for k in range(8) for m in c[1:]], .3, legato=.8, players=3, a=.012, r=.07); s.play(fiddles, [(b + k, c[0] - (12 if k % 2 else 0), .9) for k in range(4)], .8, players=4, a=.015, r=.1, bright=1000); s.play(brass, [(b, m - 12, 1.8) for m in c[1:]] + [(b + 2, m - 12, 1.8) for m in c[1:]], .3); s.play(drum, [(b, 38 if i % 3 != 1 else 45, 1), (b + 3, 45, 1)], .7)
        if i in (0, 4, 8, 11): s.put(plates(.55), b)
    tune = read('D5:1.5 D5:0.5 F#5:1 A5:1 | A5:2 G5:1 E5:1 | F#5:2 D5:2 | B5:2 G5:2 | A5:2 F#5:2 | E5:1 F#5:1 G5:1 E5:1 | F5:2 Bb5:2 | G5:2 C6:2 | D6:4 | B5:2 G5:2 | A5:1 G5:1 E5:1 C#6:1 | D6:4'); s.play(brass, tune, .8, up=-12, men=3); s.play(fiddles, tune, .9, players=6, a=.03, bright=3000); s.play(wood, tune, .3, up=12, kind='flute')
    for b, d, v in [(48, .5, .9), (49, .5, .9), (50, 3., 1.1)]: s.play(brass, [(b, m, d) for m in (50, 57, 62, 66)], .5 * v); s.play(fiddles, [(b, m, d) for m in (38, 50, 62, 69, 74, 78, 86)], .6 * v, players=5, a=.012, r=.25); s.play(drum, [(b, 38, 1)], 1.1); s.put(plates(.7), b)
    [s.play(drum, [(50 + k / 6, 38, .2)], .4) for k in range(18)]; y = s.out(-7); return [fade(y[:n(25)], .01, 1.4)]
