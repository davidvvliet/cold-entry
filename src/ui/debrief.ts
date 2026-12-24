import type { Game } from '../game';
/** End-of-mission report and the title it earns. */
export function debrief(g: Game): { title: string; rows: [string, string][] } {
  const s = g.stats, m = Math.floor(s.time / 60), sec = Math.floor(s.time % 60), clean = s.alarms === 0 && s.spotted === 0; const tidy = s.bodies === 0;
  const title = clean && tidy && s.noticed === 0 ? 'GHOST' : clean && tidy ? 'SILENT PROFESSIONAL' : clean ? 'PROFESSIONAL' : s.alarms === 0 ? 'OPERATOR' : s.kills > 14 ? 'BUTCHER' : 'GOT AWAY WITH IT';
  return { title, rows: [['Time', `${m}:${String(sec).padStart(2, '0')}`], ['Rounds fired', String(s.shots)], ['Hits', s.shots ? `${Math.round(s.hits / s.shots * 100)}%` : '-'], ['Killed', String(s.kills)], ['Seen', String(s.spotted)], ['Bodies found', String(s.bodies)], ['Alarms', String(s.alarms)], ['Stoppages cleared', String(s.jams)]] };
}
