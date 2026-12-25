/** Lamp power per mission in the realistic picture only. Where walls throw back as much light as real ones (reflect.ts), rooms fill with more light than in classic; weaker lamps bring dark places back to what the guards were tuned to. The bake works that out for every circuit (tools/hd-bake.ts, `k`); this is a correction on top, if a mission needs one.
 *  Fitted with `node tools/hd-match.mjs <mission> --views 48 --power <x>` until dark ground within 16 m has a median near 1. Classic and the guards never read this. */
export const POWER: Record<string, number> = { m1_checkin: 0.84, m5_castle: 0.9, m10_thirdact: 0.85 };
/** The same for single circuits, as they are named in the baked file ('@ambient' is the sky): direct and bounced light and highlights together. For places a mission needs readable; the guards see by the classic light and never read this.
 *  Not above 3: the file holds steps of eight bits, and in dark places they would show as bands. More than that belongs in a bake. */
export const CIRCUIT: Record<string, Record<string, number>> = {
  // fitted on 25 December 2026 from 26 places against classic: rooms to about its brightness; 'leak' is the stray light in flue, loft and closet. The sky stays as baked: 1.3 made the roof's dark places lighter than hd-match allows
  m3_embassy: { hall1: 1.1, hall2: 1.1, land1: 1.1, land2: 1.1, well: 1.1, study1: 1.4, study2: 1.4, dine1: 1.2, candles: 1.2, visa1: 1.45, boiler1: 1.35, leak: 2 },
};
