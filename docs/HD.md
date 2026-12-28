# The photorealistic mode

One game, two pictures. **CLASSIC** is the early-2000s look. **REALISTIC** is as close to a photograph as a browser on a good computer can get.
The player switches between them at any moment (key **H**, and in Settings), in the middle of a mission, standing in the same spot with the same guards in the same places.

Order of work: classic comes first and is never broken or delayed by this. The realistic mode is built in a separate checkout (`~/Developer/cold-entry-hd`, branch `hd`, dev server on port 5200) and merged when it is stable.

## The bar: assets, not only light
Everything in the realistic mode must look real by itself: every object, surface, garment and weapon, down to the inside of the ventilation ducts. The player should feel they are really crawling through them. Good light on a plain box is not enough. Classic keeps its simplified assets.
- Judge at the distance the player sees it: ducts, desks and doors from 30-50 cm.
- Every piece has thickness, joints, fixings and wear with a cause. No two neighbours are identical.
- Dark places stay dark, but shapes and glints can be read once the eye has adapted.
- Thunder sets the standard; the other missions are held to it before they are released.

## Rules
1. **The simulation does not know which mode is on.** Physics, navigation, sound, guards, gun and mission scripts are shared and identical. Guards judge light from the same baked probes in both modes, so the realistic picture must show the same light and dark: same lamps, same positions, same colours, same power. Dark enough to hide in classic is dark enough to hide in realistic. Only the dark is tied in this way: how bright a lit place looks is the realistic camera's own affair (`docs/TWO-LOOKS.md`).
2. **Everything visible is declared once.** Levels stay in `build(b)`. The realistic level view is a second set of meshes made from the same declarations, with finer geometry and materials. Silhouettes that matter to play (cover, gaps, sight lines) match the collision within 3 cm.
3. **Same names.** Material keys (`tex#glow#spec`) and prop names mean the same thing in both modes. A name with no realistic version falls back to the classic one at better filtering and is listed by `node tools/hd-missing.mjs`.
4. **Nothing extra is downloaded in classic.** The realistic pack loads the first time it is switched on, with progress shown, then toggling is instant (short fade while shaders compile). If the GPU cannot cope, it says so plainly and stays in classic.

## Picture
- Classic keeps its WebGL renderer. Realistic uses its own canvas and three.js `WebGPURenderer` (WebGPU only; no WebGPU means the mode is politely unavailable). Scene objects, skeletons and transforms are shared; each `PsMaterial` owns a realistic twin that reads the same uniforms (light, probe, colour, glow, opacity), so game code never knows. Only the visible mode renders.
- Render at about 0.6-0.7 of the output size and rebuild the rest with FSR-style temporal upscaling (`@pmndrs/upscaler`, MIT). DLSS was looked at: the browser version takes 0.5-2 s a frame and its weights cannot be shipped. No SSGI: our light is baked, which is better and cheaper.
- Linear HDR throughout, physically based shading (GGX, metal/roughness, clearcoat for varnish and wet, sheen for cloth, skin with cheap subsurface), exposure that adapts like an eye but slowly and within limits (rule 1), filmic tone map.
- **Direct light from lamps in real time**, up to 8 nearest with soft shadow maps (static parts cached, people and doors drawn each frame; a spot no wider than 50 degrees to each side looks along its own axis in four pieces instead of along the six axes of the world, `own` in lamps.ts, so that a floodlight 20 m away still has clean edges), shaped by lamp type: tubes and panels as area lights. **Bounced light is baked**: a realistic-density lightmap with direction (for normal maps), one layer per lamp as now, combined on the GPU so shooting a lamp out changes the bounce too. Probes light people and the gun.
- Reflections: box-projected cube probes per room captured by the engine itself when loading, refreshed when lamps change; screen-space reflections on wet floors, marble, varnish, water.
- Ambient occlusion (GTAO), contact shadows, volumetric light in fog, smoke, rain and snow, restrained bloom, depth of field only in the sights and menus, temporal anti-aliasing with sharpening, film grain, faint lens character. No chromatic-aberration mush, no crushed blacks.
- Surfaces: 1K-2K photo-scanned sets at 512-1024 px/m near the player with detail normals, parallax on brick and stone, decals for dirt, leaks, wear, footprints, bullet holes with depth. Edges are bevelled; nothing is a razor-sharp box. Break tiling with stochastic sampling.

