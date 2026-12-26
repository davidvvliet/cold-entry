/*
ONE ROUND: paper plan. Metres, +X east, +Z south, Y up. Quay level is 0.

IDEA  You have one round. Everything before it is hands, dark and machinery.
CLOCK The dock is being flooded to float the boat. The water is the clock you can see, the ship's bell is the one you can hear.

LEVELS                         ROOMS
 -5.1 dock floor, outfall, culvert   outfall tunnel  x 1.8..4.2  z -62..-27   start, exit
 -3.6 pump room                      pump room       x -11..-1.8 z -43..-32   first man, first lesson in hands
 -2.5 altar ledges in the dock       dock            x -5.5..5.5 z -27..27    boat on blocks, stern north, bow at the sea gate
  0.0 quay                           culvert         x 6.4..8    z -33..-4    floods; two ports to the dock, stair to the east quay
  2.9 lower catwalks (L1)            workshop        x -22..-12.9 z -20..-8   grinder (noise), welder (flashes), inspection pit (hides bodies)
  5.7 upper catwalks, gantry (L2)    mess            x -21.2..-12.9 z -6..2    vent over the table
  7.6 crane rails, vault springs     divers' store   x -18.4..-12.9 z 4.3..10.6 dark, breathing set, bell push, crawlway to the chapel,
                                                                        and the well: a wet way to the dock once the water is up (about 4:30)
 11.9 crown of the vault             chapel          x -18..-12.9 z 13..19    the icon
                                     torpedo store   x 12.9..19.6 z -25..-11  dark, one torch; a chocked trolley to let roll
                                     duty office     x 12.9..18.2 z -4..3.4   watch bill, where Varga is taken after a scare
                                     plant room      x 12.9..21  z 8..20      cabin heating valve, vault lighting breaker
                                     cable loft      x -18.6..-12.9 z -25..-20.6 y 5.7   safe, looks down the gantry: checkpoint
                                     cabin on stilts x 7.2..11.1 z -7.2..-2.4 y 2.9

VARGA (seconds)      Hard order; Expert shuffles the first three
   0-240  cabin      behind 20 mm glass. Turn up the heating in the plant room and they slide the window open.
 240-480  gantry     from about 290 to 360, over his own boat. Then the mess, under the vent.
 480-660  chapel     about 500 to 585, alone, back to the pen. Then the landing square, under the crane's load, to 660.
 660-720  the brow   at the foot of it for 20 s, under the torpedo. Then he boards. Sails at 720.
 Bell at 240, 480, 660. Reaches his places at about 0 / 273 gantry / 414 mess / 501 chapel / 593 landing / 676 brow; aboard at about 705.
 Horn at 90 200 325 440 512 566 620 685 (Expert 330 560): red lamp turns for 6 s, then 4 s of horn.
 Sorin, his aide, waits outside each place and looks away from him. He goes to look when Varga is late.
 After a scare Varga is kept in the duty office for 75 s (45 Expert), then walked to the brow: the hoist is still there.

WATER over the dock floor   0:00 ankle   2:00 knee   3:00 waist   4:00 you swim   8:00 over the ledges   11:00 near the quay
 Swimming hides all but the head. High water lets you climb out anywhere on the quay, and covers the outfall: you leave by diving into it.

WAYS UP    west: pump room, stair, north quay          vents: corridor grille, loft, over workshop and mess, out on L1 west
           under the hull to the dock stairs (dry until 3:00, swimming after)       culvert to the east quay stair
WAYS OUT   the divers' well, under the hull, the outfall     through the gap in the gantry rail into the dock (from about 9:00 it is deep enough)
           after the crane: the black corner south of the lever, the chapel, the crawlway, the well     or the boat's own escape trunk
WAYS TO DO IT   the round: cabin (window open), gantry, mess vent, chapel (arch, dock stairs, crawlway), landing, brow
                torpedo at the brow   load on the landing square
LIGHT      sodium pools on the quays with dark between; cold white work lamps under the hull until the water takes them (about 4:20); green-white in the
           cabin and rooms; candles in the chapel; blue flashes from the workshop door; red beacon before the horn.
TOOLS      strike the ship's bell yourself: everyone, Varga too, moves on to the next watch early (and Belov comes to see who rang it).
           There is a push for it in the divers' store and one in the cable loft. Do not strike the third: he would walk straight aboard.
           sluice wheel: holds the water back 70 s      breathing set: dive right under, unseen, for as long as you like
           heating valve, vault breaker (45 s of dark until Bruno resets it), steam valve on L1 west, grinder, trolley: each hides one act
           a man killed by a machine is an accident: heads turn, no alarm. A bullet hole is not.
           a bullet past his ear counts as a scare. Expert: some order always puts a horn over the gantry, cabin or chapel stop,
           and the hoist at the brow is there in every order.
GUARD LOOPS  see people.ts: each patrol is 45 to 75 s, no two west-quay men look the same way for a whole loop.
*/
export const F = -5.1, L1 = 2.9, L2 = 5.7, BOAT = -0.6, SPRING = 7.6, CROWN = 11.9;
/** Sill of the divers' well where it opens in the dock wall. */
export const WELL = -2.9;
/** The candle stand behind the Commodore in the chapel, as one sees him from the crawlway: he falls into it. */
export const STAND: [number, number, number] = [-15.68, 0, 16.65];
export const TORP = { x: -7.2, y: 3.5, z: -8 }, LAND = { x: -8.8, z: 11 }, LOAD_TOP = 4.0;
export const BELLS = [240, 480, 660], SAIL = 720;
/** Water surface against the mission clock. */
export const LEVELS: [number, number][] = [[0, -5.0], [60, -4.9], [120, -4.65], [180, -4.15], [240, -3.55], [360, -2.7], [480, -1.9], [600, -1.2], [660, -0.8], [720, -0.62], [9999, -0.62]];
export const waterAt = (t: number) => { let i = 1; while (LEVELS[i][0] < t) i++; const [a, b] = [LEVELS[i - 1], LEVELS[i]], k = Math.max(0, (t - a[0]) / (b[0] - a[0])); return a[1] + (b[1] - a[1]) * k; };
