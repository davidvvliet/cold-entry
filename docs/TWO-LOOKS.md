# One game, two looks: who decides what

Written 25 December 2026, after both looks were photographed at the same places.

| | Shared | PS1 look | Realistic look |
|---|---|---|---|
| Holds | maps, guards, sight and hearing, physics, weapons, missions, robots | small and cheap, runs on nearly anything | everything a strong graphics card can show |
| Judged by | robots win, building check clean | reads well at low resolution, loads fast | photographs of real places |
| Work from now on | as before | faults only. It is good, and it is not made finer | nearly all new picture work |

## What the realistic look no longer takes from the PS1 look
1. **Brightness.** It had to be exactly as bright as classic, so lit rooms were grey and lamps did not shine. Now only the dark is shared: what is below .012 (linear, on the picture) must look as dark in both, because there one hides. Above that the realistic camera answers like film (`filmFn` in `src/core/hd/passes.ts`), and it gets used to the colour of lamps, never to that of the night.
2. **Pixels.** Quality `ultra` (made on the PC, branch `pc-ultra`) has 12 lamps, finer air and mirror images, and draws every pixel of the screen, up to 3840x2160. It keeps pace with the screen: it draws smaller when refreshes are missed, down to the size of `high`. `auto`, the standard outside the Mac, starts as `high` and turns to `ultra` by itself while the card has room. An M4 needs two to three times as long per picture as with `high`.
3. **Files.** One limit for the whole download made every new piece compete with every old one. There are two now: what must be there before the first picture (goal 60 MB, never over 105), and what follows while one plays (finer surfaces, for `ultra` the finest).

## What stays shared, always
Same lamps in the same places, same walls, same cover within 3 cm. A lamp that shines in one look shines in the other. If a place looks lit but hides him, or looks dark but gives him away, that is a fault.

## How a change to the picture is tried
Both states at the same places, at least two bright and two dark maps, with one command:
`node tools/serve.mjs . node tools/hd-shot.mjs <mission> <out> "x,y,z,yaw,pitch" --variants 'ce.pipe.real.own=0||ce.pipe.real.own=1'`. Places for a whole map come from `tools/tour.ts`. A change that is not clearly better in the pictures is taken out again.
Then `node tools/dark-same.cjs <folder>`: below .012 the new picture has to be as dark as the old one. Measured on 25 December on four maps, ten places: 0.98 to 1.01 in the eight without somebody moving in front of the camera; lit places 1.24 to 1.80 times as bright.

## Speed: the whole picture against 16 ms
High on this Mac (M4) at 2560x1440, which draws at 1544x864 and makes it larger afterwards. Measured on 27 December, alone on the machine, sixteen places a map, with `node tools/quiet.mjs 8 node tools/serve.mjs . node tools/hd-frame.mjs <mission>`. Milliseconds; the passes are medians and add up to a little more or less than the median of the whole.

| Mission | Whole, median | Worst | Places over 16 | Light | Surfaces | Larger | Film | Shadows | Air | Occlusion | The page itself |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Check-In | 18.6 | 21.3 | 13 | 8.1 | 3.6 | 2.5 | 1.1 | 1.1 | 1.0 | 0.8 | 6.5 |
| Thunder | 16.1 | 20.0 | 8 | 6.0 | 4.3 | 2.5 | 1.1 | 0.9 | 0.9 | 0.8 | 5.4 |
| Embassy | 18.1 | 22.0 | 13 | 8.8 | 3.7 | 2.5 | 1.1 | 0.8 | 0.2 | 0.9 | 6.5 |
| Pen | 14.5 | 19.0 | 3 | 6.0 | 3.6 | 2.5 | 1.1 | 0.4 | 0.2 | 0.8 | 4.4 |
| Castle | 23.6 | 28.0 | 15 | 10.8 | 5.7 | 2.6 | 1.1 | 1.2 | 1.2 | 0.9 | 6.4 |
| Express | 18.0 | 21.8 | 13 | 7.8 | 3.3 | 2.5 | 1.1 | 0.8 | 0.8 | 0.9 | 7.8 |
| Dead Air | 17.2 | 18.8 | 15 | 8.0 | 3.1 | 2.5 | 1.1 | 1.7 | 0.3 | 0.8 | 6.1 |
| High Water | 18.1 | 22.7 | 15 | 8.1 | 4.0 | 2.5 | 1.1 | 1.0 | 1.1 | 0.9 | 5.5 |
| Flashpoint | 20.6 | 32.0 | 15 | 7.7 | 5.7 | 2.5 | 1.1 | 2.1 | 1.1 | 0.9 | 6.3 |
| Venice | 16.7 | 19.2 | 10 | 6.5 | 3.3 | 2.5 | 1.1 | 0.5 | 1.1 | 0.9 | 5.4 |

