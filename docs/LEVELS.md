# Building a mission

Read `src/world/builder.ts` (geometry), `src/game.ts` (the API missions script against), `src/actors/npc.ts` (people), `src/bot.ts` (playtest robot), `src/props/CATALOG.md` (props), `src/core/materials.json` (surfaces), and `src/missions/t0_test.ts` (smallest example).

A mission is one file `src/missions/mN_name.ts` exporting `info`, `build(b)`, `start(g)` and `bot(g, b)`.
- `build` is pure and deterministic: no DOM, no `Math.random`, no Date. The offline baker runs the same code.
- `start` spawns people and wires rules. It also runs when resuming from the checkpoint, before saved state is applied,
  so register everything unconditionally and keep mission state in `g.vars` (plain JSON). Check `g.vars` inside callbacks.
- Same input must give the same result: use `g.after/every`, `g.time`, and `rng`; never `setTimeout`.

## Geometry
The world is solid; `b.air(x0,y0,z0, x1,y1,z1, mats, opts)` carves rooms. Later calls win. Rooms separated by a 0.2 m gap have a wall
between them; `b.door(...)` or `b.opening(...)` cuts through it. +X east, +Z south, -Z north. Ceilings 2.6-3.0 m in offices, storeys 3.4+ m apart.
Give every volume a `space` (drives reverb). Outdoors is one tall volume with `{wall:'sky', ceil:'sky', ...}, {sky:true, density:2}` and buildings are `b.solid(...)`
with rooms carved inside. Curves, vaults, slopes: `b.shape`, `b.face`, `b.stairs`. Doors are 0.95 x 2.1, corridors 1.8-2.4 m wide.
Ducts: `b.duct([...])` 1 x 1 m, joined to rooms where they touch; put a `b.grate` at each mouth. Mouths sit 0-1.9 m above the floor (the player climbs with Space);
a duct opening in a ceiling is a drop. Ducts must be worth it: grilles overlooking rooms, junction choices, a creaky section, light spilling up through floor grilles.

## Light is gameplay
Dark is safe, light is danger, and the screen shows exactly what guards judge. Compose every room with pools of light and real darkness between them,
with a reason for every lamp. Most lamps are breakable (guards notice a lamp go out). Use warm against cold. Bake with
`npx tsx tools/bake.ts mN_name --rays 32` while iterating, 96 for the final. Never leave a room evenly lit unless being exposed there is the point.
`b.ambient` tiny ([0.003,0.004,0.006]); outdoors use `b.sky` and a `sun` light as the moon (power 0.05-0.15). Raise lamp power rather than ambient if the player cannot read the space.
A black screen is not atmosphere: the player must always be able to read exits, silhouettes and floor edges.

## Set design (the bar: amazing scene design, high realism)
- Every room has a use, evidence of people (half-eaten food, a jacket on a chair, a card game, a drawer left open) and one memorable thing.
- Break up big flat walls: skirting, pipes, conduits, trunking, columns, beams, notice boards, stains, doors with signs. Vary ceiling heights.
- Frame views: from each entrance the eye should land on something. Landmark every area so nobody gets lost without a map.
- Cover must be furniture that belongs there. No arenas of crates.
- Density: 25-60 props per room cluster. Place by hand with small rotations; nothing perfectly aligned unless it would be.

## Guards
Every guard has a name, a job, and a loop of 35-90 s with pauses that make sense (radiator, window, coffee, a cigarette). Loops interlock: there is always a gap, never a free walk.
Mix: patrols, a stationary man who looks away at intervals, a pair talking, one with a torch in the dark area. `yaw` on stops says where he faces; that is the player's window.
From the start position and from each duct the player can watch at least one full loop in safety before committing.
Three or more ways through every section: e.g. duct (slow, safe, limited view), floor (fast, needs timing), outside or above (needs a skill). Never a mandatory kill unless it is the objective.
Suppressed shots carry about 9 m, running 9 m, crouched steps 2.4 m, slow walk 1.3 m, a coin 9.5 m. Vents muffle: a grille adds 1.5 m, a wooden door 7 m, a steel door 11 m.

## Weapons people carry (real guns only)
Set `look.weapon`: 'mp5', 'akms', 'aks74u', 'skorpion', 'uzi', 'p1' ('smg' means 'mp5'). Frankfurt guards: P1, control room MP5. Radar station: AKMS, the officer AKS-74U.
Embassy: Skorpion, Uzi, one MP5. Submarine pen: AKS-74U. Castle: MP5 and P1. Being added now; until then unknown names fall back to the generic gun. Put a few on racks and tables with the same models.

