import * as THREE from 'three';
import { G, MAX_SPOTS, MAX_CASTS } from './psmaterial';
import type { PictureMode, RealView } from './mode';

export type Look = 'ps1' | 'ps2' | 'crisp';
export const LOOKS: Record<Look, { height: number; bits: number; snap: number; affine: number; dither: number }> = {
  ps1: { height: 240, bits: 31, snap: 1, affine: 0.6, dither: 1 },
  ps2: { height: 360, bits: 40, snap: 1, affine: 0.18, dither: 0.9 },
  crisp: { height: 540, bits: 72, snap: 0, affine: 0, dither: 0.7 },
};

export interface Grade { sat: number; contrast: number; tint: [number, number, number]; lift: [number, number, number]; vignette: number; grain: number; gamma: number }
export const defaultGrade = (): Grade => ({ sat: 0.82, contrast: 1.08, tint: [1, 1, 1], lift: [0, 0, 0], vignette: 0.35, grain: 0.035, gamma: 1 });

export class Pipeline {
  /** How much the air itself shows light in the realistic picture: 0 dry room, 0.3 snow or rain, 1 thick smoke. Set per mission. */
  air = 0;
  renderer: THREE.WebGLRenderer;
  rt: THREE.WebGLRenderTarget;
  look: Look = 'ps2';
  grade = defaultGrade();
  /** 1 clear .. 0 black */ fade = 1;
  /** 0..1 red-dark edge when hurt */ hurt = 0;
  /** 0..1 whole-screen soft darkening (death, near miss) */ dim = 0;
  brightness = 1;
  mode: PictureMode = 'classic'; real: RealView | null = null; /** short fade while the picture changes, on top of `fade` */ modeFade = 1;
  /** who throws a shadow and from which lamp, as last given to `setCast` */ casts: ({ lamp: THREE.Vector3; power: number; center: THREE.Vector3; radius: number; obj: THREE.Object3D } | null)[] = Array(MAX_CASTS).fill(null);
  width = 640; height = 360;
  private post: THREE.ShaderMaterial; private quad: THREE.Mesh; private qs = new THREE.Scene(); private qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private shadowRT: THREE.WebGLRenderTarget[] = []; private shadowCam = new THREE.PerspectiveCamera(50, 1, 0.2, 24);
  private castRT: THREE.WebGLRenderTarget[] = []; private castCam = new THREE.PerspectiveCamera(40, 1, 0.05, 40); private castScene = new THREE.Scene();
  private depthMat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });

  constructor(canvas: HTMLCanvasElement) {
    THREE.ColorManagement.enabled = false;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false, depth: false });
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.renderer.autoClear = false;
    this.renderer.setPixelRatio(1);
    this.rt = new THREE.WebGLRenderTarget(16, 16, { magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, depthBuffer: true, stencilBuffer: false });
    for (let i = 0; i < MAX_SPOTS; i++) {
      const s = new THREE.WebGLRenderTarget(256, 256, { magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter });
      s.depthTexture = new THREE.DepthTexture(256, 256, THREE.UnsignedIntType);
      this.shadowRT.push(s);
    }
    for (let i = 0; i < MAX_CASTS; i++) { const px = i ? 192 : 384 /* the player's own falls right before his eyes */, s = new THREE.WebGLRenderTarget(px, px, { magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter }); s.depthTexture = new THREE.DepthTexture(px, px, THREE.UnsignedIntType); this.castRT.push(s); }
    G.uCastMap0.value = this.castRT[0].depthTexture; G.uCastMap1.value = this.castRT[1].depthTexture; G.uCastMap2.value = this.castRT[2].depthTexture; this.castScene.matrixWorldAutoUpdate = false;
    G.uSpotMap0.value = this.shadowRT[0].depthTexture; G.uSpotMap1.value = this.shadowRT[1].depthTexture; G.uSpotMap2.value = this.shadowRT[2].depthTexture;
    this.post = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: {
        t: { value: this.rt.texture }, res: { value: new THREE.Vector2() }, bits: { value: 40 }, dith: { value: 1 }, sat: { value: 1 }, con: { value: 1 }, tint: { value: new THREE.Vector3(1, 1, 1) },
        lift: { value: new THREE.Vector3() }, vig: { value: 0.3 }, grain: { value: 0.03 }, time: { value: 0 }, fade: { value: 1 }, hurt: { value: 0 }, dim: { value: 0 }, gam: { value: 1 },
      },
      vertexShader: `varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
      fragmentShader: `
        varying vec2 v; uniform sampler2D t; uniform vec2 res; uniform float bits,dith,sat,con,vig,grain,time,fade,hurt,dim,gam; uniform vec3 tint,lift;
        float b2(vec2 a){ a = floor(a); return fract(a.x/2. + a.y*a.y*.75); }
        float b4(vec2 a){ return b2(.5*a)*.25 + b2(a); }
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + time) * 43758.5453); }
        void main(){
          vec2 px = floor(v * res); vec3 c = texture2D(t, (px + .5) / res).rgb;
          float l = dot(c, vec3(.3,.59,.11));
          c = mix(vec3(l), c, sat); c = pow(max(c, 0.), vec3(gam)); c = (c - .35) * con + .35; c = c * tint + lift;
          vec2 q = v - .5; float r = dot(q, q);
          c *= 1. - vig * smoothstep(.12, .62, r * 1.3);
          c = mix(c, vec3(l * .5, l * .06, l * .04), hurt * smoothstep(.03, .42, r));
          c *= 1. - dim;
          c += (h(px) - .5) * grain * (.4 + l);
          c *= fade;
          c = floor(c * bits + mix(.5, b4(px) + 1./32., dith)) / bits;
          gl_FragColor = vec4(c, 1.);
        }`,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.post); this.quad.frustumCulled = false;
    this.qs.add(this.quad);
    this.resize();
  }

  resize(w = innerWidth, h = innerHeight) {
    const L = LOOKS[this.look], dpr = Math.min(devicePixelRatio || 1, 2);
    this.renderer.setSize(Math.max(1, Math.floor(w * dpr)), Math.max(1, Math.floor(h * dpr)), false);
    this.height = L.height; this.width = Math.max(1, Math.round(L.height * w / Math.max(1, h)));
    this.rt.setSize(this.width, this.height);
    this.post.uniforms.res.value.set(this.width, this.height);
    G.uSnap.value.set(L.snap ? this.width : 0, L.snap ? this.height : 0);
    G.uAffine.value = L.affine; G.uSnapWorld.value = this.look === 'ps1' ? 1 : 0;
    this.real?.resize(w, h, dpr);
  }
  /** Which picture is on screen. Use ModeSwitch, which loads and fades. */
  setMode(m: PictureMode) { if (m === 'real' && !this.real) return; this.mode = m; if (m === 'classic') this.show('classic'); }
  /** What is really on screen: in realistic mode, scenes without a realistic version (menu, a mission still loading or not baked) are still drawn the classic way. */
  drawn: PictureMode = 'classic';
  private show(m: PictureMode) { if (m === 'classic' && this.drawn === 'real') this.real?.hidden(); this.drawn = m; if (this.real) { const d = m === 'real' ? 'block' : 'none', s = this.real.canvas.style; if (s.display !== d) s.display = d; } }

  /** Aim shadowed torch `i`. Pass null to switch it off. */
  setSpot(i: number, s: { pos: THREE.Vector3; dir: THREE.Vector3; color: THREE.Color; angle: number; range: number; /** throws no shadow in the classic picture: for a lamp that meets curved ground at a flat angle */ bare?: boolean } | null, scene?: THREE.Scene) {
    if (!s) { G.uSpotCol.value[i].setRGB(0, 0, 0); return; }
    G.uSpotPos.value[i].copy(s.pos); G.uSpotDir.value[i].copy(s.dir).normalize(); G.uSpotCol.value[i].copy(s.color);
    G.uSpotCone.value[i].set(Math.cos(s.angle), Math.cos(s.angle * 0.55), s.range);
    if (!scene || this.drawn === 'real') return;
    const c = this.shadowCam; c.fov = s.angle * 2 * 57.3 + 4; c.far = s.range; c.position.copy(s.pos);
    c.up.set(0, Math.abs(s.dir.y) > 0.95 ? 0 : 1, Math.abs(s.dir.y) > 0.95 ? 1 : 0);
    c.lookAt(s.pos.x + s.dir.x, s.pos.y + s.dir.y, s.pos.z + s.dir.z); c.updateProjectionMatrix(); c.updateMatrixWorld();
    G.uSpotMat.value[i].multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    const r = this.renderer, om = scene.overrideMaterial;
    scene.overrideMaterial = this.depthMat; c.layers.set(0);
    r.setRenderTarget(this.shadowRT[i]); r.clear(true, true, false); if (!s.bare) r.render(scene, c);
    scene.overrideMaterial = om; r.setRenderTarget(null);
  }

  /** Shadow of one person thrown by one lamp. `obj` is drawn alone, from the lamp, into a small depth map. */
  setCast(i: number, s: { lamp: THREE.Vector3; power: number; center: THREE.Vector3; radius: number; obj: THREE.Object3D } | null) {
    this.casts[i] = s; if (!s) { G.uCastPow.value[i].x = 0; return; } if (this.drawn === 'real') return;
    const c = this.castCam, d = s.lamp.distanceTo(s.center); c.position.copy(s.lamp); c.fov = Math.min(150, Math.max(12, 2 * Math.atan(s.radius / Math.max(0.3, d)) * 57.3)); c.near = Math.max(0.05, d - s.radius * 1.4); c.far = 45;
    const steep = Math.abs(s.center.y - s.lamp.y) / Math.max(d, 0.01) > 0.95; c.up.set(steep ? 1 : 0, steep ? 0 : 1, 0); c.lookAt(s.center); c.updateProjectionMatrix(); c.updateMatrixWorld();
    G.uCastPos.value[i].copy(s.lamp); G.uCastPow.value[i].set(s.power, 40); G.uCastMat.value[i].multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    const r = this.renderer, parent = s.obj.parent, vis = s.obj.visible; s.obj.visible = true; s.obj.updateMatrixWorld(true); this.castScene.children = [s.obj]; this.castScene.overrideMaterial = this.depthMat;
    r.setRenderTarget(this.castRT[i]); r.clear(true, true, false); r.render(this.castScene, c); r.setRenderTarget(null); this.castScene.children = []; s.obj.parent = parent; s.obj.visible = vis;
  }

  render(world: THREE.Scene, cam: THREE.Camera, view?: THREE.Scene, viewCam?: THREE.Camera) {
    if (this.mode === 'real' && this.real?.knows(world)) { this.show('real'); this.real.render(world, cam, view, viewCam); return; } this.show('classic');
    const r = this.renderer, u = this.post.uniforms, L = LOOKS[this.look], g = this.grade;
    r.setRenderTarget(this.rt);
    r.setClearColor(G.uFogColor.value, 1);
    r.clear(true, true, false);
    r.render(world, cam);
    if (view && viewCam) { r.clearDepth(); r.render(view, viewCam); }
    r.setRenderTarget(null);
    u.bits.value = L.bits; u.dith.value = L.dither; u.sat.value = g.sat; u.con.value = g.contrast; u.tint.value.set(...g.tint).multiplyScalar(this.brightness);
    u.lift.value.set(...g.lift); u.vig.value = g.vignette; u.grain.value = g.grain; u.time.value = (performance.now() * 0.001) % 97; u.gam.value = g.gamma;
    u.fade.value = this.fade * this.modeFade; u.hurt.value = this.hurt; u.dim.value = this.dim;
    r.render(this.qs, this.qc);
  }
}
