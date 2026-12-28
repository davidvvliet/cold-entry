import type { Game } from '../game';

/** The titles of the last page, from the worst to the best. A saved one is only replaced by a better one. */
export const TITLES = ['BUTCHER', 'GOT AWAY WITH IT', 'BLOODBATH', 'OPERATOR', 'PROFESSIONAL', 'SILENT PROFESSIONAL', 'GHOST'];
export const better = (now: string, was?: string): boolean => !was || TITLES.indexOf(now) > TITLES.indexOf(was);

const WORD = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
/** What the night looked like from outside, measured by what the mission asked for (`info.marked`). */
export interface Night { /** dead whom the order did not name */ extra: number; /** armed men there */ men: number; alarms: number; /** Normal: times they called each other and searched, where the other levels have the alarm */ searches: number; /** men who saw him, and how many of them can still tell */ seen: number; tell: number; /** found, of men whom the order did not name: the one who was to die may be found */ bodies: number; noticed: number }
export function night(g: Game): Night {
  const s = g.stats, all = g.mission.info.marked === 'all', named = Array.isArray(g.mission.info.marked) ? g.mission.info.marked : [], who = s.seen.map((id) => g.get(id)!).filter(Boolean);
  return { extra: g.npcs.filter((n) => n.dead && !named.includes(n.id) && !(all && n.hostile)).length, men: g.npcs.filter((n) => n.hostile).length, alarms: s.alarms, searches: (g.vars.searches as number | undefined) ?? 0, seen: who.length, tell: who.filter((n) => n.alive).length, bodies: s.astray, noticed: s.noticed };
}
/** `all`: the order was to deal with every one of them. Then only a man who saw him and lives counts as a witness. */
export function title(q: Night, all: boolean): string {
  const many = q.extra >= 4 && q.extra > q.men / 2, seen = all ? q.tell : q.seen; if (q.alarms) return many ? 'BUTCHER' : 'GOT AWAY WITH IT'; if (many) return 'BLOODBATH';
  if (seen || q.bodies || q.searches || q.extra > 2) return 'OPERATOR'; return q.extra ? 'PROFESSIONAL' : q.noticed || q.seen ? 'SILENT PROFESSIONAL' : 'GHOST';
}
/** End-of-mission report and the title it earns. */
export function debrief(g: Game): { title: string; rows: [string, string][]; advice: string | null } {
  const s = g.stats, m = Math.floor(s.time / 60), sec = Math.floor(s.time % 60), all = g.mission.info.marked === 'all', q = night(g), t = title(q, all), dead = q.seen - q.tell, n = (k: number, one: string, more: string) => `${k} ${k === 1 ? one : more}`;
  const rows: [string, string][] = [['Time', `${m}:${String(sec).padStart(2, '0')}`], ['Rounds fired', s.shots ? `${s.shots}, ${Math.round(s.hits / s.shots * 100)}% hit` : '0'], ['Killed', !s.kills || all ? String(s.kills) : !q.extra ? `${s.kills}, as ordered` : q.extra >= s.kills ? `${s.kills}, not in the order` : `${s.kills}, ${q.extra} not in the order`],
    ['Seen by', !q.seen ? 'nobody' : n(q.seen, 'man', 'men') + (!dead ? '' : q.seen === 1 ? ', who is dead' : q.tell ? `, ${dead} of them dead` : q.seen === 2 ? ', both dead' : ', all of them dead')]];
  if (s.fired) rows.push(['Shots at you', `${s.fired}, ${s.struck} hit`]); rows.push(['Bodies found', String(s.bodies)], ['Alarms', q.searches ? `${s.alarms || 'none'}, ${q.searches === 1 ? 'one search' : `${q.searches} searches`}` : String(s.alarms)]); if (s.jams) rows.push(['Stoppages cleared', String(s.jams)]);
  const way = g.mission.info.cleaner, advice = TITLES.indexOf(t) >= TITLES.indexOf('SILENT PROFESSIONAL') ? null : q.extra > (g.mission.info.spare ?? 0) && way ? `${WORD[q.extra] ?? q.extra} ${s.kills === q.extra ? (q.extra === 1 ? 'dead man' : 'dead men') : q.extra === 1 ? 'man died whom the order did not name' : 'men died whom the order did not name'}. ${way}` : null;
  return { title: t, rows, advice };
}
