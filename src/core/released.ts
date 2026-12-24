/** Missions whose realistic picture is released. The others stay in classic for players; the dev server, and `?allreal` in the address, open them all. tools/publish.sh leaves out the files only they need. */
export const RELEASED: Record<string, string> = { m2_thunder: 'Thunder' };
export const released = (id: string) => import.meta.env.DEV || id in RELEASED || new URLSearchParams(location.search).has('allreal');
const names = Object.values(RELEASED);
export const NOT_YET = `So far only ${names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] + ' have' : names[0] + ' has'} the realistic picture. This mission stays in classic.`;
