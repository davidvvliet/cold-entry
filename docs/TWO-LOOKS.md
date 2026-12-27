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

**The next big thing is the first two rows:** 4 to 6 ms. Everything that stands still is recorded already (`still.ts`); what is left are the things that can move, one draw and one set of uniforms each, in the picture and again in the shadow pictures. Fewer and larger draws, or one buffer for all their places instead of one per thing, would take most of it away. In a large window it hardly helps, because there the graphics chip is what everything waits for; on a slow processor or in a small window it is the largest block there is. Not begun.
