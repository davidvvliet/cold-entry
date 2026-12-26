# The embassy in the realistic picture

Bar: a photograph of a London embassy in May 1982, a white stucco house in Belgravia built about 1850, kept up by a small country with little money. Sixty places are photographed again after every change (`tools/hd-embassy.json`, `tools/hd-embassy.mjs`), always from the same spot, standing (1.62 m), crouched (1.0 m) and lying in the ways (0.5 m). Looked at first on 24 December 2026 (branch `embassy-hd`, from main eb84733).

Who: **E** embassy surfaces and light, **P** props in Blender, **V** vents and room pieces, **R** renderer.
Weight: 3 = every player sees it for minutes, 2 = on most routes, 1 = on some.

## What gives it away, everywhere
| What | Why no photograph looks like this | Who | Weight |
|---|---|---|---|
| Wallpaper | One toy flower, 50 cm high, in three colours in seven rooms; the same tear every metre | E | 3 |
| Cornices, skirting, dado, picture rails | Square boxes in steps. Real ones are run plaster and moulded deal: ogees, coves, a bead, soft with paint | E | 3 |
| Ceilings of the office rooms | The same brown stain in every second tile | E | 3 |
| Ceilings of the service rooms | Black mould all over. A working house has yellowed distemper, hairline cracks and one stain with a cause | E | 2 |
| Glazed tiles | 10 cm tiles like cushions, dark joints of 4 mm. London kitchens have flat 6 inch tiles, 2 mm joints, crazed glaze | E | 2 |
| Curtains | Boards folded in a zigzag, square ends, pass through sill and skirting | E | 3 |
| Door cases | Square planks round the double doors, no panel mouldings | E | 2 |
| Ways inside the house | Black blotches on flat walls, no sheet, no joints, no dust; the loft black | V, E | 3 |
| Walls | Nothing on them: no switch, no socket, no wire of the telephone, no mark where a chair stood or a hand went | E | 3 |

## Room by room
| Room | What gives it away | Who | Weight |
|---|---|---|---|
| Hall, stair | Marble slabs of 80 cm on the floor; red runner lies in the treads and flickers; no nosings; undersides of the galleries bare; emergency lamps of an American make | E (floor, runner, plaster), P (lamps) | 3 |
| Landing, galleries | Balusters of one lathe shape without base; ceiling panels with open corners | E | 3 |
| Telex room | Walls like new cardboard; stained tiles; hole of the duct without a frame; boards at the windows with no nails and no shadow of dirt; sixty equal folders on the floor | E, P (papers) | 3 |
| Ballroom | Window a flat blue-grey card; curtains; paper; capital and pilasters good; floor even from wall to wall, no way worn by feet; dust sheets like rocks | E, P (sheets) | 3 |
| Study | Ceiling rose of 20 boxes; curtains; floor good; fire good | E | 3 |
| Chancery corridor | Paper; ceiling; linoleum good, no path worn in the middle; hose reel without a hose | E, P | 2 |
| First-floor corridor | Paper; carpet without a worn middle; jib door good | E | 2 |
| Dining room | Ceiling rose; paper; tablecloth stiff | E, P | 2 |
| Pantry, kitchen | Tiles; ceiling; hatch without a frame; military crates in the kitchen; the fire of the range a red scribble | E, P | 2 |
| Boiler room | Painted brick good; lagging of the pipe like camouflage cloth; boiler too clean; no soot, no drips under the valves | P, E | 2 |
| Visa office | Screen of the bank from mission 1; fern of black splinters; stained tiles; no forms, no queue rail | P, E | 2 |
| Bedroom | Paper; rose; carpet good | E | 1 |
| Washroom | Tiles, floor slabs of 80 cm, no pipes to the basin | E, P | 2 |
| Closet, linen room | Good; bulb hangs from nothing in the closet | P | 1 |
| Servants' stair | Good: painted brick. Concrete steps without nosing or worn middle | E | 1 |
| Flue | Brick good; no soot, no thickness at the steps, no iron rungs | E | 3 |
| Ducts, air return | See above | V, E | 3 |
| Loft | Black; no rafters, laths, dust, wires | E | 2 |
| Roof | Lead reads as wet asphalt; tower blocks are bare boxes; puddles with cut edges | E | 3 |
| Street from the windows | Terrace opposite clean and flat: no reveals, no railings in light, no rain on glass | E | 2 |