## People: no bare faces to get wrong
Everyone is geared up, in both modes, so nobody needs an animated face. Same outfit names, new clothes:
| Mission | Who | Head | Body |
|---|---|---|---|
| Check-In | the bank's hired ex-soldiers | black balaclava, 1970s-80s police helmet with raised or lowered visor | dark coveralls, ballistic vest, leather gloves |
| Thunder | mountain garrison | steel helmet under a dripping rain-cape hood, some in rubber gas masks with round lenses | greatcoat, webbing, magazine pouches |
| Two Seconds | hired gunmen; hostages | balaclavas, some with respirators; hostages sit hooded or with heads bowed | flak vests, jackets, chest rigs |
| One Round | naval guards; dock hands | steel helmets with goggles and scarves; welding masks, hard hats with respirators | padded jackets, life vests, oilskins |
| Winter King | guards; guests and both kings | winter hoods, goggles, balaclavas, helmets with white covers; **a masked banquet**: every guest and both kings wear a full or half mask | snow smocks; evening dress, sashes, medals |
Realism lives in cloth weight, folds, straps, stitching, scuffed rubber, wet leather, fogged lenses, breath in the cold, and in how weight moves through the body.

## Method: assets through Blender, truth from photographs
- Blender 5 is installed (`/Applications/Blender.app`), driven by Python in background mode. Hero assets are modelled there at high detail (real bevels, weld lines, folds from cloth simulation), then baked down (normal, occlusion, curvature-driven wear) and shipped as compressed glTF. Instances, not copies.
- For every room, render a path-traced reference of the same scene in Cycles, and find real photographs of such places. Compare the game's frame with both. Fix the largest difference first. Repeat.
- Fixed test views per mission, photographed again after every change, including extreme close-ups, to catch floating objects, clipping, sliding feet and wrong shadows.
- Lightmaps may be path-traced on the GPU (our own compute baker, or Cycles) so long as every lamp keeps its own layer.

## Lessons from the best recent work (details, values and links: `docs/HD-RESEARCH.md`)
1. Baked bounce light with a stored direction beats live tricks. No flat fill: where light is baked, cut environment diffuse to about 0.12 and specular to about 0.55. Occlusion acts fully on indirect light, about a third on direct.
2. Every edge has a bevel (0.5-1 mm machined metal, 2-4 mm moulded parts, more on wood and stone), hardened and weighted normals. Vertex colour carries masks: R occlusion, G edge wear, B grime, A tint. Wear only where hands, feet, water or friction would cause it.
3. The weapon is where every other piece fails: it must take the room's light and shadows, with the finest texture in the game on worn metal, sleeves and fingers. Own depth range, narrower lens; no occlusion, blur or fog on it.
4. Soldiers: folds modelled into the cloth at knee and elbow, separate curved plates, pouches, helmet and filters, hands fixed to the rifle, feet driven by distance walked. Nobody has shown a convincing slow guard walk yet; we should.
5. Exposure darkens fast and brightens slowly. Where the whole view is dark (ducts, not a dim room) the eye opens up to ten times, over about eight seconds, with less colour, bluish, and more grain; back in the light it closes in half a second. It goes by the mean light of the view, so a dark corner beside a lamp stays dark. Under the open sky it opens 2.6 times at most, and a toe in the curve keeps the darkest tenth black. Never brighten a dark place to make up for a still taken before the eye has opened (`meterFn` in passes.ts). Bloom at most 0.09. Vignette at most 0.2. Night is dark: haze must not lift the blacks.
6. Rain stops under roofs (cover map from above), snow tracks go into a depth texture, drops and flakes are lit by lamps.
7. Fewer than 600 draw calls a view, at most about 2.3 million shaded pixels, shaders warmed up while loading, lamps go to zero intensity and are never made invisible (that recompiles shaders).
8. Fake-look checklist before anything is called done: weapon ignoring the room's light, missing contact shadows, wear without a cause, texture on everything, greyish colour, sharp edges, uniform density of detail, haze, bloom, teal and orange, night too bright.

