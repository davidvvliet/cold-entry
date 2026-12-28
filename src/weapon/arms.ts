import { Rng } from '../core/rng';
import * as THREE from 'three';
import type { Game } from '../game';
import type { Npc } from '../actors/npc';
import { GUN, gunKey, gunMesh, type GunName } from './guns';
import { WORK, type GunLoad, type LongGun } from './longgun';
import { longGun } from './tubegun';
import { known } from './longHolds';
import { materialFromKey, setProbe, type Probe, type PsMaterial } from '../core/psmaterial';

/** The guards' weapons once their owners have no more use for them: what lies where, what is left in it, and the one the player carries. */
const V = THREE.Vector3, Q = THREE.Quaternion;
/** A gun lying on its own on the floor, or still with the man who carried it. */
export class LooseGun {
  mesh: THREE.Mesh | null = null; mat: PsMaterial | null = null; tick = 0;
  constructor(public load: GunLoad, public pos: THREE.Vector3, public q: THREE.Quaternion, /** he lies beside it, or wears it */ public man: Npc | null = null) {}
  get name() { return WORK[this.load.name].name; }
}
type Kept = { load: GunLoad; state: unknown } | null;
export interface ArmsSave { long: Kept; /** his shotgun on his back; missing in saves from before he had one */ back?: Kept; /** the slow first look at it is behind him */ shown?: boolean; floor: { load: GunLoad; pos: number[]; q: number[] }[]; men: Record<string, { fired: number; taken: boolean }> }

const bore = new V(), grip = new V(), tip = new V(), u = new V(), w = new V(), p = new V(), q = new Q(), at = new V();

export class Arms {
  /** the captured gun, on its sling or in the hands */ long: LongGun | null = null; floor: LooseGun[] = [];
  /** his own shotgun, on its sling behind him while the hands and the other sling hold something else; null while it is `long`, or lies somewhere */ back: LongGun | null = null;
  /** it was not ready to fire when he picked it up: he works the bolt as soon as it is in his hands */ cock = false;
  private men = new Map<Npc, LooseGun>();
  constructor(private g: Game) {}

  /** Five in the tube, one in the chamber, six in the pocket; where he sets out with a single round for the pistol there is a single one for this too. */
  kit() { const one = !this.g.mission.info.pistol.mags.length; this.back = this.make({ name: 'ferrant', mag: one ? 0 : 5, spare: one ? [] : [6], chambered: true }); this.long = null; }
  /** The shotgun draws its chances from a row of its own: he has it in every mission, and the shared one must run on as if he had not. */
  private make(l: GunLoad) { return l.name === 'ferrant' ? longGun(l, 0 /* clean, his own, and looked after */, new Rng(0x0417)) : longGun(l, (this.g.mission.info.pistol.jams || 0.5) * this.g.skill.jams); }
  /** His shotgun, wherever on him it is. */
  get shotgun(): LongGun | null { return this.long?.name === 'ferrant' ? this.long : this.back; }
  /** A gun he took from somebody. */
  get captured(): LongGun | null { return this.long && this.long.name !== 'ferrant' ? this.long : null; }
  /** The shotgun comes round from his back; a captured gun is laid down for it. */
  swing(slung: boolean): LongGun | null { if (this.long?.name === 'ferrant' || !this.back) return this.long; if (this.long) this.put(this.long.unload(), !slung); this.long = this.back; this.back = null; this.cock = false; return this.long; }
  /** He lays the long gun he holds at his feet. */
  drop() { if (!this.long) return; this.put(this.long.unload(), true); this.long = null; }