## Order of work
1. Papers, plaster and joinery (hall, landing, corridors, ballroom, study, dining room, bedroom).
2. The ways: ducts, flue, loft.
3. Office rooms and service rooms: ceilings, tiles, floors, marks of use, switches and wires.
4. Windows: curtains, frames, glass, what stands behind them. Roof.
5. Light and exposure room by room, measured with `tools/hd-match.mjs`.

## State, 25 December 2026

Both lights are being baked from fdc5897e (fingerprint fdb211f3, 805373 samples). Moving a face, a prop or a lamp, or changing a lamp's power or colour, makes them stale. Free to change without a bake:

| What | Where |
|---|---|
| Direct light of one lamp | `real` in `src/missions/m3/lamps.ts` |
| All light of a circuit, at most 3 | `CIRCUIT` in `src/core/hd/power.ts` |
| Width of the wall lamps, which softens their shadows (0.3 here, 0.17 elsewhere) | `WIDTH` in `src/core/hd/power.ts` |
| Light in the ducts | `Arch.GAIN` in `src/core/hd/arch.ts` |
| Relief of a surface | `bump` in `public/hd/materials.json` |
| Brightness of a surface; the baked bounce keeps the old value | `reflect`, `reflectBy` (one mission only) in `public/hd/materials.json` |
| Anything in `b.outer` and `b.outerFlat` | never in the bake |

| Group | Where | State |
|---|---|---|
| Joinery, plaster, curtains, doors, stair, columns | `src/missions/m3/house.ts`, `kit.ts`, `dress.ts` | Seen |
| Papers, tiles, ceilings, marble, flags, paintings | `tools/hd-textures/london_hd.py`, `embassy_hd.py` | Seen. Office paper made duller and roof puddles rounder, not seen yet |
| Bricks at 75 mm a course, plastered cellar ceilings, green dado on the back stair | `src/core/hd/rooms_m3.ts`, `reflect.ts` (`ROOMS`) | Seen with the old light |
| Switches, sockets, wires, marks, loft, flue | `src/core/hd/rooms_m3.ts` | Seen |
| Roof, terrace opposite, towers | `src/missions/m3/outside.ts` | Seen; dark behind the stack |
| Candle stand in the study | `kit.ts` (`m3_stand`) | Not seen; needs the new light |
| Crack under the last step of each flight on the back stair | `house.ts`, `b.outer` | Closed, not seen. Lamp `stair1` probably drew two bright streaks through it |
| New lamps: front door, street, more stray light in loft, flue, closet and larder | `lamps.ts` | Need the new light |

The dark patches on the stair runner were shadows of the right balusters from the wall lamp `hall2`, not holes in the baked light. Wider wall lamps soften them.

Two cells on the back stair (29.29,4.85,7.40 and 29.55,3.50,5.32) were 3 to 4 times as bright as classic. Only lamp `stair2` matters there. Classic is almost black at the wall end of these steps.

## After the bake
hd-match with 48 views, limits kept; the robots again (careful, dark, house on Hard; careful on Normal), because the guards see by the classic light; weight (at most 105 MB); frame time against Thunder's corridor. Then pictures of the places marked "not seen".

## With the next change of the map's shape
Close the crack under the last step of each flight of the back stair in the classic geometry too (about 10 cm between the underside of the flight and the landing); today only the realistic picture has the four fillers in `house.ts`. This needs both bakes.
