# Realistic rooms from a table

`src/core/hd/fitout.ts` builds into every room what the classic picture leaves out: skirting, cornices or ceiling rails, cases round openings, window boards, switches with their conduit, sockets, corner guards, thresholds, cable trays, frames round grilles, and wear at doors, corners and floors.
It reads walls, pillars, doors, windows, lamps and furniture from the level itself, so **the table has no coordinates**. Only the realistic picture changes: no collision, no change to guards, sound, the classic picture or the light bake.

## How a mission gets it

1. Finish `build()` first. Give every room box a `name` (`b.air(..., { name: 'kitchen' })`); a room without a name takes the mission's style.
2. Write `src/missions/mN/hdrooms.ts`. One line is enough to begin with:
   ```ts
   import type { RoomTable } from '../../core/hd/fitout';
   export default { style: 'steel' } satisfies RoomTable;
   ```
3. Add the mission to `TABLES` in `src/core/hd/roomtables.ts`.
4. Give rooms that differ their own entry: a style, or a style with single parts changed:
   `rooms: { mess: 'barracks', chapel: { style: 'stone', switch: 'none' }, shaft: 'none' }`
5. `npx tsx tools/hd-arch/fitout-list.mts mN_name` prints what went into which room, with triangles.
6. `PORT=52xx node tools/hd-arch/fitout-sheet.mjs mN_name sheet.png` photographs every room on one sheet. Fix the worst room first. With `--close` it stands 45 cm from a wall and from the foot of a wall in every room, which is the harder test; `--only a,b` takes only these rooms.
7. `npx tsx tools/hd-arch/rooms-check.mts mN_name` must say "unchanged" for the light layout, 0 turned, and "in a doorway: none".
8. What only this mission has goes into `own(k)` in the same file (below).
9. Ducts are a step of their own, because their light is calculated once: `npx tsx tools/hd-arch/export.mts mN_name duct.json`, then `node tools/turn.mjs python3 tools/hd-arch/ducts.py duct.json`, then add the mission to `HAS` in `src/core/hd/arch.ts`. Do it again whenever a duct of the mission is moved, added or left out: the game shows plain walls there otherwise, and only says so in the console. `npx tsx tools/check-ducts.ts` tells for all missions.

A room name that the level does not have, or a style that does not exist, stops the realistic picture with an error that lists the right names. A mission without a table is named in the console.

## Styles

| Style | Foot of the wall | Top | Openings, windows | Switch, socket | Supply | Wear |
|---|---|---|---|---|---|---|
| `barracks` | painted board | – | painted boards | cream rocker 1.5 m, flush | conduit | 0.9 |
| `office` | black plastic strip | – | steel edge, corner guards | cream rocker 1.1 m, flush | in the wall | 0.45 |
| `hall` | marble | small cornice | steel edge | – | in the wall | 0.25 |
| `palace` | high moulded wood | cornice | architrave, moulded sill | brass toggle, round brown | in the wall | 0.3 |
| `stone` | mortar cove | – | – | cast rotary | conduit | 0.8 |
| `steel` | riveted angle | angle | steel edge | cast rotary, sealed | cable tray, conduit | 0.8 |
| `concrete` | mortar cove | – | steel edge | cast rotary, sealed | conduit | 1 |
| `tile` | cove tile of the wall's own kind | – | – | cream rocker | in the wall | 0.35 |
| `train` | aluminium kick plate | angle | steel sill | brass toggle | in the wall | 0.4 |
| `none` | nothing at all | | | | | |

- A ceiling of `ceiling_tile` always gets its rails, whatever the style; only `none` leaves them out.
- A room that has a skirting in the classic picture keeps that one.
- Every part and its values: `interface Parts` in `fitout.ts`, checked by tsc.

## Surfaces, bare walls and steps

- `skins: [{ mat, to?, size?, in?, hung? }]` beside `style` changes a surface in the realistic picture only: `size` is the metres its picture covers (when a pattern is too large), `to` another material, `in` only these rooms, `hung` starts it at the ceiling like wallpaper, `top` starts it at a height of the level and takes pillars and other fixed pieces along (walls with a painted stripe). A material or room that is not there stops with an error.
- Smooth painted walls (partitions, two colours) get notices, old tape and drawing pins by themselves where `wear` is over 0.15.
- `wall: 'shutter'` puts board joints and tie holes on concrete, `'panels'` puts battens and a rail on panelling.
- `round: { x, z, r }` in the table is for a round building whose rooms are square boxes reaching through its wall (Dead Air): nothing is fitted outside the circle, and the flat pieces of the round wall get the room's skirting.
- `crumble()` in src/core/hd/crumble.ts is for walls that are old all over: it cuts a wall's faces along the zero line of a field into two surfaces (lime on brick, or a sound finish with the grey undercoat showing) and lays a broken edge along the line (texture `wall_rims`). No bake: the wall stays where it is. For sound rooms give every bare place a cause and a place of its own (damp at the foot, cases under the handrail, corners, doors), as `WORN` in src/missions/m10/old.ts does; spread by noise alone they read as spilt paint. Cost where it fills the picture: 0.2 to 0.3 ms at 1080p ultra.
- `fall: 0..1` lets plaster come off masonry walls in single pieces (texture `wall_falls`): at corners and along the foot first, then under the ceiling, and a crack here and there. Use it with a whole plaster under it instead of a texture that repeats its holes.
- `nosing: 'steel'` gives every flight of `b.stairs` steel edges, and a handrail where it runs along a wall; `'worn'` rounds the edges.
- `litter: 0..1` drops sheets of paper round desks and leads a cable from sockets to what stands beside them (`office` has 0.5).
- A thing that the mission puts through a wall or a batten is moved for the realistic picture in `src/core/hd/nudge.json`. The same file can show another version or another prop: `{ "d": [x, y, z], "name": "painting", "o": { "i": 3 } }`.
- Flat things that need no collision (a rug, a picture) can be added in `own(k)` with `k.b.prop(...)`. Whatever one could walk into belongs into the mission itself.

