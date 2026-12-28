/** The machinery of the stage: curtain, trap, the painted sun on its line, light and noise by the clock of the act. */
import { greatCurtain, woven } from './velvet';
import * as THREE from 'three';
import type { Game } from '../../game';
import type { V3 } from '../../core/mesh';
import { MeshBuilder } from '../../core/mesh';
import { toDynamic } from '../../core/toMesh';
import { piece } from '../../core/piece';
import { dynBox, type DynBox } from '../../world/physics';
import { CUE, F, GLASSES, S, TRAP, U } from './plan';
import { X } from './kit';

export class Stagecraft {
  /** curtain: 0 down, 1 up */ up = 0; /** trap: 0 stage level, 1 all the way down */ low = 0; private cloth: THREE.Group; private cbox: DynBox; private table: THREE.Group; private throne: THREE.Group; private tbox: DynBox; private sun: THREE.Group; /** the flyman's opera glasses, hanging on their cord at the rail of the west gallery */ glasses: THREE.Group; fallT = -1; thunder = -9;
  constructor(public g: Game) {
    const L = g.level, make = (fn: (b: MeshBuilder) => void, at: V3, light: V3) => { const b = new MeshBuilder(); fn(b); const o = toDynamic(b, fn); o.position.set(...at); L.scene.add(o); o.updateMatrixWorld(true); L.lightObj(o, new THREE.Vector3(...light)); return o; };
    const box = (half: V3, surface: 'fabric' | 'wood', at: V3, o: Partial<DynBox> = {}) => { const q = dynBox(half, surface, o); this.put(q, at); L.physics.boxes.push(q); return q; };
    this.cloth = make((b) => { if (b.fine) { greatCurtain(b, X.velvet, X.gold, X.drape); return; } const n = 44, w = 10.3, h = 5.95, f = (i: number): V3 => [-w / 2 + w * i / n, 0, Math.sin(i * 1.9) * 0.09 + Math.sin(i * 0.7) * 0.04]; for (let i = 0; i < n; i++) { const p = f(i), q = f(i + 1); for (const [y0, y1, m] of [[0, 0.32, X.gold], [0.32, h, X.velvet]] as const) { b.quad(m, [p[0], y0, p[2]], [q[0], y0, q[2]], [q[0], y1, q[2]], [p[0], y1, p[2]], { tess: 2 }); b.quad(X.drape, [q[0], y0, q[2]], [p[0], y0, p[2]], [p[0], y1, p[2]], [q[0], y1, q[2]], { tess: 3 }); } } }, [0, S, -0.36], [0, 2, 1.5]);
    woven(this.cloth, X.gold);
    this.cbox = box([5.1, 2.95, 0.08], 'fabric', [0, 2.95, -0.36], { bullet: false });
    this.table = make((b) => { b.box(X.boards, [1.46, 0.1, 1.46], [0, -0.05, 0]); for (const s of [-1, 1]) for (const t of [-1, 1]) b.box('castle_beam', [0.1, 0.5, 0.1], [s * 0.6, -0.35, t * 0.6]); }, TRAP, [0, 0.6, -6]); this.tbox = box([0.74, 0.1, 0.74], 'wood', [TRAP[0], S - 0.1, TRAP[2]]);
    this.throne = piece('op_throne'); this.throne.position.set(TRAP[0], S, TRAP[2] - 0.25); L.scene.add(this.throne); this.throne.updateMatrixWorld(true); L.lightObj(this.throne, new THREE.Vector3(0, 1, -5.4)); this.throne.visible = false;
    this.sun = make((b) => { b.cyl(X.gold, 1.15, 1.15, 0.12, [0, 0, 0], { seg: 18, rot: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; b.box(X.gold, [0.16, 0.8, 0.06], [Math.sin(a) * 1.45, Math.cos(a) * 1.45, 0], { rot: [0, 0, -a] }); } b.box('armor_steel', [2.2, 0.12, 0.12], [0, 0, -0.12]); for (const s of [-1, 1]) b.cyl('suit_black', 0.02, 0.02, 5, [s * 0.8, 3.6, -0.1], { seg: 5 }); }, [0, 6.9, -6.2], [0, 4, -5]);
    this.glasses = make((b) => { const k = 'hull_black#spec0.6', o = 'gold_frame'; for (const s of [-1, 1]) { const z = s * 0.031; b.lathe(k, [[0.0215, -0.048], [0.021, -0.012], [0.0165, 0.0], [0.0145, 0.036]], [0, 0, z], { seg: 12, tess: 9 }); for (const [y, r] of [[-0.05, 0.0235], [-0.002, 0.0185], [0.037, 0.0172]]) b.cyl(o, r, r, 0.006, [0, y, z], { seg: 12, tess: 9 }); b.cyl('glass_dark', 0.0205, 0.0205, 0.002, [0, -0.0525, z], { seg: 12, tess: 9 }); } for (const y of [-0.032, 0.018]) b.box(o, [0.007, 0.006, 0.05], [0, y, 0], { tess: 9 }); b.cyl(o, 0.0085, 0.0085, 0.016, [0, -0.006, 0], { seg: 10, tess: 9 }); /* the cord goes from ring to ring, over the rail */ b.tube('castle_wood_b', [[0, 0.037, -0.047], [0.028, 0.16, -0.03], [0.031, 0.29, -0.012], [0, 0.318, 0], [-0.031, 0.29, 0.012], [-0.012, 0.16, 0.03], [0, 0.037, 0.047]], 0.0022, { seg: 4 }); }, GLASSES, [-10.6, F + 1.4, -8.4]);
    this.up = this.wantUp() ? 1 : 0; this.low = g.time > CUE.trap ? 1 : 0; this.place(); g.every(1 / 60, () => this.tick(1 / 60), 0); this.cues();
  }
  private put(q: DynBox, at: V3) { q.m.makeTranslation(...at); q.inv.copy(q.m).invert(); }
  wantUp() { const t = this.g.time; return (t > CUE.dark + 8 && t < CUE.change) || (t > CUE.ball - 6 && t < CUE.curtain) || (t > CUE.curtain + 8 && t < CUE.calls); }
  get open() { return this.up > 0.35; }
  /** The great sun comes down. */
  drop() { this.fallT = this.g.time; }
  private place() {
    const y = this.up * 5.75, d = this.low * (S - U - 0.16); this.cloth.position.y = y; this.cloth.visible = this.up < 0.99; this.cbox.on = this.up < 0.99; this.put(this.cbox, [0, 2.95 + y, -0.36]);
    this.table.position.y = S - d; this.put(this.tbox, [TRAP[0], S - 0.1 - d, TRAP[2]]); this.throne.visible = this.g.time > CUE.check; this.throne.position.y = S - d - 0.09; /* its step sinks into the trap: so a man sits on the cushion and not in it */
  }
  private tick(dt: number) {
    const g = this.g, to = this.wantUp() ? 1 : 0; if (this.up !== to) { if (this.up === 0 || this.up === 1) g.sound('chain_hoist', [6, 5, -0.6], 0.35); this.up += Math.sign(to - this.up) * Math.min(Math.abs(to - this.up), dt / 3.6); }
    if (g.time > CUE.trap && this.low < 1) { if (this.low === 0) g.sound('chain_hoist', [0, -1.5, -6], 0.6); this.low = Math.min(1, this.low + dt / 5.5); }
    if (this.fallT >= 0) { const t = g.time - this.fallT; this.sun.position.y = Math.max(1.35, 6.9 - 4.9 * t * t); this.sun.rotation.x = Math.min(0.5, t * 0.4); }
    this.place(); this.rider();
  }
  /** Whoever sits on the throne goes down with it. */
  private rider() {
    const n = this.g.get('sarkany'); if (!n || this.low <= 0 || Math.hypot(n.pos.x - TRAP[0], n.pos.z - TRAP[2]) > 0.9) return; const y = this.table.position.y; if (Math.abs(n.pos.y - y) > 1.2) return;
    if (this.low < 1) { if (n.alive) n.frozen = true; n.pos.y = n.prev.y = y; } else if (n.frozen && n.alive) n.frozen = false;
  }
  // ---- light and noise -------------------------------------------------------------------------------------------
  private was = new Map<string, boolean>();
  /** Which lights burn at this moment. */
  private lights() {
    const t = this.g.time, dark = t >= CUE.black && t < CUE.aria, on = (id: string, yes: boolean) => { if (this.was.get(id) !== yes) { this.was.set(id, yes); this.g.level.setLight(id, yes); } };
    on('house', t < CUE.dark || t > CUE.calls); on('work', t < CUE.dark + 6 || (t >= CUE.change && t < CUE.ball - 6) || t > CUE.calls); on('storm', t >= CUE.dark + 6 && t < CUE.black); on('aria', t >= CUE.aria && t < CUE.change); on('ball', t >= CUE.ball - 6 && t < CUE.calls); on('foot', this.wantUp() && !dark); on('pit', !dark);
  }
  private cues() {
    const g = this.g, at = (t: number, fn: () => void) => { if (t > g.time) g.after(t - g.time, fn); }; g.every(0.25, () => this.lights(), 0);
    for (const t of CUE.thunder) { at(t - 1.1, () => g.sound('thunder_far', [8, 6, -8], 0.7)); at(t, () => { this.thunder = g.time; g.sound('thunder_near', [6, 5, -7], 1, { ref: 9, occlude: false }); }); }
    for (const t of [CUE.applause, CUE.shot + 1.2, CUE.curtain + 8, CUE.curtain + 16, CUE.curtain + 25, CUE.curtain + 34]) at(t, () => { if (!g.alarmed) g.sound('crowd_applause', [0, 3, 9], 1, { ref: 10 }); });
    for (const [t, n] of [[88, 1], [118, 2], [138, 3]] as const) at(t, () => { for (let i = 0; i < n; i++) g.after(i * 0.9, () => g.sound('bell_church', [0, 4.6, 24], 0.25, { ref: 8 })); });
    g.masking = (p) => { const t = g.time, near = p.z < 20 && p.x > -12.2 && p.x < 12.2; if (near && t >= this.thunder - 0.2 && t - this.thunder < 2.3) return 1; if (near && t > CUE.applause && t < CUE.change) return 0.7; if (near && t > CUE.dark && t < CUE.calls && !(t > CUE.black && t < CUE.aria)) return 0.45; return p.y > F - 1 ? 0.3 : 0.2; };
  }
}
