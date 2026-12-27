/**
 * The player as a looking-glass shows him, and nothing else does. A man like the others (CharacterModel moves him, HdPeople dresses him), fed from the player's own state: he stands where the player stands,
 * his eyes are the player's eyes, and what he holds is the very gun of the view, drawn once more; his hands go where the hands in view are. He is in no list of the game: no guard sees him, no lamp makes a shadow of him, no ray hits him.
 */
import * as THREE from 'three/webgpu';
import { CharacterModel, type Own, type OwnHand } from '../../actors/characterModel';
import type { HdPeople, Wear } from '../../actors/hdPeople';
import type { Player } from '../../actors/player';
import type { Arms } from '../../weapon/arms';
import { GUN, type GunName } from '../../weapon/guns';
import type { Dress } from '../../weapon/hands';
import type { HdGuns } from '../../weapon/hdGuns';
import type { ViewModel } from '../../weapon/viewmodel';
import { shiftWhole } from './bend';

/** His clothes for each kind of hands and sleeves in view (`Dress`, gun.ts), from garments others wear. In his own kit he goes masked, so nobody has to know his face; under a costume it is always the same man. */
const BLACK = [0.0972, 0.0972, 0.1083, 2], HAIR = [0.1111, 0.0778, 0.0611], WHITE = [2.5556, 2.5, 2.3333, 2];
const CLOTHES: Record<Dress, Wear> = {
  kit: { wear: { suit: ['blouson', 'jeans'], kit: ['gloves', 'boots', 'sling', 'wool'], hired: ['rig', 'beanie'] }, dye: { blouson: [0.12, 0.13, 0.1, 0.8], jeans: [0.09, 0.095, 0.085, 0.8], sling: [0.32, 0.22, 0.15], beanie: [0.3, 0.3, 0.3], wool: [0.58, 0.66, 0.74], rig: [0.5, 0.48, 0.42] } },
  overall: { wear: { suit: ['suit'], kit: ['boots'], works: ['tools'], civil: ['hands'], folk: ['face_m0'], crop: ['crop_m0'] }, dye: { suit: [0.1667, 0.2, 0.2556], crop_m0: HAIR }, heads: true },
  tails: { wear: { coat: ['tailcoat'], civil: ['lapels', 'trews', 'shoes', 'front', 'scollar', 'hands'], tails: ['waistcoat', 'whitebow'], folk: ['face_m0'], crop: ['crop_m0'] }, dye: { tailcoat: BLACK, lapels: BLACK, trews: BLACK, crop_m0: HAIR }, heads: true, hang: ['skirt'] },
  waiter: { wear: { coat: ['jacket'], civil: ['lapels', 'seams', 'front', 'trews', 'shoes', 'scollar', 'bow'], tails: ['wg'], folk: ['face_m0', 'loup_m0'], crop: ['crop_m0'] }, dye: { jacket: WHITE, lapels: WHITE, seams: WHITE, trews: BLACK, crop_m0: HAIR }, heads: true, hang: ['skirt'] },
  cloak: { wear: { coat: ['tailcoat'], kit: ['gloves', 'gaze'], civil: ['lapels', 'trews', 'shoes', 'front', 'scollar'], tails: ['waistcoat', 'whitebow', 'larva', 'tricorn', 'silkhood'], field: ['cape'] }, dye: { tailcoat: BLACK, lapels: BLACK, trews: BLACK, cape: [0.09, 0.09, 0.1, 2] }, heads: true, hang: ['skirt', 'cape'] },
};
/** Whose strap lies as it does on these clothes. In a costume no gun hangs on him: he passes for one of the house, and a glass that showed a shotgun over his tailcoat would make fools of the guards. */ const STRAP: Partial<Record<Dress, string>> = { kit: 'gunman' };
/** his eyes on the resting body */ const EYES = new THREE.Vector3(0, 1.69, -0.13), V = () => new THREE.Vector3(), a = V(), b = V(), c = V(), d = V(), z = V(), ONE = new THREE.Vector3(1, 1, 1), q = new THREE.Quaternion(), inv = new THREE.Matrix4(), m = new THREE.Matrix4();
const ease = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, held = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
interface Man { model: CharacterModel; own: Own; /** when he was last moved, and how far his head is before his feet */ at: number; ahead: number }
/** Where a gun lies on his back, in the space of his group: `i` 0 on the cloth, 1 over the first. When he crouches the muzzle would go through the floor: the gun slides up on him, then it lies flatter. */
export function slung(man: CharacterModel, n: GunName, i: number, p: THREE.Vector3, o: THREE.Quaternion) {
  const j = man.joints, mine = n === 'ferrant', M = GUN[n].muzzle, C = j.O[2], base = mine ? 0.36 : 0.06; for (let k = 0; k <= 16; k++) {
    const t = base + Math.max(0, k - 5) * 0.09, up = Math.min(5, k) * 0.04, f = b.set(Math.sin(t), -Math.cos(t), -0.04).normalize(); // which way the muzzle looks
    a.set(mine ? -0.05 : 0.13, 1.19, mine ? 0.166 : i ? 0.225 : 0.185).addScaledVector(f, -up); c.set(Math.cos(t), Math.sin(t), 0); c.addScaledVector(f, -c.dot(f)).normalize(); o.setFromRotationMatrix(m.makeBasis(d.crossVectors(c, z.copy(f).negate()), c, z)).premultiply(C); // its flat side lies on his back
    p.copy(a).multiply(j.scale).sub(j.rest[2]).applyQuaternion(C).add(j.P[2]); if (d.fromArray(M).applyQuaternion(o).add(p).y > 0.09) return;
  }
}
/** head, hands, feet among his joints */ const ENDS = [4, 8, 13, 17, 21];
const hand = (): OwnHand => ({ k: 0, at: V(), fwd: V(), palm: V(), curl: 0.42, grip: 0 });