## Things of your own

`own(k)` runs after the rooms. `k.room('name')` gives the box, `k.runs(room, y)` the free walls at a height, `k.clear(run, x, y, w, h)` says whether furniture is in the way, `k.fit(room, parts)` fits out one more room, `k.m` draws (`MeshBuilder`), `k.r` is the random generator.
Pieces to draw with are in `rooms.ts` (conduit, junction, clamp, rosette, sheet, fuseBox, mark …) and `joinery.ts` (profiles, architraves, roses, columns).

For grand houses and what lies behind them there is `gala.ts`:

| Piece | What it makes |
|---|---|
| `fields(k, room, { foot, head, wide })` | gilt frames on silk; no joint runs behind a mirror or a picture |
| `doorcase(k, door)` | architrave with frieze and hood round a door |
| `stairCarpet(m, flight, mat, width)` | runner with brass rods and eyes |
| `closedStrings(k, flight, { string, riser, under })` | strings, painted risers and a plastered slab for a flight that is not solid below |
| `brassRail(m, points)` | rail on little posts along a parapet |
| `switchboard`, `buckets`, `ring`, `stencil` | stage switchboard, fire buckets on a board, mooring ring, stencilled words |
| `place(k, room, y, w, h, d, { near, guarded, not })` | a free place on a wall; `guarded` = only over furniture, for things deeper than 4 cm |

`paint: 'enamel_white'` in a room's entry paints skirting and cases, `gild: true` puts a gilt bead on them.
Small parts that come in hundreds go through `MeshBuilder.prototype.lathe.call(m, ...)` and the like: `k.m` refines round shapes, which made this mission three times as heavy.

- Never add or change `faces` or `vols`: the light map's layout comes from them.
- Stay within 4 cm of the wall below 2.2 m; there is no collision. Handrails on stairs (8 cm) are the one exception.
- Whatever comes by the hundred must be cheap: a `screw` has 192 triangles, a rivet (`stud`) 12.
- Use materials that the mission loads already. A new one counts towards its 105 MB.

### House fronts (`src/core/hd/fronts.ts`)

`dressFronts(m, FRONTS)` lays the sheet `front_marks` on plastered fronts: damp foot, streaks under sills and ledges, falls of plaster. While a mission builds a front it writes down where the front is, its glass, doors and shutters (`holes`), its stone (`stone`), sills and ledges; see `front` and `opening` in `missions/m10/canal.ts`. Marks are cut along all of these, and dice are fixed for every front. All marks of a level are one mesh.

Every wall that `outside()` dresses takes part by itself in the realistic picture, if it is of brick, plaster or concrete (`WALLS`, `FALLS` in `src/world/outside/index.ts`). It reads the openings, sills, bands, corners and downpipes of the `House`. Each wall has its own dice: about a third stay clean, `wear` turns the others up or down, a fall is never beside or above its twin. `part.washed(P, x, y, w, l)` hangs a run where you want one and draws it from the same sheet; what you paint with `'lime'` or `'rust'` keeps its place and the rule stays clear of it.
- A wall you built by hand: `weather(b, box, 'nsew', { wear, base, corner, dry })` after the walls and openings exist.
- None of this is part of the baked light. The classic picture keeps its own washes.

### Built steel (`src/core/hd/plating.ts`)

`new Plating(k)` in a table's `own`: `write` puts a stencilled word on the free place nearest to a point, `frames` numbers the frames, `swages` presses ribs into the plates wherever nothing hangs, `overhead` finds a clear line under the ceiling for a `cableLadder` or a `pipe`. Letter first, ribs last: they keep clear of what was written. `steelLeaf(k, door, mat)` gives a door a leaf with dogs, lever and strap hinges; it goes into `b.leaves[id]` and is drawn instead of the classic leaf, in the realistic picture only.

## A drawing without the browser

`KTX=<ktx> python3 tools/hd-arch/peek.py <mission> out.png "x,y,z,yaw,pitch" … [--size 960x540] [--fov 74] [--cols 2]` draws the realistic level with its real shapes, textures, skins and marks in even daylight, in about a minute (the first run lays out the textures and takes longer; `PEEK_CACHE` says where).
- Good for: gaps, faces turned the wrong way, two planes at one height, scale and direction of a texture, where marks lie.
- Not for: light, reflections, people, water, movable things, and repetition of a texture (the game breaks that up, the drawing does not). A picture from the game still comes before a merge.