  /** What is left in a dead man's gun, and the one magazine he may still have in his pouch. */
  private loadOf(n: Npc): GunLoad {
    const name = n.weapon as GunName, R = GUN[name].rounds, h = [...n.id].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261) >>> 3, full = R - (h % 3), F = n.fired; let spare = (h >> 4) % 5 < 3 ? [R - ((h >> 7) % 2)] : [], mag = full - F;
    if (mag < 0) { mag = R - ((F - full) % R); spare = []; } const hot = n.readied; if (hot && mag > 0 && WORK[name].bolt === 'closed') mag--; return { name, mag, spare, chambered: hot && (mag > 0 || F > 0) };
  }
  /** Of all the guns within reach, the one he looks at. `than`: what the best other thing scored. `man`: what the dead man under it scored: a gun he does not look straight at has to beat that too, or nobody could drag a man whose rifle fell across him. */
  look(o: THREE.Vector3, d: THREE.Vector3, than: number, man = than): LooseGun | null {
    let best: LooseGun | null = null, bs = than; const g = this.g;
    const test = (l: LooseGun) => {
      const m = GUN[l.load.name].muzzle, L0 = Math.max(0.16, -m[2]); grip.set(0, 0, 0.03).applyQuaternion(l.q).add(l.pos); tip.set(0, m[1] * 0.5, -L0).applyQuaternion(l.q).add(l.pos);
      // nearest the line of sight comes to the gun
      bore.subVectors(tip, grip); const len = bore.length(); bore.divideScalar(len); w.subVectors(grip, o); const b = bore.dot(d), e = 1 - b * b, s = e < 1e-4 ? 0 : (b * w.dot(d) - bore.dot(w)) / e; at.copy(grip).addScaledVector(bore, Math.max(0, Math.min(len, s)));
      w.subVectors(at, o); const L = w.length(), a = w.dot(d); if (L > 2.45 || (a < 0 && L > 0.6)) return; const off = Math.sqrt(Math.max(0, L * L - a * a)); if (off > 0.12 + 0.03 * L) return; const score = 2 - off * 2.5 - L * 0.3 + (off < 0.07 ? 0.25 : 0); // straight at the gun beats the radio on his belt
      if (score <= bs || (off >= 0.07 && score <= man)) return;
      u.copy(at).setY(at.y + 0.1); if (L > 0.5 && !g.level.physics.clear('bullet', o, u) && !g.level.physics.clear('bullet', o, u.addScaledVector(d, -0.14))) return; bs = score; best = l;
    };
    for (const l of this.floor) if (l.mesh?.visible && l.pos.distanceToSquared(o) < 9) test(l);
    for (const n of g.npcs) { if (!n.dead || n.taken || n.hidden || !known(n.weapon) || n.pos.distanceToSquared(o) > 14) continue; const m = n.model.loose; if (!m) continue; let l = this.men.get(n); if (!l) this.men.set(n, (l = new LooseGun(this.loadOf(n), new V(), new Q(), n))); m.updateWorldMatrix(true, false); m.matrixWorld.decompose(l.pos, l.q, p); test(l); }
    return best;
  }

  /** Takes it up. The one he had is left where he stands. Returns the gun that was let go. */
  take(l: LooseGun, slung: boolean): LongGun {
    const g = this.g, load = structuredClone(l.load), mine = load.name === 'ferrant', old = !mine && this.long?.name === 'ferrant' ? null : this.long; if (!mine && this.long?.name === 'ferrant') { this.back = this.long; this.long = null; } if (l.man) { l.man.taken = true; l.man.model.takeGun(); this.men.delete(l.man); } else this.away(l);
    if (old) { const u = old.unload(); if (u.name === load.name) { const all = [...load.spare, ...u.spare].sort((a, b) => b - a); load.spare = all.slice(0, 1); u.spare = all.slice(1, 2); } this.put(u, !slung); }
    this.long = this.make(load); this.cock = !this.long.charged && ((this.long.magIn ?? 0) > 0); return this.long;
  }
  private away(l: LooseGun) { this.floor = this.floor.filter((o) => o !== l); l.mesh?.removeFromParent(); l.mat?.dispose(); this.g.odd = this.g.odd.filter((o) => o.ignore !== l); }

  /** Lays a gun down on its side at his feet, a little ahead, clear of the walls. */
  put(load: GunLoad, later = false) {
    const g = this.g, m = g.player, yaw = m.yaw, s = Math.sin(yaw), c = Math.cos(yaw); p.set(m.pos.x - s * 0.34 + c * 0.16, m.pos.y, m.pos.z - c * 0.34 - s * 0.16); const wall = g.level.physics.ray('move', at.copy(m.pos).setY(m.pos.y + 0.25), u.subVectors(p, m.pos).setY(0).normalize(), 0.7); if (wall) p.copy(m.pos).addScaledVector(u, Math.max(0, wall.t - 0.35));
    const f = g.level.physics.floor(p, 0.4, 1.4) ?? g.level.physics.floor(m.pos, 0.4, 3); q.setFromAxisAngle(u.set(0, 0, 1), Math.PI / 2).premultiply(new Q().setFromAxisAngle(u.set(0, 1, 0), yaw + 0.5));
    const l = this.lay(load, new V(p.x, (f?.y ?? m.pos.y) + 0.024, p.z), q.clone()); if (later && l.mesh) { l.mesh.visible = false; g.after(0.3, () => { if (l.mesh) l.mesh.visible = true; }); } g.oddity(at.copy(l.pos).setY(l.pos.y + 0.1), 8, l); return l;
  }
  private lay(load: GunLoad, pos: THREE.Vector3, turn: THREE.Quaternion) {
    const l = new LooseGun(load, pos, turn); l.mat = materialFromKey(gunKey(load.name), 'dynamic') as PsMaterial; l.mesh = gunMesh(load.name, { mag: load.mag !== null, material: l.mat }); l.mesh.position.copy(pos); l.mesh.quaternion.copy(turn); this.g.level.scene.add(l.mesh); this.floor.push(l); this.g.level.probe(u.copy(pos).setY(pos.y + 0.3), (this.pr ??= { amb: new THREE.Color(), key: new THREE.Color(), dir: new V(), flash: 0 })); setProbe([l.mat], this.pr); return l;
  }
  private pr: Probe | null = null; private fr = 0;
  /** Light on what lies about; lamps go out and come on. */
  draw() { const l = this.floor[this.fr++ % Math.max(12, this.floor.length)]; if (l?.mat && this.pr) setProbe([l.mat], this.g.level.probe(u.copy(l.pos).setY(l.pos.y + 0.3), this.pr)); }

  save(): ArmsSave { const kept = (g: LongGun | null): Kept => g && { load: g.unload(), state: g.save() }; return { long: kept(this.long), back: kept(this.back), shown: this.g.view.shown, floor: this.floor.map((l) => ({ load: l.load, pos: l.pos.toArray(), q: l.q.toArray() })), men: Object.fromEntries(this.g.npcs.map((n) => [n.id, { fired: n.fired, taken: n.taken }])) }; }
  restore(s: ArmsSave | undefined) {
    for (const l of [...this.floor]) this.away(l); this.men.clear(); this.kit(); this.cock = false; if (!s) return; this.g.view.shown = !!s.shown; if (s.back !== undefined) { this.back = s.back && this.make(s.back.load); if (s.back) this.back!.restore(s.back.state); }
    if (s.long) { this.long = longGun(s.long.load, s.long.load.name === 'ferrant' ? 0 : this.g.skill.jams); this.long.restore(s.long.state); this.cock = !this.long.charged && ((this.long.magIn ?? 0) > 0) && !this.long.action; }
    for (const f of s.floor) { const l = this.lay(f.load, new V(...(f.pos as [number, number, number])), new Q(...(f.q as [number, number, number, number]))); this.g.oddity(at.copy(l.pos).setY(l.pos.y + 0.1), 8, l); }
    for (const n of this.g.npcs) { const m = s.men[n.id]; if (!m) continue; n.fired = m.fired; if (m.taken) { n.taken = true; n.model.takeGun(); } }
  }
  dispose() { for (const l of [...this.floor]) this.away(l); this.men.clear(); }
}