## Fairness
Failure must always be something the player could have seen or heard. `g.fail(reason)` text says exactly what went wrong, in one plain sentence.
No guard spawns in view. No instant-fail tripwires. One checkpoint (`g.saveCheckpoint()`) at the halfway beat, in a safe place.
Tell the player what matters through `info.brief`, `info.notes`, `g.objective`, `g.note` (the paper notebook) and sound; there are no on-screen prompts.
Writing: plain, specific, dry. Short sentences. Invented names, companies and countries only; no real organisations beyond "the Regiment".

## Difficulty
HARD should beat a good player several times before it yields. EXPERT (`g.skill.expert`) additionally shuffles who/where with `rng`, and removes slack. A clean, unseen run must be possible in both.

## Checking your work
- `node tools/shot.mjs "lv.html?m=mN_name&cam=x,y,z,yaw,pitch" out.png` eye-level view. `&plan=2.4&span=60&c=20,10&marks=1&nav=1` cutaway plan with markers and walkable cells.
- Look at every room from at least two eye-level positions, and from inside every duct grille, with baked light.
- `npx tsx tools/draw.ts out.png mN_name "x,y,z,yaw,pitch" ...` draws the geometry without a browser, so it needs no place in the browser queue. For one prop: `npx tsx tools/draw.ts out.png 'rail_platform:{"kind":"house"}' "9,4.5,-0.6,50,2"`.
  Use it to find holes, splinters, floating pieces and (`--back`, magenta) faces the wrong way round. It has no light, textures or glass: looks are still judged in the game.
- `node tools/play.mjs mN_name --every 6` runs your `bot` with real physics, AI and gun, prints a log and makes a film strip. The bot must WIN without cheating, on Hard and with `--expert`.
  The bot proves the mission can be finished; also use it to try the lazy plan (run in and shoot) and make sure that fails.
- One headless browser at a time on this machine, one bake at a time (`--workers 2`). Close everything you start. The dev server on 5199 is shared: do not start or stop it.
- Budget: under ~250k triangles in the level, under 1.6 MB for the bake file, nav build under 1 s, 8-15 people.

## How fast a guard becomes certain (Hard, facing you, you standing still; Expert is 1.45x faster)
Measured with `node tools/test-rules.mjs`. Standing / crouched:

| Light on you | 1.5 m | 3 m | 5 m | 7 m |
|---|---|---|---|---|
| 0.93 bright room | 0.2 / 0.5 s | 0.4 / 0.6 s | 0.6 / 0.8 s | 0.7 / 1.1 s |
| 0.35 dim | 0.2 / 0.8 s | 0.9 / 1.6 s | 2.3 / 4.1 s | never |
| 0.13 dark | 0.4 / 2.5 s | 3.6 s / never | never | never |

## To do with the next bake
- Submarine pen: the ropes from the casing (`src/missions/m4/dress.ts`, "moorings") end in the air between the two posts of each bollard. Let them go round one post; both looks.
- Pen, workshop: `dress.ts` lays the same torpedo twice at -15.9, -9.3 (as the load of the trolley and once more 2.5 cm higher). Take out the single `torpedo`; nothing refers to it (searched 24 Dec).
- Embassy, ballroom: the curtains of `sash()` (`m3/kit.ts`, called in `house.ts`) cut through the window sill and the skirting and end in a stair-stepped edge. Hang them in front of the sill (at least 6 cm clear of the wall) and let them end 2 cm above the floor.

## The decisive second

What the player came for must be SEEN. In the second in which a mission is decided:

1. There is light on the thing itself (candle, desk lamp, pen torch, a spot), even where darkness protects the player around it.
2. The gun does not cover it: check with the gun raised and aimed, from every place the guide names, standing and crouching.
3. Within one second something moves or sounds that can only mean this. A miss is as clear as a hit.
4. If it happens out of sight by design (poison, a flood), the place where the player waits shows or lets him hear it: a cry, a light going out, a bell, dogs. The ending shows the result.
5. No cloth, post, rail or shelf stands between. Measure it with rays from eye height over at least two metres of standing room.

Proof: a row of ten pictures, one a second, from a robot run that won.
