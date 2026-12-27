import * as THREE from 'three';
import type { Game, Shot } from '../game';
import type { Npc } from './npc';
import { because, place, short } from '../cause';

/**
 * A loud gun is never forgotten. For the missions that call `hunt(g)` in their start():
 * - the first shot without a silencer that two armed people hear: they go in twos, one looks and one covers him, outward from where it fell, 60 / 90 / 120 seconds (Normal, Hard, Expert);
 * - from then on every armed man keeps his weapon ready, looks round more often and is surer sooner (`Npc.ready`), to the end of the mission. Posts and rounds stay as they are;
 * - alarm when they find a dead man, a man missing from his post or a gun on the floor meanwhile, or when a second loud shot is heard within three minutes.
 * Until such a shot falls nothing here runs, and no dice are thrown.
 */
export interface LoudShot { n: number; /** the last one, by the game's clock */ t: number; at: [number, number, number]; until: number }
export interface HuntOptions { /** who may leave his place for it; left out, everybody */ goes?: (n: Npc) => boolean; /** instead of `Game.alarm` */ alarm?: (why: string, at: THREE.Vector3) => void; /** what the player reads after the first shot (Normal and Hard) */ warning?: string; /** what everybody hears of it, on every level */ heard?: () => void }
const LOUD = 20, AGAIN = 180, MOST = 6, v = new THREE.Vector3(), w = new THREE.Vector3();
export function hunt(g: Game, o: HuntOptions = {}) {
  const s = () => g.vars.loud as LoudShot | undefined, armed = () => g.npcs.filter((n) => n.alive && n.hostile && !n.d.passive), len = () => (g.skill.easy ? 60 : g.skill.expert ? 120 : 90), raise = o.alarm ?? ((why, at) => g.alarm(why, at)), ready = () => { for (const n of armed()) n.ready = true; };
  if (s()) g.after(0, ready); /* from a checkpoint */
  g.on('shot', (x) => {
    const shot = x as Shot, at = shot.pos.clone(); if (shot.loud < LOUD || g.done || g.restoring) return; const ears = g.ears.slice(), was = s(), again = !!was && g.time - was.t < AGAIN; if (ears.length < (again ? 1 : 2)) return;
    g.vars.loud = { n: (was?.n ?? 0) + 1, t: g.time, at: at.toArray(), until: g.time + len() } satisfies LoudShot;
    g.after(0.9, () => { // whoever is still alive to tell of it
      const who = ears.filter((n) => n.alive && n.mode !== 'held'); if (!who.length || g.done) return; ready(); if (g.alarmed) return;
      if (again) { raise(`${short(who[0])} heard a second shot${place(g, at)}.`, at); return; } begin(who, at);
    });
  });
  const begin = (who: Npc[], at: THREE.Vector3) => {
    const free = who.filter((n) => !n.frozen && n.mode !== 'alert' && n.mode !== 'flee' && (!o.goes || o.goes(n))).sort((a, b) => a.pos.distanceTo(at) - b.pos.distanceTo(at)).slice(0, MOST), until = s()!.until;
    const all = [...free]; while (free.length) { const a = free.shift()!; free.sort((p, q) => p.pos.distanceTo(a.pos) - q.pos.distanceTo(a.pos)); const b = free.shift() ?? null; a.search({ at: at.clone(), until, len: len(), mate: b, first: true }); b?.search({ at: at.clone(), until, len: len(), mate: a, first: false }); }
    const [a, b] = all.length ? all : who; g.sound('radio_squelch', a.head(new THREE.Vector3()), 0.9); g.after(0.35, () => { if (a.alive) g.say(a, 'guard_notice', 1); }); if (b) g.after(1.7, () => { if (b.alive) g.say(b, 'guard_investigate', 0.9); });
    o.heard?.(); if (!g.skill.expert) g.note(o.warning ?? 'They heard that. They are searching in twos from where the shot fell, and they will not be easy again tonight. A second one brings everybody.');
    const e = g.every(0.5, () => { if (g.alarmed || g.done || g.time >= until) { e.dead = true; return; } for (const n of all) if (n.alive && n.hunt && find(n)) { e.dead = true; return; } });
  };
  /** A gun on the floor, or a post with nobody at it. Dead men he notices as always. */
  const find = (n: Npc): boolean => {
    const eye = n.head(v), sees = (p: THREE.Vector3, r: number) => p.distanceTo(eye) < r && g.level.physics.clear('sight', eye, p);
    for (const l of g.arms.floor) if (sees(w.copy(l.pos).setY(l.pos.y + 0.15), 6)) { n.why = `${short(n)} found a weapon${place(g, l.pos)}`; n.told = false; raise(because(n, 'got to his radio'), l.pos.clone()); return true; }
    for (const q of g.npcs) { if (!q.dead || q.bodyFound || !q.hostile) continue; const post = q.d.route[q.stop % q.d.route.length]; if ((post.wait ?? 0) < 60) continue; /* on his round he may be anywhere */ if (sees(w.copy(g.where(post.p)).setY(g.where(post.p).y + 1.2), 6)) { n.why = `${short(n)} found nobody at the post of ${short(q)}`; n.told = false; raise(because(n, 'got to his radio'), g.where(post.p).clone()); return true; } }
    return false;
  };
}