Code may be copied only from MIT/BSD/Apache sources, with the notice kept in `docs/licences/` (STRADA's Blender helpers are MIT). Everything else in the research is for learning only.

## Realistic props: files and format
`public/hd/props/<set>.glb` (Meshopt-compressed; materials by name from `public/hd/materials.json`, no embedded textures except baked normal/occlusion maps as KTX2 beside it), `public/hd/props/index.json` (prop name and options to file, node, triangles, size, LODs), Blender scripts in `tools/hd-props/`. Same origin, orientation and size as the classic prop (within 3 cm of its colliders). A prop missing there falls back to the classic one.

## Budgets
- Apple M-series laptop at 1440p: 60 fps with everything on, 16.6 ms worst typical frame. Three quality steps (High, Medium, Low) plus dynamic resolution. Memory under 1.5 GB of GPU textures: use KTX2 (BC7/ASTC).
- Download per mission in realistic mode: goal 60 MB before the first picture, never over 105; finer surfaces follow while one plays. Shared things once. Whole published site under 700 MB, no file over 50 MB.

## The download in two parts (`src/core/hd/stream.ts`)
- **No second set of files.** A KTX2 file holds all its sizes, the small ones first. Before the first picture the game asks for the head of each file, up to 256 pixels (`Range: bytes=0-n`), and for the rest by its place in the file while one plays. `public/hd/cuts.json` says how long each head is: after any new or changed `.ktx2` run `node tools/hd-cuts.mjs`, or that file comes whole. Nobody has to remember it: publishing (`hd-files.mjs --prune`) stops when the list is missing, old or not in `tools/hd-released.json`, and `visit.mjs` fails when a page does not get its pictures in parts. GitHub Pages answers such requests; a server that does not sends the whole file, which works too.
- **What comes first.** Whatever is most lacking: pixels per metre the picture has against what one could see from where he stands. Before the first picture that goes on until 60 MB are reached or nothing visible from the start place is lacking; then it goes on in play, two surfaces at a time.
- **No jump.** Every surface has its full size on the graphics card from the start, the missing sizes filled with its mean colour. A finer size is written there a piece per frame (384 KB, nothing after a slow frame), and then the finest size the shader may read rises to it, one doubling in 0.45 s (`finer` in `wgsl.ts`, the numbers in `FR.FINE`). No picture is exchanged, nothing is recorded or compiled again.
- **What still comes whole:** pictures that cut the outline (leaves, hair, grilles) and smoke, shapes, light, ducts, the far view.
- **Quality:** `low` stops at 1024 pixels, `medium` at 2048, `high` and `ultra` take everything there is.
- **Long frames while it comes:** looked at in one trace with the stream held and let go by turns (`tools/hd-stream-lab/long.mjs`). Frames over a tenth of a second came from the game's own clearing up (`Tidy` in `index.ts`, then every 12 to 25 s, since 26 December only behind the loading picture and in a pause; with it switched off there was no big clearing at all while 40 MB arrived) and from other programs having the processors or the graphics chip. On a busy machine compare only within one run (`turns.mjs`), never two runs.
- **Opening a mission** (`tools/hd-stream-lab/opening.mjs`): once the files are there, most of the wait is the page's own work, not the card's. three.js shares a written shader between things of one material only while they have at most eight sets of numbers per corner, the places of the copies counted; one more, and it writes it anew for each thing. An output named `velocity` adds one (last frame's places), so materials that do not read them say `userData.noPast`. Shaders are asked for together in a first round and drawn with in a second. After touching any of this: `same.mjs` in the same folder compares pictures before and after, and must report that there is something in them.
- **Tools:** pages opened with `manual=1` load everything at once, so that pictures for comparing never show a surface on its way; add `&stream=1` to get what a player gets. `tools/hd-stream.mjs` measures both parts and, with `--pop`, looks for jumps; `tools/test-parts.mjs` compares the parts with the whole byte by byte; `tools/test-stream.mjs` tries a change of mission, a broken line and a server without parts; `tools/hd-run.mjs --stream` gives the frames of a whole mission.

## Platform
The browser comes first: a link is the easiest way to play. The realistic mode uses only node materials (TSL) and standard WebGPU passes, so that the same code can later run in a desktop build with hardware ray tracing (ThreeRT, MIT, supports Apple M3+ and RTX). Looked at on 24 Dec 2026: promising but very young; at 60 fps on an M5 its full path tracing runs at about 700x400 internally. Revisit after the browser version ships.

## Sources
CC0 only (Poly Haven, ambientCG, MakeHuman and similar), no accounts, every item listed in `docs/HD-SOURCES.md` with its link. No imitation of any real maker's logo.

## Who does what
| Stream | Owner's files | Starts |
|---|---|---|
| Materials: a realistic set for every name in `materials.json` | `public/hd/tex`, `tools/hd-textures`, `docs/HD-SOURCES.md` | now |
| Renderer, bake, switch | `src/core/hd*`, `tools/hd-bake*`, then the shared core on branch `hd` | now, in the separate checkout |
| Gun and hands | `src/weapon/hd*` | after the real 1980s guns are done |
| People | `src/actors/hd*` | after the classic people are done |
| Props and sets | `src/props/hd*` | after the classic props are done |
| One pass per mission: light, dirt, wear, story | mission files, realistic-only dressing | after the renderer is merged |

## How to author for the realistic mode
The game knows nothing of the mode: missions, guards and colliders are written once, for the classic picture. The realistic renderer (`src/core/hd`) reads the same scene and finds a better version of everything by its name. What has no better version is drawn from the classic one, so nothing is ever missing.

| What | Where | How |
|---|---|---|
| Material | `public/hd/materials.json`, pictures in `public/hd/tex` (KTX2, made by `tools/hd-textures`) | Key is the classic material name. `size`: metres one tile covers. `normalXY`, `orm` (occlusion, roughness, metal), `detail` with `detailSize` and `detailStrength`: fine relief for looking closely. `coat`: varnish or wax. `sheen`: cloth. `stochastic`: hides the repeat. `by`: other pictures for one mission, for writing in the language of the place. `reflect`: share of light a surface throws back, for white paint and tiles `reflectBy`: the same for single missions, by full id; a stand-in from `by` does not pass on its own `reflect` or `bump`. |
| Prop | `public/hd/props/*.glb` and `index.json`, made by `tools/hd-props` | Same name, origin and size as the classic prop; three sizes by distance |
| Ducts | `public/hd/arch/<mission>.bin` and five shared pictures, made by `tools/hd-arch` (`export.mts`, `ducts.py`, `stories.py`, `textures.py`), read by `arch.ts` | Take the place of walls and ribs in every volume with space `vent`, which stay as shadow casters. The bake holds nothing usable there, so they shade themselves (`gL.a = -1`): spread light from a small map per run, bars of light through the blades worked out in the shader, both as strong as the game's own light in the room behind each grille (`Arch.frame`). Only the picture; guards judge by the classic light. `reference.py` path-traces the same scene for comparison |
| Rooms | `src/core/hd/rooms.ts`, marks from `tools/hd-arch/marks.py` | Skirting, clamps, conduit, switches, sills, ceiling rails, radiator pipes, wear. Built while loading into the parts without shadow: no collision, no download, not in the bake. Adds parts only, never faces of the level: the light map's layout comes from those. Check with `npx tsx tools/hd-arch/rooms-check.mts <mission>` |
| Landscape | `public/hd/land/<mission>.bin`, made by `tools/hd-land` (`classic.mts`, `m2.py`, `far.py`, `pack.mjs`), read by `land.ts` | Takes the place of the pieces a mission draws with `land(b, name, ...)`, which nobody can touch. Without the file the classic ground stays. `open.mts` checks that nothing stands where one can be, `skyline.mjs` that men are seen against the same outline |
| Person | `public/hd/people`, made by `tools/hd-people` | By outfit; the classic skeleton moves them |
| Gun in the hand | `public/hd/weapon` (`src/weapon/hdWeapon.ts`) | Guns carried by others: `public/hd/guns` |
| Thing scaled to a given room | `b.propFit(name, x, y, z, yaw, size, o)` in the mission | The built model is stretched to the size the mission needs; keep it within a few per cent |
| Marks on walls | decals in `materials.json` (`decal: 1`, own normal map and occlusion) | Holes, footprints and fallen plaster get relief from their normal map; `normalXY: true` for maps with two channels |
| Finer edges and shapes of the map | `src/core/hd/fine.ts` | Made from the level while loading; no work in the mission |
| Classic things that would be in the way | `userData.classicOnly = true` on the object | Keep the mark when a mesh is split or copied |
| Things with a shader of their own (`ShaderMaterial`, `Reflector`, `Points`) | tag `userData.hdOwn` (src/core/hd/gale.ts), or `classicOnly` beside a twin of `psMaterial` | Without a tag the realistic picture passes over them without a word. `npx tsx tools/test-twins.ts` finds them, without a browser, in about a minute: run it after every merge |

### Light
Lamps come from the mission as they are. `npx tsx tools/hd-bake.ts <mission> --workers 2` works out how light spreads and writes `public/hd/bake/<mission>.bin`; it needs an up-to-date classic bake first. Bake again after any change of walls, lamps, materials' `reflect` or large props; `tools/check-bakes.ts` tells which files are stale. A mission without that file stays in classic and says so. `?nobake` in the address shows it unlit, for authors.

The guards see by the classic light, so the realistic picture must be as dark where classic is dark. The bake sets the strength of every circuit for that, direct and bounced light apart. Check with `node tools/hd-match.mjs <mission> --views 48`: ground within 16 m and dark cells should have a median near 1.0. If a whole mission is off, correct it in `src/core/hd/power.ts`. Never change a lamp in the mission to suit the realistic picture.

`tools/hd-bake.ts` finishes with two repairs by itself; run them by hand only on a light made elsewhere: `tools/hd-lift.ts` raises bounced light where a place shows less than in classic (never above it), `tools/hd-mend.ts` gives points of the light grid that lie inside a thing the light of their neighbours. Shadows are thrown as wide as the lamp glows: a hard, blotchy shadow from a shaded lamp means that its width is too small in `lamps.ts`, not that the bake is wrong.

Clouds: plaster, concrete, wood and ground take a slow variation of ±13 % in tone (`solidSrc` in `materials.ts`, argument `cloud`). What was sprayed or enamelled in a works (`EVEN` there: painted metal, doors, cabinets, wall panels, plastics, the rig's and the train's own paints) takes three tenths of it, about ±4 %. A new painted surface belongs in that list.

Fields of a lamp that only this picture reads: `real` (its direct light times this) and `realAngle` (a narrower cone), for a lamp that burns out a face or spills on something in front. Neither the bake nor the guards see them. The size of a lamp (`radius`) is read by both bakes but is not in the fingerprint that tells an old light from a new one: bake both again by hand after changing it.

### A world that moves
Bare steel out on a moving train: the room picture of the outdoors is one black sky for the whole line, so the footplates and buffers between the coaches had nothing to mirror and went black. Where that picture is darker than the light that arrives, metal throws back at least that light, more where it faces up (`passes.ts`, only with `AFAR`, that is on the Night Express).

Flat mirrors (`src/core/hd/glass.ts`): a prop with `mirror`, `makeup` or `washstand` in its name and a flat part in the material `mirror` gives a pane. The largest pane in view within 8 m shows the room, drawn a second time from behind the glass into a small picture: only rooms the pane can see through open doors, people included (also those behind the player), only light, no air. Two panes at a time (`slots`), any others keep the room picture of `probes.ts`. High and medium draw the larger one every second frame at up to 384 x 288 and the other in every second one of the frames between, so no frame draws two; ultra draws the larger every frame at up to 512 x 384, low none. The second one is for high and ultra (`glasses`): on a loaded machine it cost up to 1.6 ms a frame more on medium. On the train, where nobody knows which rooms a pane can see into, the picture ends 9 m behind the glass. `ce.pipe.real.glass.two = false` leaves one. `ce.pipe.real.mirrors = false` turns it off for comparison, and `tools/hd-time.mjs` measures without it. While a mission is made ready, all that stands within 14 m of a mirror is drawn in the glass once (`ready`), so that the first look into one costs no long frame.

How far away the thing is that a glass shows (from the eye by way of the glass) goes along in the fourth number of the lit picture: 2 + metres, negative on the player, 64 more on other people, 1 where there is no glass. `resolveFn` follows such a pixel by the place behind the glass, else everything in the glass smears while the player walks.

The player in the glass (`src/core/hd/self.ts`): a `CharacterModel` like the guards', which exists for the mirror picture alone. Clothes for each kind of sleeves in view (`CLOTHES`, one per `Dress`) come from the people's wardrobe; his eyes are kept on the player's eyes, his hands go where the hands in view are, and what he holds are the parts of the gun in view, drawn once more. `Own` in characterModel.ts holds what no guard does: crouch on one heel, lean, hands at given places. He is in no list of the game and throws no shadow; the shadow the player always had (playerBody.ts) falls on everything but him (`gHim` in shade.ts), and stays out of the lamps' still pictures while a glass is in use (`Mover.live`). In his own kit the shotgun hangs across his back while it is not in his hands, on the strap the guards wear (`slung` places it, `strap` tells hdSling.ts of it); a captured gun hangs straight down. In a costume nothing hangs on him. With nothing in his hands he stands at ease; his jacket's skirts keep further from his legs than a guard's (`mirrored` in hdCloth.ts). While he moves, his part of the picture is smoothed over a few frames only, or his arms would leave ghosts (`stir`). `ce.pipe.real.self.on = false` takes him away for comparison.

A mission whose sky says `curved: true` gets materials that follow `G.uBend` (`src/core/hd/bend.ts`): a train is drawn in a curve beyond 24 metres. Lamps, baked light and shadows stay straight; whoever adds a pass that asks for light from a place read out of the depth takes the shift back with `bentBy`. Other missions get exactly the materials they had.
Moonlight or lamps that pass, set by the mission every step: `scene.userData.moon` is what of the flash is direct moonlight (sRGB-like, raised to 2.2), `scene.userData.flashReal` what all flash layers are worth in this picture (linear). Without them `uFlash` counts, as in classic.
What runs past by the hundred: classic InstancedMeshes with `userData.rail = { name, o }` (every mesh of a kind the same) are drawn as the finished prop of that name at the same places (`many.ts`), each in the size its distance asks for. Set `scene.userData.run` to the metres gone along +x, or poles smear. No file for the name: the classic mesh is drawn.

A far picture on a ring round the eye: give its classic mesh `userData.hdRing = brightness` (`ring.ts`). Wind may change while playing: the uniform `wind` of the weather is read every picture.

### Looking and measuring
| Question | Tool |
|---|---|
| How does it look from here? | `tools/hd-shot.mjs <mission> <out> "x,y,z,yaw,pitch,1"`; `--classic` for both, `--debug 1..7` for one part of the light |
| Does a player see it, too? | `tools/hd-late.mjs <mission> [--at "seconds:x,y,z,yaw,pitch;..." --shots <folder>]`: the robot plays in the realistic look from the first second; pictures at those times, and every warning once (a model fetched late is one) |
| What does this mission still lack? | `npx tsx tools/hd-lack.ts <mission>`: surfaces by area, things, clothes, guns, rooms, light |
| As dark as classic? | `tools/hd-match.mjs` |
| Fast enough here? | `tools/hd-time.mjs`; where the processor's time goes: `tools/hd-cpu.mjs` |
| Fast enough everywhere? | `tools/hd-run.mjs <mission>`: the robot plays it, paced by the screen; refreshes missed, long gaps, slowest places. Numbers from before 24 December came from drawing without pacing, now `--unpaced-not-play`: fine for comparing what scenes cost, but their frames over 100 ms were made by the tool |
| Quiet in motion? | `tools/hd-motion.mjs` |
| Starting again | `tools/hd-again.mjs <mission>`: from the beginning, from a checkpoint, from the beginning; same place and same brightness |
| First visit | `tools/hd-cold.mjs <mission> --mbit 50`; `--nogpu` for a browser without WebGPU |

Always look at the pictures too, at eye height, with the gun in view, and beside the classic one. The usual faults: too clean, too even, wrong scale of a texture, a thing without a shadow where it stands.