export class Self {
  private men = new Map<Dress, Man>(); private of: object | null = null; /** false: for comparisons */ on = true; /** his feet, while he is shown */ feet: THREE.Vector3 | null = null;
  constructor(private people: HdPeople, private guns: HdGuns) {}
  /** guns on his back that are drawn for him alone; the places they have are in these */ private slung = new Map<string, THREE.Mesh>(); private ends = [V(), V(), V(), V(), V()];
  /** seconds in which hands, feet and head must keep still before the picture in the glass is smoothed over many frames again: over a man who moves that leaves ghosts of his arms */ stir = 0;
  /** what to fetch for him besides the guards' guns */ get wants(): GunName[] { return this.men.has('kit') ? ['ferrant'] : []; }
  private man(d: Dress): Man {
    let w = this.men.get(d); if (w) return w; this.people.add('self_' + d, CLOTHES[d], STRAP[d]); const model = new CharacterModel({ outfit: 'office_guard', wear: 'self_' + d, face: 0, seed: 5, build: 1, weapon: 'none' });
    this.men.set(d, (w = { model, own: { low: 0, down: 0, side: 0, tilt: 0, hands: [hand(), hand()], gun: null, strap: null }, at: -1e9, ahead: 0 })); return w;
  }
  /** Another mission. `glasses`: does it have any; `all`: may he change his clothes there. Returns whom to fetch clothes for. */
  begin(level: object, glasses: boolean, vm: ViewModel | undefined, all: boolean): CharacterModel[] {
    if (this.of !== level) { this.of = level; for (const w of this.men.values()) w.model.dispose(); this.men.clear(); } if (!glasses) return [];
    return (all ? (Object.keys(CLOTHES) as Dress[]) : [vm?.clothes ?? 'kit']).map((d) => this.man(d).model);
  }
  /** Everything he may wear and hold, to be drawn once while a mission is made ready. */
  ready(gun: THREE.Object3D[]): THREE.Object3D[] {
    const out = gun.filter((o) => !(o as THREE.SkinnedMesh).isSkinnedMesh); for (const w of this.men.values()) { const p = this.people.dress(w.model); if (!p) continue; if (w.at < 0) { w.model.update(1 / 60, { speed: 0, pose: 'stand', lookYaw: 0, lookPitch: 0, alert: 0.5, aimPitch: 0 }); w.model.group.updateMatrixWorld(true); } p.pick(0); for (const o of p.solid) o.frustumCulled = false; /* else he is left out here: the eye of these pictures looks elsewhere */ out.push(...p.solid); } if (this.men.size) for (const n of this.wants) { const g = this.guns.carry(this.gun(n)); if (g) { g.mesh.frustumCulled = false; out.push(g.mesh); } } return out;
  }
  /** What the glass has to show of him in this frame: himself and what he holds. Empty while the camera is not at his eyes. */
  show(world: THREE.Object3D, vm: ViewModel | undefined, /** what is drawn of the gun in view, hands included */ gun: THREE.Object3D[], eye: THREE.Vector3, now: number): THREE.Object3D[] {
    this.feet = null; const p = world.userData.player as Player | undefined; if (!this.on || !p || p.dead || !vm || p.eye(1, a).distanceToSquared(eye) > 0.16) return []; const w = this.man(vm.clothes), dressed = this.people.dress(w.model); if (!dressed) return [];
    this.feet = p.pos; const things = gun.filter((o) => o.visible && !(o as THREE.SkinnedMesh).isSkinnedMesh && o.matrixWorld.elements[15] === 1 && o.matrixWorld.elements[5] ** 2 + o.matrixWorld.elements[4] ** 2 + o.matrixWorld.elements[6] ** 2 > 1e-6);
    const wait = (now - w.at) / 1000, n = wait > 0.25 ? 40 : 1; w.at = now; for (let i = 0; i < n; i++) this.move(w, p, vm, eye, things.length > 0, n > 1 ? 1 / 30 : Math.max(0.001, wait)); const back = this.onBack(w, vm, world.userData.arms as Arms | undefined, things.length > 0);
    w.model.group.updateMatrixWorld(true); dressed.pick(0); /* always the same finest shape: with another one three.js would prepare him anew, in the middle of the turn towards the glass */ for (const o of dressed.solid) { shiftWhole(o, w.model.group.matrixWorld); o.userData.hdPs = vm.smokeMat; } return [...dressed.solid, ...things, ...back];
  }
  private gun(n: string) { let g = this.slung.get(n); if (!g) { this.slung.set(n, (g = new THREE.Mesh())); g.name = 'gun:' + n; g.matrixAutoUpdate = g.matrixWorldAutoUpdate = false; } return g; }
  /** The long guns he has with him but not in his hands: the shotgun across his back, butt behind the left shoulder, muzzle by the right knee, as it comes round when he draws it; one he took hangs straight down. */
  private onBack(w: Man, vm: ViewModel, arms: Arms | undefined, armed: boolean): THREE.Object3D[] {
    const out: THREE.Object3D[] = [], own = w.own; own.strap = null; if (!arms || !STRAP[vm.clothes]) return out; const names = [arms.back?.name, !arms.long || armed && (vm.weapon === 'long' || /* on its way there, still in his hands */ vm.prepare(arms.long.name).model.root.visible) ? undefined : arms.long.name].filter((n) => !!n) as GunName[];
    names.forEach((n, i) => {
      const g = this.gun(n); slung(w.model, n, i, g.position, g.quaternion); g.matrixWorld.compose(g.position, g.quaternion, ONE).premultiply(w.model.group.matrixWorld);
      const real = this.guns.carry(g); if (!real) return; if (!i) own.strap = { gun: n, position: g.position, quaternion: g.quaternion }; real.mesh.frustumCulled = false; real.pick(0); out.push(real.mesh);
    }); return out;
  }
  private move(w: Man, p: Player, vm: ViewModel, eye: THREE.Vector3, armed: boolean, dt: number) {
    const g = w.model.group, sy = Math.sin(p.yaw), cy = Math.cos(p.yaw), low = ease(p.crouchT), lean = p.lean, own = w.own, side = lean * 0.42, j = w.model.joints;
    // where his eyes were in the last frame, in his own space: the head stays on the player's eyes, whatever hips and back do
    if (w.model.clock > 0) { a.copy(EYES).multiply(j.scale).sub(j.rest[4]).applyQuaternion(j.O[4]).add(j.P[4]); own.down = held(own.down + (a.y + g.position.y - eye.y) * 0.7, 0, 0.8); own.side = held(own.side + (side - a.x) * 0.5, -0.3, 0.3); w.ahead += (a.z - w.ahead) * 0.5; }
    own.low = low; own.tilt = lean * 0.45; g.position.set(eye.x - cy * side - sy * w.ahead, p.pos.y, eye.z + sy * side - cy * w.ahead); g.rotation.y = p.yaw; g.updateMatrixWorld(true);
    // his hands are where the hands in view are, as long as those hold something or reach for something in front of him
    inv.copy(g.matrixWorld).invert(); [vm.left, vm.right].forEach((h, i) => {
      const o = own.hands[i]!, H = h.group; m.multiplyMatrices(inv, H.matrixWorld); a.setFromMatrixPosition(m); q.setFromRotationMatrix(m); b.copy(j.P[i ? 11 : 6]); const on = H.visible && H.position.y > (i ? -0.42 : -0.36) && (armed || H.position.y > -0.2) && a.distanceTo(b) < 0.66;
      o.k += ((on ? 1 : 0) - o.k) * (1 - Math.exp(-dt * 12)); if (!on) return; o.at.copy(a); o.fwd.set(0, 0, -1).applyQuaternion(q); o.palm.set(0, -1, 0).applyQuaternion(q); o.grip = +armed; o.curl = 0.8;
    }); own.gun = armed ? 'p1' : null;
    const f = -(p.vel.x * sy + p.vel.z * cy), s = p.vel.x * cy - p.vel.z * sy, still = p.speed < 0.15;
    w.model.update(dt, { speed: still ? 0 : f, strafe: still ? 0 : s, pose: 'stand', lookYaw: 0, lookPitch: held(p.pitch, -0.9, 0.8), alert: armed ? 0.5 : 0.27 /* with nothing in his hands he stands at ease, not ready to spring (below 0.25 he would look about him): a coat hangs straight on him then */, aimPitch: 0, own });
    this.stir = Math.max(0, this.stir - dt); g.updateMatrixWorld(true); this.ends.forEach((e, i) => { a.copy(j.P[ENDS[i]]).applyMatrix4(g.matrixWorld).sub(eye); if (a.distanceTo(e) > Math.max(0.0008, dt * 0.05)) this.stir = 0.12; e.copy(a); });
  }
}
