/** Lamp power per mission in the realistic picture only. Where walls throw back as much light as real ones (reflect.ts), rooms fill with more light than in classic; weaker lamps bring dark places back to what the guards were tuned to. The bake works that out for every circuit (tools/hd-bake.ts, `k`); this is a correction on top, if a mission needs one.
 *  Fitted with `node tools/hd-match.mjs <mission> --views 48 --power <x>` until dark ground within 16 m has a median near 1. Classic and the guards never read this. */
export const POWER: Record<string, number> = { m1_checkin: 0.84, m5_castle: 0.9, m10_thirdact: 0.85 };
/** The same for single circuits, as they are named in the baked file ('@ambient' is the sky): direct and bounced light and highlights together. For places a mission needs readable; the guards see by the classic light and never read this.
 *  Not above 3: the file holds steps of eight bits, and in dark places they would show as bands. More than that belongs in a bake. */
export const CIRCUIT: Record<string, Record<string, number>> = {
  // fitted on 25 December 2026 from 26 places against classic: rooms to about its brightness
  m3_embassy: { hall1: 1.1, hall2: 1.1, land1: 1.1, land2: 1.1, well: 1.1, study1: 1.4, study2: 1.4, dine1: 1.2, candles: 1.2, visa1: 1.45, boiler1: 1.35 },
  // fitted on 28 December 2026 from four places in the outfall against classic: its caged lamps hang close to the roof of a narrow pipe
  m4_pen: { o0: 0.8, o1: 0.25 },
  // the same day: the banker's lamp of Major Orlov, see BEAM
  m2_thunder: { orlovL: 2 },
  // fitted on 27 December 2026 against classic: the crawls under and over the bay have next to no lamp of their own and were half as bright; the lamp of the galley (circuit deck) hangs a hand's breadth under the ceiling and burnt a white patch into it
  m11_cabin: { '@ambient': 3, deck: 0.4, red0: 1.25, red2: 1.25, red3: 1.25 },
};
/** Times this for the direct light of a circuit alone. A banker's lamp a hand's breadth over the desk burnt a hole into it and left the room black: less in the beam, more in the room. */
export const BEAM: Record<string, Record<string, number>> = { m2_thunder: { orlovL: 0.15 } };
/** How wide the wall lamps of a mission count for shadows, as a radius in metres; 0.17 if left out, the width of two shades. The wall behind a bracket shines as well, so its shadows are softer than those of the shades alone.
 *  Only here, not as `radius` of the lamp: both light bakes read that one. */
export const WIDTH: Record<string, number> = { m3_embassy: 0.3 };
/** Men in snow clothes, for whom a player looks at night: how strongly the light counts that the game itself gives them (materials.ts asWorn); 1 is what all others get. Only where moon or red night lamps are the light: under One Round's lamps they stand out as they are.
 *  Fitted on 27 December 2026 against snow, rock and wall at 10, 25 and 40 m, until the difference to what stands behind them was near that of the classic picture. */
export const SNOWMEN: Record<string, number> = { m5_castle: 4.2, m7_deadair: 7, m11_cabin: 11 };
/** Whom a player has to know from behind, in a place too dark for it: as SNOWMEN, for all of the person and in every mission, by outfit, or `mission:outfit`. The general sits with his back to the door of his box and the lit house in front of him. */
export const KNOWN_BY: Record<string, number> = { general: 6, /* Major Orlov, the target of Thunder: a banker's lamp lights his desk and leaves him a black shape */ 'm2_thunder:officer': 25, /* and its soldiers in the yard, of whom not even the eyes showed at arm's length */ 'm2_thunder:soldier': 15 };
/** Stage light burns whoever stands in it: a face is a mask, black cloth grey, a green tunic white, and the pool on the boards needs that strength. Here the spots of a circuit whose light people take in full only up to that number and beyond that by its power `soft` (glare() in lamps.ts, in the end their colour: hdPeopleMat.ts). Boards and throne keep the whole light. */
export const GLARE: Record<string, { full: Record<string, number>; soft: number }> = { m10_thirdact: { full: { ball: 0.8, aria: 0.32 /* she sings in a dark house, and the picture opens up */ }, soft: 0.25 } };
