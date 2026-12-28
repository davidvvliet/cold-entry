/**
 * 5. THE WINTER KING. Paper plan.
 *
 * A masked banquet. The men who pay for the king's return do not wish to be known, so every guest wears a mask, and so do both kings:
 * same mask, same sash, same coat. Nobody in the house can say which is which except the valet and the dog. Habits are the only evidence.
 *
 * SECTION (y)                                         PLAN of L1 (north up, 10 m = 6 columns)
 *  27 keep roof, spire 36                                gate (snowmobile)
 *  17 L3 terraces: brazier (N), cable car (S)          chapel |        court (y 8, open)        | wall
 *  12.5 L2 bedchamber+balcony | library | gallery,valet  -----+--long gallery------------+--------
 *   8 L1 robing room | GREAT HALL (to 18.6) | guard room W tower|  GREAT HALL             | E tower (keep)
 *  3.5 L0 cellar | kitchen | boot room; crypt under chapel robing | dais, table, screens    | guard room
 *   0 lake, boathouse, start 52 m south                  balcony (S) rocks+drain      path to postern (S), scaffold (E)
 *
 * WAYS IN   drain: rocks -> cellar. postern: key in the boathouse -> boot room. scaffold: east wall -> valet's window.
 * WAYS UP   King's stair (W, L0-L2), servants' stair (E, L0-L3), west chimney (cellar, robing room, bedchamber),
 *           kitchen chimney (kitchen, hall, passage behind the library shelves, which has squints into the hall and a panel to the gallery),
 *           bone crawl (cellar -> crypt).
 *
 * THE CLOCK  300 s a round. One stroke of the bell at 165 (half hour), four at 15 (hour). Mission starts at 40.
 *             0    30    60    90   120   150   180   210   240   270   300
 *   Aurel     hall seat...(90)|desk 120-135|chapel 166-186|watch 215-240|balcony 246-262|robing 285|hall 296
 *   double    robing(298)|decanter 28-46|balcony 60-72|bed|robing 97|hall seat 108-268|robing 275-298
 *   valet     robing room...............|library|own room...........|bedchamber|robing
 *   steward   hall |cellar rack|hall.....................|cellar rack|hall
 *   The hall must never see an empty chair for long, nor two kings: they change over in the robing room at 97 and 285, both in it at once.
 *
 * TELLS      left hand; will not have a man behind him (turns round at 2.7 m); winds a watch when alone; prays at the half hour;
 *            the hound walks with him. The double coughs and drinks. Expert keeps only two, at random; the diary says which.
 *
 * GUARDS     Lenz: shore path, torch. Brandl: boot room, east lobby, passage. Vogt: hall door, screens. Kessel: long gallery.
 *            Rausch: whole royal floor. Haas: court. Kreis, Ott: terraces, meet at the brazier. Dietz: iron door. Moser: in the crypt.
 *
 * METHODS    chandelier (pawl out of the gallery winch, then a bullet in the chain while he sits under it), wine (dose the '61),
 *            balcony (draw the pins, then a noise behind him), confessional (light the priest's lamp, sit in the priest's box),
 *            pistol (shelf passage to the desk is the clean angle), hands (only when he kneels), crypt (when it has gone wrong).
 *            An accident leaves the house calm. A shot body does not. The wrong man, or any alarm: Aurel goes below with four guards.
 * WAYS OUT   cable car (loud, quick), snowmobile (key in the guard room), the ice (your tracks fill in 150 s).
 *
 * LIGHT      Cold: moon from the south-west on the lake face and through the chapel glass, sky fill. Warm: fire (moving, `flash`), candles,
 *            sconces. Pools with real dark between them: long gallery, stairs, cellar. The hall is bright at the table, black in the vault.
 */
import type { MissionInfo } from '../game';
import { build as castle } from './m5/castle';
import { outsides } from './m5/outside';
import type { LevelBuilder } from '../world/builder';
export { start } from './m5/script';
export { bot } from './m5/bots';
export const info: MissionInfo = {
  id: 'm5_castle', order: 5, marked: ['aurel'], cleaner: 'Only the king was in the order. The way by the drain and the chapel leads past the others.', title: 'THE WINTER KING', place: 'Schloss Eisenruh', date: '19 December 1986, 22:40', line: 'Two kings behind one mask. Only one of them is worth a bullet.',
  brief: [
    'King Aurel has been eleven years in exile. Tonight, in a borrowed castle, he dines with the men who will pay to put him back. If they shake hands on it there will be a war by spring. You are to see that he does not live to sign.',
    'The guests do not want to be recognised, so the banquet is a masked one. Every man and woman at that table wears a mask, and the king wears one too.',
    'That is the difficulty. Aurel keeps a double. They have the same coat, the same sash and the same mask, and they change places during the evening. You cannot go by the face. Nobody can. You can only go by what a man does when he thinks it does not matter.',
    'His valet, Tobias, has dressed both of them for years and keeps a diary. He lives on the second floor of the east tower. The chapel bell strikes the hours, and the king is a man of fixed habits.',
    'If you take the wrong man, the real one will go to ground in the crypt, behind an iron door. If you take the right one, consider how. It is an old house, at a party. Old houses have accidents, and nobody hunts for an accident.',
    'You start on the ice. Fresh snow holds a track and the guard on the shore can read one. Swept stone, ice and rock do not. We were never here.',
    'An old drain comes out among the rocks at the west end of the castle, where mist stands at the wall: it leads into the wine cellar. Afterwards go back over the ice, or take the cable car on the keep terrace.',
  ],
  notes: ['Masked banquet. The king and his double wear the same mask, sash and coat. Watch what they do, not what they wear.', 'If the house wakes, or the wrong man dies, the king goes down to the crypt and bolts the door.', 'Valet: Tobias, east tower, second floor. Keeps a diary.', 'Bell: four strokes on the hour, one on the half.'],
  tip: 'Keep to swept stone, ice and rock. The rocks below the balcony lead to a drain, and the drain into the cellar. When the chapel bell strikes ONCE, the half hour, the real king kneels in the chapel, and the double never does. Hide there before the stroke and take him from behind while he kneels. The dog also goes only with the real one.',
  expertNote: 'the double has learned every habit of the king but two. The routines, the wine and the diary have all been moved.', par: 720,
  fog: { color: '#10151f', near: 26, far: 135, max: 0.92 }, sky: { top: '#0a1120', horizon: '#1b2434', stars: 0.5, moon: [-0.62, 0.62, 0.5], clouds: 0.85 }, weather: 'snow', weatherAmount: 1,
  pistol: { mags: [13, 13], chambered: true, suppressor: 'good', jams: 1 }, cold: 1, start: 'start',
};
export function build(b: LevelBuilder) { castle(b); outsides(b); }
