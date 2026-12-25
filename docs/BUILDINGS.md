# Outsides of buildings from a table

`src/world/outside` dresses the walls and roofs of a house for both pictures at once: plinth, piers, string courses, arches, sills, downpipes, gutters, roof covering, cables, lettering, wear. It reads doors, windows and wall lamps from the level, so they are not listed again. It adds no collision and no light, and the light bake stays valid.

## In eight steps

1. Decide first what the house **was**: year, builder, material, what was changed later. Two houses side by side need two histories. Everything must be able to stand there: arches carry, pipes start at a gutter, chimneys go down to a hearth.
2. Give the solid a name (`b.solid(..., { name: 'hall' })`), or write a `box` into the table.
3. Write `src/missions/mN/outside.ts` (below) and call `outsides(b)` as the **last** line of `build()`: it must see all openings and lamps.
4. Wrap old roofs, gutters and pipes that the new ones replace in `b.hull(() => { ... })`. They keep their collision and their place in the bake but are no longer drawn. Do not delete them, or the light is stale.
5. Add what only this house has: `own` per wall, `crown` on the roof.
6. `npx tsc --noEmit -p .`, then `npx tsx tools/check-bakes.ts mN_name` must say `ok`.
7. Take pictures from 30 m, 5 m and the roof, in both looks: `node tools/hd-shot.mjs mN_name out "x,y,z,yaw,pitch" ... --classic`. Look at them as played as well as brightened.
8. List new lettering in docs/WORDING.md. The words are in `tools/outside/paint.py`.

```ts
import type { LevelBuilder } from '../../world/builder';
import { outside, part, top, type House } from '../../world/outside';
const HOUSES: Record<string, House> = {
  boathouse: {
    name: 'boathouse', lang: 'de', skin: 'brick_c', wear: 0.8, stuff: { stone: 'castle_stone_b' },
    plinth: { h: 0.5, out: 0.08 }, corner: { kind: 'quoin' }, top: { kind: 'corbel' },
    window: { head: 'segment', sill: 'stone' }, door: { head: 'beam', canopy: 2.9 },
    roof: { kind: 'gable', ridge: 'x', rise: 2.2, cover: 'slate', mat: 'roof_slate_b' },
    on: { s: { pipes: [0.4, 9.6], feed: { y: 3, box: 2 } } },
    own: { e: ({ P }) => part.sign(P, 'de', 'house', 3, 2.6, 0.9) },
    crown: (P, k) => top.flue(P, 4, 6, k.y(4, 6), 7),
  },
};
export const outsides = (b: LevelBuilder) => outside(b, HOUSES);
```

## Measuring

On a wall, x runs to the right **as seen from outside**, y up from the foot, z out of the wall. In `own`, `w.x(24)` turns a place in the level (x for n and s, z for e and w) into that x. `crown` uses the level's own metres; `k.y(x, z)` is the height of the roof there.

## The table

Every value is described in `Look`, `House` (`index.ts`) and `RoofSpec` (`roof.ts`); tsc checks them.

| Entry | Choices |
|---|---|
| `corner` | `pier`, `quoin` |
| `top` | `corbel` (brick), `cornice` (render), `board` (timber) |
| `window.head` | `jack`, `segment`, `beam`, `steel`, `frame`, `board`, `none` |
| `roof.kind`, `ends` | `gable`, `shed`, `flat`; ends `gable`, `parapet`, `hip`, `wall` |
| `roof.cover` | `sheet`, `wave`, `seam`, `slate`, `tile`, `felt` |
| `poured`, `boards`, `rustic` | shuttered concrete, battened boards, channelled render |
| `blind`, `fake` | walled-up windows; windows with no room behind them |
| `on: { n: ... }` | the same entries for one side only; `null` leaves one out |

- `part.`: sign, number, gooseneck, extractor, ladder, cage, louvre, fuseBox, cable, insulators, firePoint, anchor, bare, boarded, washed, balcony, doorcase, streetDoor.
- `top.`: stack, flue, ventilator, lantern, dormer, roofLadder.
- `far.tower`: tower blocks and offices one never walks to; `far.neon`: names in glass tubes. See `src/missions/m1/outside.ts`.

## Limits

- Below 2.2 m nothing may stand out more than 12 cm near a route. If it must, give it collision, tell the level's owner and run the robots.
- `part.gooseneck` draws the lamp but gives no light. Add that with `b.light` (`goose()` in `src/missions/m2/build.ts`). A new lamp needs a new bake **and** new robot runs, since it takes away a hiding place.
- In `own`, use `P.fine` for what only the realistic picture needs: screws, single bars.
- Each new material counts towards the mission's 105 MB.
