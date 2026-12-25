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

All sixty places have been photographed with the realistic light of 780a0e7; no surface is grey or missing. The light belongs to the shape of ceace9d: moving a face or a lamp, or changing a lamp's power or colour, makes both baked lights stale. Free to change without a bake: `real` of a lamp (its direct light only), `CIRCUIT` in `src/core/hd/power.ts` (all light of a circuit, at most 3), `Arch.GAIN` in `src/core/hd/arch.ts` (light in the ducts), `reflect` and `bump` of a surface in `public/hd/materials.json`.

| Group | Where | State |
|---|---|---|
| Joinery, plaster, curtains, doors, stair, columns | `src/missions/m3/house.ts`, `kit.ts`, `dress.ts` | Seen |
| Papers, tiles, ceilings, marble, flags, paintings | `tools/hd-textures/london_hd.py`, `embassy_hd.py` | Seen. A sharper portrait and a flatter study paper wait to be painted |
| Switches, sockets, wires, marks, loft, flue | `src/missions/m3/hdrooms.ts` | Seen |
| Roof, terrace opposite, towers | `src/missions/m3/outside.ts` | Seen; roof still dark at its edges |
| Ducts | `tools/hd-arch/stories.py` | Seen; two bright slits are being closed there |
| Brightness against classic | `power.ts`, `arch.ts` | Rooms fitted. Loft, flue and the duct at the flue stay dark; more needs a bake |

Known and not mended here: dark patches on the stair runner. Points of the light lattice inside the solid stair are dark; `tools/hd-mend.ts` lets them take their neighbours' light.
