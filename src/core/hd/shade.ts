/** WGSL for lamps, shadows, reflections: used by the lighting pass, the air and everything see-through. */
import { T } from './gpu';

export const surfaceLib = T.code(/* wgsl */`
// ---- shadow lookups. Points on the lamp's own shape are used as light positions, so a tube throws a soft shadow along its length and a sharp one across.
fn linz(d: f32, far: f32) -> f32 { return SH_NEAR * far / max(far - d * (far - SH_NEAR), 1e-5); }
fn tap(S: texture_depth_2d_array, layer: i32, q: vec3f, far: f32) -> f32 { let n = f32(textureDimensions(S).x); return linz(textureLoad(S, vec2i(clamp(q.xy, vec2f(0.), vec2f(.9999)) * n), layer, 0), far); }
struct Lamp { pos: vec3f, kind: f32, col: vec3f, range: f32, dir: vec3f, co: f32, u: vec3f, ci: f32, v: vec3f, rad: f32, base: i32, far: f32, mask: i32, fire: f32, d0: vec4f, d1: vec4f };
fn lampOf(F: texture_2d<f32>, i: i32) -> Lamp { let l = LAMPS + i * LAMP_STRIDE; let a = fl(F, l); let b = fl(F, l + 1); let c = fl(F, l + 2); let d = fl(F, l + 3); let e = fr(F, l + 4); /* this one from the texture: with all eight from the buffer the compiler rounds otherwise, and one pixel in a million differs (tools/test-frame.mjs) */ let f = fl(F, l + 5); return Lamp(a.xyz, a.w, b.rgb, b.w, c.xyz, c.w, d.xyz, d.w, e.xyz, e.w, i32(f.x), f.y, i32(f.z), f.w, fl(F, l + 6), fl(F, l + 7)); }
// which picture of the lamp shows this direction, and where in it: xy, depth, number (below 0: none). A narrow spot (bit 64) looks along its own axis, in four pieces, instead of along the six axes of the world; its u and v are then the width and height of that view: Own in lamps.ts
fn viewOf(l: ptr<function, Lamp>, d: vec3f) -> vec4f {
  if (((*l).mask & 64) == 0) { let f = faceOf(d); return vec4f(faceUV(d, f), f32(f)); }
  let z = dot(d, (*l).dir); let s = vec2f(dot(d, (*l).u), dot(d, (*l).v)) / max(z, 1e-4); if (z < SH_NEAR || max(abs(s.x), abs(s.y)) >= 1.) { return vec4f(0., 0., 0., -1.); }
  let q = vec2f(1. + s.x, 1. - s.y); let t = floor(q); return vec4f(q - t, z, t.x + t.y * 2.);
}
// size of the squares of its picture, against those of the six views
fn grain(l: ptr<function, Lamp>) -> f32 { return select(1., .5 * FACE_S / max(length((*l).u), 1e-3), ((*l).mask & 64) != 0); }
/** the player's own body in a looking-glass: what throws his shadow is a plainer body in the same place, and would keep every lamp from him */ var<private> gHim: bool;
fn lampBlock(l: ptr<function, Lamp>, S: texture_depth_2d_array, D: texture_depth_2d_array, x: vec3f) -> f32 {
  let w = viewOf(l, x - (*l).pos); if (w.w < 0.) { return 0.; } let f = i32(w.w); let q = w.xyz; var b = 1e3; if ((((*l).mask >> u32(f)) & 1) == 1) { b = tap(S, (*l).base + f, q, (*l).far); }
  let dl = i32(select((*l).d1[f & 3], (*l).d0[f & 3], f < 4)); if (dl >= 0 && !gHim) { b = min(b, tap(D, dl, q, (*l).far)); }
  return select(0., q.z - b, b < q.z - .006 - q.z * .002);   // how far behind the blocker we are, 0 = lit
}
fn onLamp(l: ptr<function, Lamp>, u: vec2f) -> vec3f { if ((*l).kind > 1.5) { return (*l).u * u.x + (*l).v * u.y; } return vec3f(u.x, u.y, (u.x * 7.3 + u.y * 3.1) % 1.) * (*l).rad; }
// a lamp mounted flush with a wall is partly inside it: look only from the part that is in front of the surface
fn outOf(o: vec3f, c: vec3f, p: vec3f, N: vec3f) -> vec3f { return o + N * max(0., .012 - dot(c + o - p, N)); }
fn spread(B: mat3x3f, i: i32, n: f32, noise: f32, r: f32) -> vec3f { let q = vogel(i, n, fract(noise * 5.3 + .21)) * r; return B[0] * q.x + B[1] * q.y; }
fn vogel(i: i32, n: f32, a: f32) -> vec2f { let r = sqrt((f32(i) + .5) / n); let t = f32(i) * 2.399963 + a * 6.2831853; return vec2f(cos(t), sin(t)) * r; }
// Each sample asks whether one point of the lamp sees this place. The map only knows the view from the lamp's middle, so the ray is followed: any depth it dips behind blocks it.
fn lampShadow(l: ptr<function, Lamp>, S: texture_depth_2d_array, D: texture_depth_2d_array, P: vec3f, N: vec3f, noise: f32, share: f32) -> f32 {
  if ((*l).d1.z < -900.) { if (P.z > -.46 && P.z < 1.44 && (P.x < -1000. - (*l).d1.z || P.x > (*l).d1.w)) { return 0.; } } else if (P.z > (*l).d1.z && (P.y > (*l).d1.w || abs(P.x - (*l).pos.x) > 2.5)) { return 0.; } /* a wall the map cannot know: STOP in lamps.ts */ let c = (*l).pos; let dist = length(c - P); let fine = grain(l); let p = P + N * (.004 + min(dist * .0078, dist * .0078 * fine + .02)); /* two centimetres more than the finer squares ask for: what throws the shadow may be a plainer shape than what is seen, and lie that much before it */ var zb = 1e3; var nb = 0.; let B = basis((c - P) / max(dist, 1e-3)); // looks are also spread over a cell of the map, or its squares would show as teeth where the shadow is sharp
  let cell = dist * .0065 * fine;
  // a lamp that adds little here gets one look from its middle. Never sample far along the ray without knowing where the blocker is: past a thin wall everything looks lit
  // (but a wide bulb close by has shadows so soft that one hard look would show as a band)
  if (share < .02 || (share < .1 && (*l).rad < dist * .06)) { return select(0., 1., lampBlock(l, S, D, p + spread(B, 0, 1., noise, cell)) <= 0.); }
  let hard = lampBlock(l, S, D, p + spread(B, 0, 1., noise, cell)) <= 0.;
  // a small lamp far away: its shadows are sharp but for the squares of the map
  if ((*l).kind < 1.5 && (*l).rad < dist * select(.012, .02, fine < .6)) { /* a finer map is sharp enough for that from nearer on: the looks along the ray below go past a thin glazing bar and leave seams of light */ let more = lampBlock(l, S, D, p + spread(B, 1, 2., fract(noise + .37), cell * 1.3)) <= 0.; return (select(0., .5, hard) + select(0., .5, more)); }
  // most places are wholly lit or wholly dark: when the first three looks agree (from here, and two far apart along the way and on the lamp), that is the answer; at the soft edge the rest follow
  let m = select(3, 4, share > .35);
  for (var j = 0; j < m + 1; j++) { let i = select((j * 2 + 1 + j / 2) % 4, (j * 3 + 1) % 5, m == 4); /* 1 and then the last: near the place and near the lamp */ let k = (f32(i) + fract(noise * 7.7 + f32(i) * .618)) / f32(m + 1); let o = outOf(onLamp(l, vogel((i * 2 + 1) % (m + 1), f32(m + 1), noise)), c, p, N); let s = k * k * .8 + .015; let g = lampBlock(l, S, D, mix(p, c + o, s)); if (g > 0.) { zb = min(zb, s * dist + g); nb += 1.; } if (j == 1) { if (nb > 1.5 && !hard) { return 0.; } if (nb < .5 && hard) { return 1.; } } }
  if (nb > f32(m) + .5) { return 0.; } // every look blocked: the heart of the shadow
  if (nb < .5) { return select(0., 1., hard); }
  let s = clamp(zb / max(dist, .01) * .8, .004, .9);   // well below the blocker found: what hides this place from the middle of the lamp may be a wall just above the ledge that hides it from the rest
  var lit = 0.;
  for (var i = 0; i < m; i++) { let o = outOf(onLamp(l, vogel(i, f32(m), fract(noise + .37))), c, p, N); if (lampBlock(l, S, D, mix(p + spread(B, i, f32(m), noise, cell), c + o, s)) <= 0.) { lit += 1.; } }
  // light although the middle of the lamp is hidden: the map keeps only the first thing on the way from the lamp. A thin post there hides the wall behind it, and the step above went past both. Look for something nearer to this place, and if there is, ask again from just below it
  if (lit > 0. && !hard) {
    var zn = zb; for (var i = 0; i < 4; i++) { let k = s * (.25 + (f32(i) + fract(noise * 3.1 + .53)) * .18); let o = outOf(onLamp(l, vogel(3 - i, 4., fract(noise * 1.7 + .11))), c, p, N); let g = lampBlock(l, S, D, mix(p, c + o, k)); if (g > 0.) { zn = min(zn, k * dist + g); } }
    if (zn < zb * .8) { let t = clamp(zn / max(dist, .01) * .8, .004, .9); lit = 0.; for (var i = 0; i < m; i++) { let o = outOf(onLamp(l, vogel(i, f32(m), fract(noise + .37))), c, p, N); if (lampBlock(l, S, D, mix(p + spread(B, i, f32(m), noise, cell), c + o, t)) <= 0.) { lit += 1.; } } }
  }
  return lit / f32(m);
}
// for glass and other thin things: a few looks spread over a cell and a half of the map, or its squares would show as teeth
fn lampSoft(l: ptr<function, Lamp>, S: texture_depth_2d_array, D: texture_depth_2d_array, P: vec3f, noise: f32) -> f32 {
  let t = (*l).pos - P; let dist = length(t); let B = basis(t / max(dist, 1e-3)); var lit = 0.; for (var i = 0; i < 5; i++) { if (lampBlock(l, S, D, P + spread(B, i, 5., noise, dist * .0125)) <= 0.) { lit += .2; } } return lit;
}
// how much of a lamp's light a thing close by leaves, 0 to 1. The end is soft both along the look and in depth: how thick a thing is the screen does not say, and a hard limit there stood as a torn edge on light cloth
fn touch(F: texture_2d<f32>, dep: texture_depth_2d, P: vec3f, to: vec3f, noise: f32) -> f32 {
  let VP = frm(F, VP_J); let a = VP * vec4f(P, 1.); let b = VP * vec4f(to, 0.); let size = fr(F, SIZE).xy; let nf = fr(F, NEARFAR); let len = length(to);
  for (var i = 0; i < 8; i++) { let k = (f32(i) + noise) / 8.; let t = k * k * .92 + .08 * k + .01; let c = a + b * t; if (c.w < .05) { break; } let q = vec2f(c.x / c.w * .5 + .5, .5 - c.y / c.w * .5); if (any(q <= vec2f(0.)) || any(q >= vec2f(1.))) { break; } let zd = textureLoad(dep, vec2i(q * size), 0); if (zd < .01) { continue; } let z = nf.x * nf.y / (nf.y - zd * (nf.y - nf.x)); let gap = c.w - z; let thick = gap / (.05 + len * t * .6); if (gap > .002 + c.w * .0015 && thick < 1.3) { return max(smoothstep(.6, 1., k), smoothstep(.7, 1.3, thick)); } }
  return 1.;
}
fn sunShadow(F: texture_2d<f32>, U: texture_depth_2d_array, P: vec3f, N: vec3f, noise: f32, n: i32) -> f32 {
  let p = P + N * .05; let q = frm(F, SUN_M0) * vec4f(p, 1.); let uv = vec2f(q.x * .5 + .5, .5 - q.y * .5); if (any(uv < vec2f(.004)) || any(uv > vec2f(.996))) { return 1.; } let ey = frm(F, SUN_M0) * vec4f(fr(F, CAM).xyz, 1.); let far = smoothstep(.69, .79, length(q.xy - ey.xy)); if (far >= 1.) { return 1.; } let sz = f32(textureDimensions(U).x); let at = i32(fr(F, SUN_DIR).w); var lit = 0.;
  for (var i = 0; i < n; i++) { let u = vec2i(clamp(uv + vogel(i, f32(n), noise) * .00096, vec2f(0.), vec2f(.9999)) * sz); let z = min(textureLoad(U, u, 0, 0), textureLoad(U, u, at, 0)); if (z > q.z - .0006) { lit += 1.; } } return mix(lit / f32(n), 1., far); // the limit goes with the eye and not with the picture, so it never jumps
}
// ---- lamp light: same fall-off as the classic bake
// how much a lamp counts for a ray that misses it by q: fades out, so that no edge shows in the air
fn through(q: vec3f, col: vec3f, range: f32) -> f32 { let d2 = dot(q, q); return smoothstep(.05, .35, max(col.r, max(col.g, col.b)) / (d2 + .12)) * sat(2. - 2. * sqrt(d2) / range); }
struct Beam { e: vec3f, l: vec3f, q: f32, d: f32 };
fn beam(l: ptr<function, Lamp>, P: vec3f) -> Beam {
  var b: Beam; let t = (*l).pos - P; let d2 = dot(t, t); b.d = sqrt(d2); b.l = t / max(b.d, 1e-4); b.q = -dot(b.l, (*l).dir); var f = 1. / (d2 + .12);
  if ((*l).kind > 1.5) { f *= max(b.q, 0.) * .9 + .06 * smoothstep(-1.2, .1, b.q); } else if ((*l).kind > .5) { f *= smoothstep((*l).co, (*l).ci, b.q); } else if ((*l).fire > .5) { f = mix(.22, 1., smoothstep(-.98, .05, -b.l.y)) / (d2 + .3); } else if ((*l).fire > .3 && (*l).fire < .38) { f *= d2 / (d2 + .1); /* a wall lamp: its cloth shades spread the light, so the wall a hand's breadth behind it does not burn out */ }
  if ((*l).fire > .42 && (*l).fire < .5) { f = 1. / (d2 + .12 + 1.7 * smoothstep(.2, .95, -b.l.y)); /* a chandelier is a ring of flames an arm's length wide, and arms and cups stand between them and the rose above: close over it the light does not pile up as over one point */ }
  f *= max(0., 1. - sq(b.d / (*l).range)); b.e = (*l).col * f; return b;
}
struct Surf { alb: vec3f, n: vec3f, v: vec3f, f0: vec3f, rough: f32, metal: f32, coat: f32, sheen: f32, kind: i32, nv: f32, /* hair: from root to tip */ t: vec3f };
// what a surface throws back in all directions, without its highlight
fn matte(s: Surf, L: vec3f, e: vec3f) -> vec3f {
  let nl = dot(s.n, L); var wrap = max(nl, 0.); if (s.kind == 2) { let w = vec3f(.32, .16, .1); let q = max((vec3f(nl) + w) / (1. + w), vec3f(0.)); return s.alb * e * q * q; }
  if (s.kind == 3 || s.kind == 1) { wrap += max(-nl, 0.) * select(.04, .35, s.kind == 3); } if (s.kind == 5) { wrap = max((nl + .25) / 1.25, 0.); } return s.alb * (1. - s.metal) * e * wrap;
}
/** At the edge of a shadow light goes on through the skin, red furthest: the edge is red and not grey. */
fn bled(s: Surf, sh: f32) -> vec3f { if (s.kind != 2 || sh >= 1.) { return vec3f(sh); } return pow(vec3f(sh), vec3f(.74, 1.04, 1.12)); }
fn lobe(s: Surf, L: vec3f, e: vec3f, solid: f32) -> vec3f {
  let nl = dot(s.n, L); var wrap = max(nl, 0.);
  if (s.kind == 2) { let w = vec3f(.32, .16, .1); let q = max((vec3f(nl) + w) / (1. + w), vec3f(0.)); return s.alb * e * q * q + spec(s, L, e, solid) * max(nl, 0.); }   // skin: light bleeds past the edge, red furthest
  if (s.kind == 3 || s.kind == 1) { wrap += max(-nl, 0.) * select(.04, .35, s.kind == 3); } if (s.kind == 5) { wrap = max((nl + .25) / 1.25, 0.); }
  if (wrap <= 0.) { return vec3f(0.); }
  return s.alb * (1. - s.metal) * e * wrap + spec(s, L, e, solid) * max(nl, 0.);
}
/** The eye getting used to the dark (G.uPointEye) is no lamp: it shows what a surface is and never a highlight. Bare metal has no matte part, so there it shows its own colour. */
fn eyed(s: Surf, L: vec3f, e: vec3f) -> vec3f { let nl = dot(s.n, L); return s.alb * e * mix(select(max(nl, 0.), max((nl + .25) / 1.25, 0.), s.kind == 5), max(nl, 0.) * .8 + .2, s.metal); }
fn velvet(s: Surf, nh: f32, nl: f32) -> vec3f { let q = 1. / .45; let t = mix(vec3f(1.), s.alb / max(max(s.alb.r, s.alb.g), max(s.alb.b, .002)), .75); /* light in the pile takes on the dye: red velvet shines red, not grey */ return t * (.4 + .6 * lum(s.alb)) / lum(t) * s.sheen * (2. + q) * pow(max(1. - nh * nh, 1e-4), q * .5) / 6.2831853 / (4. * (nl + s.nv - nl * s.nv)) * .5; }
/** Hair is a bundle of glass threads. Each throws light back as a cone about itself, so on a head the highlight is a long band across the strands and no spot. Two of them: the clear one off the outside of the hair, tipped towards the root by its scales, and a wider one that has been through the hair and carries its colour. After Marschner; what goes round between the hairs is the matte part. */
fn strands(s: Surf, L: vec3f, blur: f32) -> vec3f {
  let sl = clamp(dot(s.t, L), -1., 1.); let sv = clamp(dot(s.t, s.v), -1., 1.); let ti = asin(sl); let tr = asin(sv); let h = (ti + tr) * .5; let cd = cos((tr - ti) * .5); let a = L - s.t * sl; let b = s.v - s.t * sv; let cp = clamp(dot(a, b) / sqrt(dot(a, a) * dot(b, b) + 1e-5), -1., 1.);
  let w = sqrt(sq(.03 + .13 * s.rough) + sq(blur * .5)); let w2 = w * 1.9; let f = min(.046 + .954 * pow(1. - sqrt(sat(.5 + .5 * dot(L, s.v))), 5.), .12); /* a lamp behind the head would make a grey edge of it: few hairs stand free */
  let clear = exp(-sq((h + .07) / w) * .5) / (w * 2.5066) * .17 * sqrt(.5 + .5 * cp) * f; let deep = exp(-sq((h - .11) / w2) * .5) / (w2 * 2.5066) * exp(5. * cp - 5.2) * .14 * sq(1. - f);
  return (clear * mix(vec3f(1.), sqrt(s.alb) * 2., .6) /* a strand that lies in the shade of others has less of it: without this the gleam lies on brown hair like dust */ + deep * pow(s.alb, vec3f(.75))) / max(cd * cd, .1);
}
fn spec(s: Surf, L: vec3f, e: vec3f, solid: f32) -> vec3f { return specWide(s, L, e, solid, 0.); }
fn specWide(s: Surf, L: vec3f, e: vec3f, solid: f32, blur: f32) -> vec3f {
  if (s.kind == 4) { return min(strands(s, L, blur + sqrt(solid)) * PI, vec3f(60.)) * e; } let nl = max(dot(s.n, L), 1e-3); let H = normalize(L + s.v); let nh = sat(dot(s.n, H)); let vh = sat(dot(s.v, H)); let a = min(sqrt(sq(max(s.rough * s.rough, .006)) + blur * blur), 1.); let wide = a * a / (a * a + solid * .0796); let ac = min(sqrt(select(.0036, .0144, s.kind == 2) /* the oil on skin is no varnish */ + blur * blur), 1.);
  var o = fres(s.f0, vh) * dggx(nh, a) * vsmith(s.nv, nl, a) * wide;
  if (s.coat > 0.) { let k = (.04 + .96 * pow(1. - vh, 5.)) * s.coat; let w2 = ac * ac / (ac * ac + solid * .0796); o = o * (1. - k) + k * dggx(nh, ac) * vsmith(s.nv, nl, ac) * w2; }
  if (s.sheen > 0.) { o += velvet(s, nh, nl); }
  return min(o * PI, vec3f(60.)) * e;
}
/** Flat lamps: where on the face the highlight has its middle (xyz, direction) and how much of the highlight's width the face fills (w), for a surface of roughness squared a. Both are treated as bell curves along the face's two sides; against an exact sum over the face the mean error is 10 to 13 % (taking the nearest point instead: 50 to 130 %, and up to twice too bright on leather and steel near a strip lamp). */
fn onFace(l: ptr<function, Lamp>, to: vec3f, r: vec3f, a: f32) -> vec4f {
  let U = (*l).u; let V = (*l).v; let n = (*l).dir; let hw = vec2f(length(U), length(V)); let k = min(dot(to, n) / min(dot(r, n), -.15), 3. * length(to)); let h = r * k - to;
  let s2 = 2. * a * a * k * k + 1e-9; let g = sqrt(vec2f(s2) / (vec2f(s2) + .637 * hw * hw)); let q = clamp(vec2f(dot(h, U), dot(h, V)) / hw * (1. - g), -hw, hw); return vec4f(normalize(to + U / hw.x * q.x + V / hw.y * q.y), g.x * g.y);
}
// a round lamp seen in a window pane: the pane is smooth, so one sees the lamp itself, small and clear, with a little shine round it. Its light over its face, but no more than a lamp's glass shows: what is brighter would only burn a white hole into the night
fn inPane(l: ptr<function, Lamp>, P: vec3f, v: vec3f, n: vec3f) -> vec3f {
  let to = (*l).pos - P; let r = reflect(-v, n); let t = dot(to, r); if (t <= 0.) { return vec3f(0.); } let o = length(r * t - to); let size = clamp((*l).rad, .035, .085); let soft = size * .3 + t * .003;
  let seen = 1. - smoothstep(size - soft, size + soft, o); let c = (*l).col; let face = min(lum(c) / (PI * size * size), 22.); return c / max(lum(c), 1e-4) * face * (seen + .05 * exp(-o * o / (size * size * 9.)));
}
/** nearest point of the lamp to the mirror ray, and the solid angle it fills */
fn lampLit(l: ptr<function, Lamp>, P: vec3f, s: Surf, b: Beam) -> vec3f {
  let r = reflect(-s.v, s.n); let to = (*l).pos - P;
  if ((*l).kind > 1.5) {
    if (dot(s.n, b.l) < -.2) { return vec3f(0.); } if (s.kind == 4) { return matte(s, b.l, b.e) + min(strands(s, b.l, (length((*l).u) + length((*l).v)) * .5 / max(b.d, .1)) * PI, vec3f(60.)) * b.e * max(dot(s.n, b.l), 0.); } let g = onFace(l, to, r, max(s.rough * s.rough, .006)); let H = normalize(g.xyz + s.v); let nl = max(dot(s.n, g.xyz), 0.); let vh = sat(dot(s.v, H)); let a = max(s.rough * s.rough, .006); let nh = sat(dot(s.n, H));
    var o = fres(s.f0, vh) * dggx(nh, a) * vsmith(s.nv, max(nl, 1e-3), a) * g.w * nl;
    if (s.coat > 0.) { let ac = select(.06, .12, s.kind == 2); let c = onFace(l, to, r, ac); let Hc = normalize(c.xyz + s.v); let nc = max(dot(s.n, c.xyz), 0.); let k = (.04 + .96 * pow(1. - sat(dot(s.v, Hc)), 5.)) * s.coat; o = o * (1. - k) + k * dggx(sat(dot(s.n, Hc)), ac) * vsmith(s.nv, max(nc, 1e-3), ac) * c.w * nc; }
    if (s.sheen > 0.) { o += velvet(s, nh, max(nl, 1e-3)) * nl; }
    return matte(s, b.l, b.e) + min(o * PI, vec3f(60.)) * b.e;
  }
  let shade = (*l).fire > .3 && (*l).fire < .42; let rad = select((*l).rad, .17, shade); /* a third of the lamp is mirrored as a ball, the rest widens the highlight like a bell: a chandelier is many small flames and no plate with an edge */ let core = rad * .35; let blur = rad * .325 / max(b.d, .05); let cr = dot(to, r) * r - to; let near = to + cr * sat(core / max(length(cr), 1e-4)); let solid = PI * core * core / max(b.d * b.d, 1e-3); let L = normalize(near); var q = s; var weak = 1.; if ((*l).fire > .5) { q.rough = max(q.rough, .62); q.coat = 0.; q.f0 *= .5; } else if (shade) { q.rough = max(q.rough, .5); q.coat *= .04; q.f0 *= .6; weak = .3; } else if ((*l).fire > .1 && (*l).fire < .3) { q.coat = 0.; q.rough = max(q.rough, .6); weak = .1; /* light that stands for what comes from elsewhere: there is no lamp to be mirrored */ } /* a shade of cloth is far less bright than the bulb in it; flames are no ball of light: in polished wood they are a broad warm sheen */ return matte(s, b.l, b.e) + specWide(q, L, b.e * weak, solid, blur) * max(dot(s.n, L), 0.);
}
// ---- torches carried by people: hot core, ring, wide spill, like a real reflector
fn torch(F: texture_2d<f32>, W: texture_depth_2d_array, i: i32, P: vec3f, N: vec3f, noise: f32, taps: i32) -> vec4f {
  let l = SPOTS + i * SPOT_STRIDE; let A = fr(F, l); let C = fr(F, l + 1); if (C.r + C.g + C.b <= 0.) { return vec4f(0.); } let X = fr(F, l + 2); let t = A.xyz - P; let d = length(t); let L = t / max(d, 1e-3); let c = -dot(L, X.xyz); if (c <= X.w || d > C.w) { return vec4f(0.); }
  let k = acos(min(c, 1.)) / acos(X.w); let g = exp(-k * k * 14.) * 1.6 + exp(-sq((k - .42) * 7.)) * .28 + .42 * smoothstep(1., .55, k); let f = g * sq(1. - d / C.w) / (d * d + 1.1);
  let p = P + N * (.01 + d * .004); let q = frm(F, l + 4) * vec4f(p, 1.); let uv = vec2f(q.x / q.w * .5 + .5, .5 - q.y / q.w * .5); let sz = f32(textureDimensions(W).x); var lit = 0.; for (var j = 0; j < taps; j++) { let u = vec2i(clamp(uv + vogel(j, f32(taps), noise) * .0035, vec2f(0.), vec2f(.9999)) * sz); if (textureLoad(W, u, i, 0) > q.z / q.w - .00035) { lit += 1.; } }
  return vec4f(L, f * lit / f32(taps));
}
// ---- reflections of the room: octahedral pictures taken from the middle of it, corrected for where the walls are
fn octa(d: vec3f) -> vec2f { let p = d.xz / (abs(d.x) + abs(d.y) + abs(d.z)); let q = select((1. - abs(p.yx)) * select(vec2f(-1.), vec2f(1.), p >= vec2f(0.)), p, d.y >= 0.); return q * .5 + .5; }
/** Doorways, window openings and ducts lie in the box of the outdoors without being outdoors: how much of the outdoor picture is seen from there. Whoever looks out through an open side sees all of it, whoever looks at a wall none. */
fn outside(F: texture_2d<f32>, P: vec3f, R: vec3f) -> f32 {
  for (var i = 0; i < HOLLOW_MAX; i++) {
    let a = fr(F, HOLLOWS + i * 2); if (a.w < .5) { break; } let b = fr(F, HOLLOWS + i * 2 + 1); let e = min(P - a.xyz, b.xyz - P); let w = sat(min(e.x, min(e.y, e.z)) * 12. + 1.); if (w <= 0.) { continue; }
    let t = max((a.xyz - P) / (R + vec3f(1e-5)), (b.xyz - P) / (R + vec3f(1e-5))); var k = select(0u, 1u, R.x > 0.); if (t.y < t.x && t.y <= t.z) { k = select(2u, 3u, R.y > 0.); } else if (t.z < t.x) { k = select(4u, 5u, R.z > 0.); }
    return select(1. - w, 1., ((u32(b.w) >> k) & 1u) == 1u);
  }
  return 1.;
}
/** The room in two directions at once: in the mirror's, and roughly all around the normal. */
struct Env2 { r: vec4f, m: vec3f };
fn roomEnv2(F: texture_2d<f32>, E: texture_2d_array<f32>, S: sampler, P: vec3f, R: vec3f, rough: f32, Nn: vec3f) -> Env2 {
  var o: Env2; let n = i32(fr(F, COUNTS).z);
  for (var i = 0; i < n; i++) {
    let a = fl(F, PROBES + i * PROBE_STRIDE); let b = fl(F, PROBES + i * PROBE_STRIDE + 1); let fade = min(min(P - a.xyz, b.xyz - P) * 2.5 + 1., vec3f(1.)); var w = max(min(fade.x, min(fade.y, fade.z)), 0.) * a.w * (1. - sat(o.r.w)); if (w <= 0.) { continue; } if (b.w > .5) { w *= outside(F, P, R); if (w <= 0.) { continue; } }
    let c = fl(F, PROBES + i * PROBE_STRIDE + 2); let N = f32(textureDimensions(E).x); let pad = .5 / N; let free = step(.5, b.w); let b0 = i32(c.w) * 5;
    let inv = 1. / (R + vec3f(1e-5)); let t = max((a.xyz - P) * inv, (b.xyz - P) * inv); let d = mix(P + R * min(t.x, min(t.y, t.z)) - c.xyz, R, free); let lod = clamp(rough / .9 * 4., 0., 4.); let uv = mix(vec2f(pad), vec2f(1. - pad), octa(normalize(d))); let k0 = i32(lod);
    let jnv = 1. / (Nn + vec3f(1e-5)); let u = max((a.xyz - P) * jnv, (b.xyz - P) * jnv); let g = mix(P + Nn * min(u.x, min(u.y, u.z)) - c.xyz, Nn, free);
    o.r += vec4f(mix(textureSampleLevel(E, S, uv, b0 + k0, 0.).rgb, textureSampleLevel(E, S, uv, b0 + min(k0 + 1, 4), 0.).rgb, fract(lod)), 1.) * w; o.m += textureSampleLevel(E, S, mix(vec2f(pad), vec2f(1. - pad), octa(normalize(g))), b0 + 4, 0.).rgb * w;
    if (o.r.w > .995) { break; }
  }
  return o;
}
fn roomEnv(F: texture_2d<f32>, E: texture_2d_array<f32>, S: sampler, P: vec3f, R: vec3f, rough: f32) -> vec4f {
  var sum = vec4f(0.); let n = i32(fr(F, COUNTS).z);
  for (var i = 0; i < n; i++) {
    let a = fl(F, PROBES + i * PROBE_STRIDE); let b = fl(F, PROBES + i * PROBE_STRIDE + 1); let c = fl(F, PROBES + i * PROBE_STRIDE + 2); let fade = min(min(P - a.xyz, b.xyz - P) * 2.5 + 1., vec3f(1.)); var w = max(min(fade.x, min(fade.y, fade.z)), 0.) * a.w * (1. - sat(sum.w)); if (w <= 0.) { continue; } if (b.w > .5) { w *= outside(F, P, R); if (w <= 0.) { continue; } }
    let inv = 1. / (R + vec3f(1e-5)); let t = max((a.xyz - P) * inv, (b.xyz - P) * inv); let k = min(t.x, min(t.y, t.z)); let d = mix(P + R * k - c.xyz, R, step(.5, b.w) ); let N = f32(textureDimensions(E).x); let lod = clamp(rough / .9 * 4., 0., 4.); let pad = .5 / N; let uv = mix(vec2f(pad), vec2f(1. - pad), octa(normalize(d)));
    let k0 = i32(lod); let b0 = i32(c.w) * 5; sum += vec4f(mix(textureSampleLevel(E, S, uv, b0 + k0, 0.).rgb, textureSampleLevel(E, S, uv, b0 + min(k0 + 1, 4), 0.).rgb, fract(lod)), 1.) * w; if (sum.w > .995) { break; }
  }
  return sum;
}
`);
