/** What moves in the tail and round it: ramp, net, lever, the fuse, the parachute on its hook; and the mask of the man at the rear door. */
import * as THREE from 'three';
import type { Game } from '../../game';
import { MeshBuilder } from '../../core/mesh';
import { toDynamic } from '../../core/toMesh';
import type { Air } from './air';
import type { Crew } from './crew';
import type { End } from './end';
import { BLEED, CALL, FEED, FUSE, HOOK, LEVER, RAMP, SOCKETS, STATION, STOPCOCK, THIN, WINCH } from './plan';
import { SHUT } from './end';
import { props } from '../../props/index';
import { wear } from './view';

const drawn = (make: (b: MeshBuilder) => void) => { const b = new MeshBuilder(); make(b); return toDynamic(b, make); };
/** A thing from the store by its name: the realistic picture puts the modelled one in its place. */
const piece = (name: string, o: Record<string, unknown> = {}) => { const q = drawn((b) => props[name](b, o)); q.userData.prop = { name, o }; return q; };
export class Gear {
  private plate = drawn((b) => { const l = RAMP.l; b.box('m11_deckplate', [l, 0.08, 4.12], [l / 2, 0, 0], { tess: 0.8 }); for (let x = 0.4; x < l; x += 0.55) b.box('painted_metal_grey_c', [0.09, 0.14, 4.0], [x, -0.1, 0], { tess: 1 }); for (const z of [-1.0, 1.0]) for (let x = 0.3; x < l - 0.2; x += 0.24) b.cyl('hull_black', 0.035, 0.035, 0.3, [x, 0.05, z], { seg: 8, rot: [Math.PI / 2, 0, 0] }); b.box('warning_stripe', [0.22, 0.012, 4.1], [l - 0.16, 0.046, 0], { tess: 9 }); });
  private net = drawn((b) => { for (const y of [0.35, 0.7, 1.05]) b.box('webbing', [0.02, 0.05, 4.16], [0, y, 0], { tess: 2 }); for (let z = -1.8; z < 2; z += 0.45) b.box('webbing', [0.024, 0.78, 0.04], [0, 0.7, z], { tess: 9 }); });
  private lever = drawn((b) => { b.box('painted_metal_yellow', [0.05, 0.26, 0.05], [0, 0.13, 0], { tess: 9 }); b.sphere('hull_black', 0.045, [0, 0.28, 0], { seg: 8, rings: 5 }); });
  private leverBox = drawn((b) => { b.box('painted_metal_grey_c', [0.22, 0.34, 0.1], [0, 0, 0], { tess: 9 }); b.box('warning_stripe', [0.22, 0.05, 0.104], [0, 0.15, 0], { tess: 9 }); });
  /** folded in its pack, with harness and handle: worn it is on his back and gone from here */
  private pack = piece('m11_chute');
  private fuse = drawn((b) => { b.cyl('enamel_white', 0.022, 0.022, 0.07, [0, 0, 0], { seg: 8 }); for (const y of [-0.035, 0.035]) b.cyl('brass#spec0.4', 0.025, 0.025, 0.014, [0, y, 0], { seg: 8 }); });
  /** the drum of the middle door with its cable, plate, crank and pawl; the hand valve of the hold, red like the wheels that let air out */
  private drum = drawn((b) => { b.box('painted_metal_grey_c', [0.34, 0.3, 0.02], [0, 0, 0], { tess: 9 }); b.cyl('gun_steel_worn', 0.07, 0.07, 0.12, [0, 0, 0.08], { seg: 12, rot: [Math.PI / 2, 0, 0] }); for (const z of [0.025, 0.145]) b.cyl('painted_metal_yellow', 0.115, 0.115, 0.014, [0, 0, z], { seg: 16, rot: [Math.PI / 2, 0, 0] }); b.cyl('gun_steel_worn', 0.007, 0.007, 0.42, [-0.075, -0.2, 0.08], { seg: 6 }); b.box('hull_black', [0.03, 0.09, 0.03], [0.12, 0.09, 0.08], { tess: 9 }); });
  private crank = drawn((b) => { b.box('gun_steel_worn', [0.028, 0.2, 0.014], [0, 0.09, 0], { tess: 9 }); b.cyl('hull_black', 0.016, 0.016, 0.1, [0, 0.18, 0.05], { seg: 8, rot: [Math.PI / 2, 0, 0] }); });
  private bleed = drawn((b) => { b.cyl('painted_metal_grey_c', 0.028, 0.028, 0.5, [0, 0, 0], { seg: 8, rot: [0, 0, Math.PI / 2] }); b.cyl('brass#spec0.4', 0.045, 0.045, 0.08, [0, 0, 0.02], { seg: 10, rot: [Math.PI / 2, 0, 0] }); for (const r of [0, Math.PI / 2]) b.box('painted_metal_red', [0.15, 0.024, 0.016], [0, 0, 0.09], { tess: 9, rot: [0, 0, r] }); });
  /** green like the wheels that let air in */ private feed = drawn((b) => { b.cyl('painted_metal_grey_c', 0.028, 0.028, 0.5, [0, 0, 0], { seg: 8, rot: [0, 0, Math.PI / 2] }); b.cyl('brass#spec0.4', 0.045, 0.045, 0.08, [0, 0, 0.02], { seg: 10, rot: [Math.PI / 2, 0, 0] }); for (const r of [0, Math.PI / 2]) b.box('painted_metal_green', [0.15, 0.024, 0.016], [0, 0, 0.09], { tess: 9, rot: [0, 0, r] }); });
  private stop = drawn((b) => { b.cyl('painted_metal_grey_c', 0.022, 0.022, 0.8, [0, 0, 0], { seg: 8, rot: [0, 0, Math.PI / 2] }); b.cyl('brass#spec0.4', 0.04, 0.04, 0.08, [0, 0, -0.02], { seg: 10, rot: [Math.PI / 2, 0, 0] }); });
  private tap = drawn((b) => { b.box('painted_metal_yellow', [0.16, 0.03, 0.016], [0.05, 0, -0.075], { tess: 9 }); });
  /** the call button in the crawl, and the station it rings forward: a grey box, a handset, a lamp */
  private call = drawn((b) => { b.box('rig_yellow', [0.18, 0.18, 0.04], [0, 0, -0.005], { tess: 9 }); b.box('painted_metal_grey_c', [0.14, 0.14, 0.06], [0, 0, 0], { tess: 9 }); b.cyl('painted_metal_red', 0.036, 0.036, 0.034, [0, 0, 0.044], { seg: 12, rot: [Math.PI / 2, 0, 0] }); b.cyl('painted_metal_grey_c', 0.012, 0.012, 0.9, [0, 0.5, -0.01], { seg: 6 }); });
  private station = drawn((b) => { b.box('painted_metal_grey_c', [0.24, 0.32, 0.09], [0, 0, 0], { tess: 9 }); b.box('hull_black', [0.05, 0.2, 0.05], [-0.06, 0, 0.07], { tess: 9 }); for (const y of [-0.09, 0.09]) b.box('hull_black', [0.055, 0.05, 0.07], [-0.06, y, 0.075], { tess: 9 }); b.cyl('painted_metal_yellow', 0.022, 0.022, 0.02, [0.06, 0.09, 0.05], { seg: 10, rot: [Math.PI / 2, 0, 0] }); });
  private mask = piece('m11_mask');
  constructor(private g: Game, private air: Air, private crew: Crew, private end: End) {
    const S = g.level.scene, put = (o: THREE.Group, x: number, y: number, z: number) => { o.position.set(x, y, z); S.add(o); o.updateMatrixWorld(true); /* in a crawl from the middle of it: a metre beside that the light of the bay is mixed in */ g.level.lightObj(o, Math.abs(z) < 0.6 && x > 13 && y > 3.7 ? new THREE.Vector3(x, 4.35, 0) : y < -0.2 ? new THREE.Vector3(x, -0.65, 0) : new THREE.Vector3(x, Math.max(0.6, y), z * 0.6)); };
    put(this.plate, RAMP.x0, 0.02, 0); put(this.net, RAMP.x0 + RAMP.l - 0.12, 0, 0); put(this.leverBox, LEVER[0], LEVER[1], LEVER[2] - 0.03); put(this.lever, LEVER[0], LEVER[1], LEVER[2] - 0.1); put(this.pack, HOOK[0], HOOK[1] + 0.1, HOOK[2]); this.pack.rotation.y = -Math.PI / 2; this.pack.updateMatrixWorld(true); put(this.fuse, FUSE[0], FUSE[1], FUSE[2] - 0.05); put(this.mask, 32, 1, -1.6); put(this.stop, STOPCOCK[0], STOPCOCK[1], STOPCOCK[2] - 0.03); put(this.tap, STOPCOCK[0], STOPCOCK[1], STOPCOCK[2] - 0.03); put(this.call, CALL[0], CALL[1], CALL[2] + 0.035); put(this.station, STATION[0], STATION[1], STATION[2]); put(this.drum, WINCH[0], WINCH[1], WINCH[2]); put(this.crank, WINCH[0], WINCH[1], WINCH[2] + 0.17); put(this.bleed, BLEED[0], BLEED[1], BLEED[2] + 0.03); put(this.feed, FEED[0], FEED[1], FEED[2] + 0.03); g.every(1 / 60, () => this.draw()); this.draw();
  }
  private draw() {
    const g = this.g, c = this.air.c; if (g.silent && !(globalThis as { t1show?: boolean }).t1show) return; const a = (1 - c.ramp) * SHUT; this.plate.visible = c.ramp < 0.995; this.plate.rotation.z = a; this.plate.position.y = -0.045; this.plate.updateMatrixWorld(true); this.net.visible = !c.out || (this.air.dropT >= 0 && this.air.dropT < 1.9); this.net.rotation.z = a; { const l = RAMP.l - 0.12; this.net.position.set(RAMP.x0 + Math.cos(a) * l, Math.sin(a) * l, 0); } this.net.updateMatrixWorld(true);
    this.lever.rotation.x = c.rampDown ? -2.4 : -0.5; this.lever.updateMatrixWorld(true); this.pack.visible = !c.pack; this.fuse.visible = !c.fuse; /* along the pipe: open, across it: shut */ this.tap.rotation.z = c.cocks.d ? 0 : Math.PI / 2; this.tap.updateMatrixWorld(true); { /* it turns with the door, or a little ahead of it under his hand */ this.crank.rotation.z = c.mdT * 9 + this.air.crank * 18; this.crank.updateMatrixWorld(true); }
    const n = this.crew.n.yelin, on = c.aft > THIN - 800 && !n.dead && c.show !== 1; this.mask.visible = on; if (on) { wear(n, this.mask); } void SOCKETS; void this.end;
  }
}
const A = new THREE.Vector3(), B = new THREE.Vector3();
