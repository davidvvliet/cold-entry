/** How much light a surface throws back in the realistic mode, as a share (`reflect` in public/hd/materials.json). Used by the picture (materials.ts) and by its light bake (tools/hd-bake-worker.ts), which must agree. Undefined = as bright as the classic picture. */
export function reflectOf(table: Record<string, { reflect?: number; reflectBy?: Record<string, number> }>, name: string, mission: string): number | undefined {
  if (mission === 'm2_thunder') return undefined;                               // its light was baked and judged with the classic tones; its green and cream stay
  if (mission === 'm4_pen' && name === 'military_wall_two_tone') return 0.35;   // cleaner paint than in Thunder
  if (mission === 'm10_thirdact' && name === 'coach_tiles') return undefined;   // chimneys and roofs by the canal: its light was baked with the classic tone, the brighter value is for the train's kitchen
  if (mission === 'm10_thirdact' && name === 'suit_black') return 0.008;        // the black legs and borders of the stage: serge that is made to swallow light
  return table[name]?.reflectBy?.[mission] ?? table[name]?.reflect;
}
/** Walls painted differently in one room than the classic name says: the mean over the room, for the bake only. Mission, room, classic name. */
export const ROOMS: Record<string, Record<string, Record<string, number>>> = { m3_embassy: { backstair: { brick_painted: 0.33 } } }; // a third is dark gloss (rooms_m3.ts, dado)