**The graphics chip sets the pace, not the page.** The page works beside it and is done in 4 to 8 ms, so fewer or bundled draws gain nothing here. **Light is the largest pass, and lamps are most of it:** 5.0 of 7.7 ms in the Embassy, 7.1 of 9.9 in the Castle, 3.7 of 6.2 in Flashpoint; more than half of that is looking up their shadows.

**Since then, two things.**
* **A man in work clothes** (outfits winter and naval, in the Pen and Flashpoint) cost 13 ms at seven metres, because the table of his stains stood inside the shader. That was Flashpoint's worst place. The table lies in a buffer now, and `tools/hd-men.mjs` measures under 1 ms for any man on any mission. **The lesson: no fixed table inside a shader that is read at a place only the pixel knows.** The chip seems to lay it out anew for every look. Such numbers belong in a buffer (`Marked` in `hdPeopleMat.ts`) or a small texture. `node tools/check-tables.mjs` finds tables of more than 16 lines, and `publish.sh` asks it before every release.
* **The passes over the whole screen read lamps and matrices from a uniform buffer** and no longer from a texture (`frameToo` in `gpu.ts`, `fr` in `wgsl.ts`): 1.5 to 1.8 ms less a picture on the Mac. The shader compiler rounds a few sums differently then; in the finished picture that is less than another grain of the film changes. Where a chip or browser refuses the buffer, the texture is read as before (`tools/test-lists.mjs` brings that about); `?frame=texture` does the same by hand. Not yet tried on the PC.

## Speed: what is left to do for slow processors
What the page itself does in one frame while he walks, in ms, measured on 27 December with `node tools/serve.mjs . node tools/hd-profile.mjs` (the profiler itself costs about a third; without it the page needs some 7 ms):

| Work | Embassy | High Water | Venice |
|---|---|---|---|
| Handing over draws, calls to the graphics chip | 3.63 | 2.27 | 2.09 |
| Uniforms and bindings | 2.81 | 1.47 | 1.56 |
| Matrices | 0.93 | 0.68 | 0.66 |
| Walking the scene and sorting it | 0.88 | 0.77 | 0.70 |
| Choosing lamps, their shadows | 0.74 | 0.61 | 0.63 |
| Physics and lines of sight | 0.69 | 0.50 | 0.82 |
| Leaving out what is not seen | 0.33 | 0.22 | 0.11 |
| Guards thinking | 0.32 | 0.68 | 0.45 |
| Uploads | 0.20 | 0.13 | 0.16 |
| Guards posing | 0.18 | 0.31 | 0.18 |
| Weapon, effects, the rest | 0.73 | 0.50 | 0.51 |
| **All** | **11.45** | **8.30** | **7.94** |

**On a slow processor or in a small window the first two rows are the largest block:** 4 to 6 ms. Everything that stands still is recorded already (`still.ts`); what is left are the things that can move, one draw and one set of uniforms each, in the picture and again in the shadow pictures. Fewer and larger draws, or one buffer for all their places instead of one per thing, would take most of it away. In a large window it does not help (see above). Not begun.
