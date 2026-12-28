/** Missions whose realistic picture is released. The others stay in classic for players; the dev server, and `?allreal` in the address, open them all. tools/publish.sh leaves out the files only they need. */
export const RELEASED: Record<string, string> = { m1_checkin: 'The Check-In', m2_thunder: 'Thunder', m3_embassy: 'Two Seconds', m4_pen: 'One Round', m5_castle: 'The Winter King', m6_express: 'Night Express', m7_deadair: 'Dead Air', m8_highwater: 'High Water', m9_flashpoint: 'Flashpoint', m10_thirdact: 'The Third Act', m11_cabin: 'Cabin Altitude' };
export const released = (id: string) => import.meta.env.DEV || id in RELEASED || new URLSearchParams(location.search).has('allreal');
/** Playable in the realistic picture, but not finished. The player is told so. */
const EARLY = new Set(['m1_checkin', 'm3_embassy', 'm4_pen', 'm5_castle', 'm6_express', 'm7_deadair', 'm8_highwater', 'm9_flashpoint', 'm10_thirdact', 'm11_cabin']);
const names = Object.values(RELEASED), done = Object.keys(RELEASED).filter((k) => !EARLY.has(k)).map((k) => RELEASED[k]);
export const earlyNote = (id: string) => (EARLY.has(id) ? `${RELEASED[id]} in the realistic picture is an early version. It is still being worked on.` : '');
export const EARLY_ALL = `Every mission has it. All but ${done.join(' and ')} are still being worked on.`;
export const NOT_YET = `So far only ${names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] + ' have' : names[0] + ' has'} the realistic picture. This mission stays in classic.`;
