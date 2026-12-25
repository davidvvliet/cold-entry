/** Bodies of the full-screen passes. */
export const aoFn = /* wgsl */`fn ao(F: texture_2d<f32>, dep: texture_depth_2d, nor: texture_2d<f32>, px: vec2f) -> vec4f {
  let size = fr(F, SIZE).xy; let full = vec2i(floor(px) * 2.); let uv = (vec2f(full) + .5) / size; let d = textureLoad(dep, full, 0); if (d >= 1.) { return vec4f(1.); } let gun = d < .01; // the gun and the hands only darken each other
  let P = worldAt(F, uv, d); let N = normalize(textureLoad(nor, full, 0).xyz); let cam = fr(F, CAM).xyz; let toC = cam - P; let dist = length(toC); let V = toC / dist; let noise = ign(floor(px), fr(F, SIZE).w); let noise2 = fract(noise * 7.13 + .5);
  let radius = select(.9, .045, gun); let pxr = min(radius / dist * fr(F, NEARFAR).z * size.y * .5, size.y * .28); if (pxr < 2.) { return vec4f(1.); } var vis = 0.;
  let looks = select(5, 3, fr(F, SIZE).z > .5); for (var s = 0; s < 2; s++) {
    let a = (f32(s) + noise) * PI * .5; let dir = vec2f(cos(a), sin(a)); let duv = dir / size; let pt = worldAt(F, uv + duv * 4., d); let sd0 = pt - P; let sd = normalize(sd0 - V * dot(sd0, V)); let ax = normalize(cross(sd, V)); let pn = N - ax * dot(N, ax); let pl = max(length(pn), 1e-4); let cn = clamp(dot(pn, V) / pl, -1., 1.); let g = select(-1., 1., dot(sd, pn) >= 0.) * acos(cn);
    var h = vec2f(-1.);
    for (var side = 0; side < 2; side++) { let sg = select(-1., 1., side == 1); for (var i = 0; i < looks; i++) { let r = (f32(i) + noise2) / f32(looks); let o = (r * r * pxr + 1.5) * sg; let q = uv + duv * o; if (any(q < vec2f(0.)) || any(q > vec2f(1.))) { continue; } let zd = textureLoad(dep, vec2i(q * size), 0); if (zd >= 1. || (zd < .01) != gun) { continue; } let S = worldAt(F, q, zd) - P; let l = length(S); let c = dot(S / max(l, 1e-4), V); let w = sat(1.6 - l / radius * 1.6); h[side] = max(h[side], mix(-1., c, w)); } }
    let h0 = g + clamp(-acos(h.x) - g, -PI * .5, PI * .5); let h1 = g + clamp(acos(h.y) - g, -PI * .5, PI * .5); let sg = sin(g);
    vis += pl * ((cn + 2. * h0 * sg - cos(2. * h0 - g)) + (cn + 2. * h1 * sg - cos(2. * h1 - g))) * .25;
  }
  return vec4f(clamp(vis * .5, .03, 1.));
}`;
export const aoBlurFn = /* wgsl */`fn aoBlur(F: texture_2d<f32>, A: texture_2d<f32>, dep: texture_depth_2d, px: vec2f) -> vec4f {
  let c = vec2i(px); let m = vec2i(textureDimensions(A)) - 1; let nf = fr(F, NEARFAR); let z0 = nf.x * nf.y / (nf.y - textureLoad(dep, c * 2, 0) * (nf.y - nf.x)); var s = 0.; var w = 0.;
  for (var y = -2; y <= 1; y++) { for (var x = -2; x <= 1; x++) { let q = clamp(c + vec2i(x, y), vec2i(0), m); let z = nf.x * nf.y / (nf.y - textureLoad(dep, q * 2, 0) * (nf.y - nf.x)); let k = exp(-abs(z - z0) / (z0 * .03 + .01)); s += textureLoad(A, q, 0).r * k; w += k; } } return vec4f(s / max(w, 1e-4));
}`;

/** By lightning, people stay the dark shapes before a bright yard that they are in the classic picture, for that is how one finds them; lit in full they stood out half as much. So little of a strike's own light falls on them, and while it lasts (SUN_COL.a) less of the baked light. */
export const lightFn = /* wgsl */`fn lightAll(F: texture_2d<f32>, gA: texture_2d<f32>, gN: texture_2d<f32>, gM: texture_2d<f32>, gL: texture_2d<f32>, dep: texture_depth_2d, shS: texture_depth_2d_array, shD: texture_depth_2d_array, shT: texture_depth_2d_array, shU: texture_depth_2d_array, aoT: texture_2d<f32>, ssT: texture_2d<f32>, E: texture_2d_array<f32>, View: texture_2d<f32>, Ls: sampler, px: vec2f) -> vec4f {
  let size = fr(F, SIZE).xy; let uv = px / size; let ip = vec2i(px); let d = textureLoad(dep, ip, 0); let cam = fr(F, CAM).xyz;
  if (d >= 1.) { let v = normalize(viewRay(F, uv)); let sky = skyAt(F, v, 1.); let far = farView(F, View, v); return vec4f(mix(sky, farHaze(F, far.rgb * (1. + 6. * fr(F, FLASH).rgb * fr(F, FLASH).w /* only where it is lightning */), v, far.way), far.cover), 1.); }
  let Pd = worldAt(F, uv, d); let P = Pd - vec3f(0., 0., bentBy(F, Pd.x, BEND)); /* lamps and baked light know no curve (bend.ts) */ var A = textureLoad(gA, ip, 0); A = vec4f(A.rgb * A.rgb, A.a); var L = textureLoad(gL, ip, 0); if (L.a < 0.) { return vec4f(L.rgb, 1.); } if (L.a > 1.5) { L = vec4f(L.rgb * (1. - .7 * fr(F, SUN_COL).a), L.a); }
  let N = textureLoad(gN, ip, 0); let M = textureLoad(gM, ip, 0); let noise = ign(px, fr(F, SIZE).w); let gun = d < .01;
  var s: Surf; s.n = normalize(N.xyz); s.v = normalize(cam - Pd); s.alb = A.rgb; s.rough = M.r; s.metal = M.g; s.kind = i32(M.b * 8. + .5); s.coat = max(N.a, 0.); s.sheen = M.a; s.f0 = mix(vec3f(.04 * (.3 + .7 * sat(lum(A.rgb) * 20.))), A.rgb, s.metal) * (1. + .5 * clamp(N.a, -1., 0.)); /* negative = under a film of water, which mirrors half as much as paint; nearly black means cracks and soot, which do not shine */ s.nv = max(dot(s.n, s.v), .02);
  let ssao = textureSampleLevel(aoT, Ls, uv, 0.).r; var under = 1.; let nf = select(0, i32(fr(F, COUNTS).w), !gun);   // boots, knees and backs on the ground: too thin for the screen to find, so counted as balls
  for (var i = 0; i < nf; i++) { let q = fr(F, FEET + i); if (q.w < 0.) { let t = q.xyz - P; if (dot(t, t) > 4.) { i += i32(-q.w); } continue; } /* a man: far from him, skip all of his */ let t = q.xyz - P; let d2 = dot(t, t); if (d2 < .5) { under *= 1. - sat(max(dot(s.n, t) / sqrt(d2 + 1e-4) + .15, 0.) * q.w * q.w / max(d2, q.w * q.w * .7)) * .8; } }
  if (gun) { under = 1.; } let ao = pow(ssao, 1.35) * mix(1., A.a, select(.6, 1., gun)) * under; let aoD = mix(1., ssao, .4) * mix(1., under, .75) * select(1., mix(1., A.a, .5), gun); var o = vec3f(0.); var best = vec3f(0.); var to = vec3f(0.);
  let cnt = i32(fr(F, COUNTS).x);
  var sum = lum(L.rgb) + .001; var near = 0u; /* which lamps can matter here, from two of their eight values */ for (var i = 0; i < cnt; i++) { let k = LAMPS + i * LAMP_STRIDE; let a = fr(F, k).xyz - P; let b = fr(F, k + 1); let d2 = dot(a, a); let f = 1. / (d2 + .12); let c = dot(s.n, a) / sqrt(d2 + 1e-8); sum += lum(b.rgb) * f * max(c, .05) * .6; if (d2 < b.w * b.w && max(b.r, max(b.g, b.b)) * f > .0025 && (c > -.31 || s.kind == 3)) { near |= 1u << u32(i); } }
  while (near != 0u) { let i = i32(firstTrailingBit(near)); near &= near - 1u; var l = lampOf(F, i); let b = beam(&l, P); if (max(b.e.r, max(b.e.g, b.e.b)) < .0025 || (dot(s.n, b.l) < -.3 && s.kind != 3)) { continue; } let sh = lampShadow(&l, shS, shD, P, s.n, fract(noise + f32(i) * .618), lum(b.e) * max(dot(s.n, b.l), .08) / sum); if (sh <= 0.) { continue; } let q = lampLit(&l, P, s, b) * sh * aoD; o += q; if (l.kind < .5) { o += s.alb * b.e * .3 * (1. - smoothstep(.07, .16, length(l.pos - P))); /* the lamp's own base: lit by the glaring wall it sits on, which the baked light is too coarse to know */ } if (lum(q) > lum(best)) { best = q; to = b.l * min(b.d - .1, .16 + .04 * length(P - cam)); } }
  // where things touch: a short look towards the strongest lamp, through what is on the screen
  if (!gun && lum(best) > .1 * lum(o)) { o -= best * (1. - touch(F, dep, Pd + s.n * (.003 + .0015 * length(P - cam)), to, noise)); }
  let sc = fr(F, SUN_COL); if (sc.r + sc.g + sc.b > 0.) { let sd = fr(F, SUN_DIR).xyz; let nl = dot(s.n, sd); if (nl > -.25) { let sh = sunShadow(F, shU, P, s.n, noise, 8); if (sh > 0.) { o += lobe(s, sd, sc.rgb * select(1., .06, L.a > 1.5 && sc.a > 0.), .0009) * sh * aoD; } } }
  for (var i = 0; i < 4; i++) { let t = torch(F, shT, i, P, s.n, noise, 6); if (t.w > 0.) { o += lobe(s, t.xyz, fr(F, SPOTS + i * SPOT_STRIDE + 1).rgb * t.w, .0006) * aoD; } }
  let pc = fr(F, PT_COL); if (pc.r > 0.) { let t = fr(F, PT_POS).xyz - P; let pd = length(t); let f = sq(sat(1. - pd / pc.w)) / (pd * pd + .25) * select(1., .25, gun); o += lobe(s, t / max(pd, .01), pc.rgb * f, .02) * aoD; }
  // light that has bounced: baked, dimmed in corners; a little of the surface's own colour stays in the corner
  let mb = max(vec3f(ao), ((ao * (2.04 * s.alb - .332) - (4.795 * s.alb - .642)) * ao + (2.755 * s.alb + .69)) * ao); o += s.alb * (1. - s.metal) * L.rgb * min(mb, vec3f(1.));
  let R = reflect(-s.v, s.n); let R2 = normalize(mix(R, s.n, s.rough * s.rough)); let ab = envBrdf(s.rough, s.nv); let so = sat(pow(s.nv + ao, exp2(-16. * s.rough - 1.)) - 1. + ao);
  let rm = roomEnv2(F, E, Ls, P, R2, s.rough, s.n); let room = rm.r; let here = clamp((lum(L.rgb) + .01) / (lum(rm.m) + .01), .15, 1.6); var env = mix(L.rgb * (.55 + .45 * s.rough), room.rgb * here, sat(room.w)); let sr = textureSampleLevel(ssT, Ls, uv, 0.); env = mix(env, sr.rgb, sr.a * (1. - sat((s.rough - .3) * 3.)));
  var es = env * (s.f0 * ab.x + ab.y); if (s.coat > 0.) { let k = (.04 + .96 * pow(1. - s.nv, 5.)) * s.coat; let r2 = roomEnv(F, E, Ls, P, R, .12); es = es * (1. - k) + mix(L.rgb * .6, r2.rgb, sat(r2.w)) * k; } if (s.sheen > 0.) { es += L.rgb * mix(vec3f(1.), s.alb, .6) * s.sheen * pow(1. - s.nv, 3.) * .35; }
  let dbg = fr(F, MISC).z; if (dbg > 0.) { if (dbg < 1.5) { return vec4f(L.rgb * .4, 1.); } if (dbg < 2.5) { return vec4f(vec3f(pow(ao, 2.2)), 1.); } if (dbg < 3.5) { return vec4f(o, 1.); } if (dbg < 4.5) { return vec4f(pow(s.n * .5 + .5, vec3f(2.2)), 1.); } if (dbg < 5.5) { return vec4f(pow(vec3f(s.rough, s.metal, s.coat), vec3f(2.2)), 1.); } if (dbg < 6.5) { return vec4f(s.alb, 1.); } return vec4f(es * so, 1.); }
  o += es * so; return vec4f(min(o, vec3f(400.)), 1.);
}`;

/** What the air between the eye and the wall adds and takes away. Quarter resolution, a jittered walk along each ray. */
export const airFn = /* wgsl */`fn air(F: texture_2d<f32>, C: texture_2d<f32>, D: texture_2d<f32>, dep: texture_depth_2d, shS: texture_depth_2d_array, shD: texture_depth_2d_array, shT: texture_depth_2d_array, shU: texture_depth_2d_array, Ls: sampler, px: vec2f) -> vec4f {
  let size = fr(F, SIZE).xy; let uv = px * 4. / size; let d = textureLoad(dep, min(vec2i(px * 4.), vec2i(size) - 1), 0); let cam = fr(F, CAM).xyz; let ray0 = viewRay(F, uv); let ray = normalize(ray0); var far = fr(F, NEARFAR).y; if (d < 1.) { far = length(worldAt(F, uv, d) - cam); } if (d < .01) { return vec4f(0., 0., 0., 1.); }
  let fog = fr(F, FOG); let q = sat((far - fog.x) / (fog.y - fog.x)); var T = select(1. - q * (2. - q) * fog.z, 1. - fog.z * .35, d >= 1.); var o = fr(F, FOG_COL).rgb * (1. - T);
  let hz = fr(F, HAZE); if (hz.w > 0. && d < 1.) { let y = cam.y + ray.y * far; var g = 1. - T; g *= 1. - .34 * smoothstep(4., 60., y) * smoothstep(90., 200., far) - .2 * smoothstep(60., 230., y); g = min(g, .92 - .1 * smoothstep(110., 220., far)); let low = smoothstep(75., 230., far) * (1. - smoothstep(3., 46., y)); T = 1. - g; o = mix(fr(F, FOG_COL).rgb, hz.rgb, max(smoothstep(150., 760., far), low)) * (1. + .45 * low) * g; }
  let thick = max(fog.w, fr(F, MISC).y); let dusty = fog.w > 0.; if (thick <= 0.) { return vec4f(o + slatAir(F, cam, ray, min(far, 26.), ign(floor(px), fr(F, SIZE).w), fr(F, CAM).w) * DUST, T); } let reach = min(far, 26.); let noise = ign(floor(px), fr(F, SIZE).w); let cnt = i32(fr(F, COUNTS).x); let sun = fr(F, SUN_COL).rgb; let t0 = fr(F, CAM).w; let N = select(8, 4, fr(F, SIZE).z > .5);
  // only lamps whose light this ray really passes through
  // (kept as a set of bits: a list of lamps here costs more than everything else in this pass)
  var hit = 0u; if (dusty) { for (var k = 0; k < cnt; k++) { let l = lampOf(F, k); let a = clamp(dot(l.pos - cam, ray), 0., reach); if (through(l.pos - cam - ray * a, l.col, l.range) > .001) { hit |= 1u << u32(k); } } }
  // the even light of the room or night is already in the fog colour; the air only adds a trace of it, looked up once a ray
  var even = vec3f(0.); if (dusty) { even = volume(F, C, D, Ls, cam + ray * reach * (.15 + .6 * noise)).e * .05; }
  for (var i = 0; i < N; i++) {
    let a = (f32(i) + noise) / f32(N); let t = reach * a * a; let dt = reach * 2. * a / f32(N); let P = cam + ray * t; let den = thick * (.55 + .9 * vnoise(P * 1.3 + vec3f(t0 * .11, -t0 * .05, t0 * .07))) * exp(-t * thick * .5); var e = even;
    for (var h = hit; h != 0u; h &= h - 1u) { var l = lampOf(F, i32(countTrailingZeros(h))); let b = beam(&l, P); if (max(b.e.r, max(b.e.g, b.e.b)) < .02) { continue; } if (lampBlock(&l, shS, shD, P) <= 0.) { let c = dot(-b.l, -ray); let s = l.pos - cam; e += min(b.e, vec3f(6.)) * (.015 + .1 * pow(sat(c * .5 + .5), 5.)) * through(s - ray * clamp(dot(s, ray), 0., reach), l.col, l.range); } }
    for (var k = 0; k < 4; k++) { let b = torch(F, shT, k, P, vec3f(0.), noise, 1); if (b.w > 0.) { let c = dot(-b.xyz, -ray); e += fr(F, SPOTS + k * SPOT_STRIDE + 1).rgb * b.w * (.12 + .5 * pow(sat(c * .5 + .5), 6.)); } }
    if (dusty && sun.r + sun.g + sun.b > 0.) { e += sun * sunShadow(F, shU, P, vec3f(0.), noise, 1) * .12; }
    o += e * den * dt;
  }
  o += slatAir(F, cam, ray, min(far, 26.), noise, t0) * DUST;
  return vec4f(o, T);
}`.replaceAll('DUST', '.09');
export const airPutFn = /* wgsl */`fn airPut(F: texture_2d<f32>, A: texture_2d<f32>, dep: texture_depth_2d, px: vec2f) -> vec4f {
  let nf = fr(F, NEARFAR); let m = vec2i(textureDimensions(A)) - 1; let full = vec2i(fr(F, SIZE).xy) - 1; let z0 = nf.x * nf.y / (nf.y - textureLoad(dep, vec2i(px), 0) * (nf.y - nf.x)); let p = px / 4. - .5; let i = floor(p); let f = p - i; var s = vec4f(0.); var w = 0.;
  for (var k = 0; k < 4; k++) { let o = vec2i(k & 1, k >> 1u); let q = clamp(vec2i(i) + o, vec2i(0), m); let z = nf.x * nf.y / (nf.y - textureLoad(dep, min(q * 4 + 2, full), 0) * (nf.y - nf.x)); let b = select(1. - f, f, o == vec2i(1)); let g = (b.x * b.y + .01) * (1. / (abs(z - z0) / z0 + .02)); s += textureLoad(A, q, 0) * g; w += g; }
  return s / w;
}`;
/** Mirror images found in the picture itself, for wet, polished and varnished things. */
export const ssrFn = /* wgsl */`fn mirror(F: texture_2d<f32>, dep: texture_depth_2d, gN: texture_2d<f32>, gM: texture_2d<f32>, last: texture_2d<f32>, Ls: sampler, px: vec2f) -> vec4f {
  let size = fr(F, SIZE).xy; let ip = vec2i(px * 2.); let uv = (vec2f(ip) + .5) / size; let d = textureLoad(dep, ip, 0); if (d >= 1. || d < .01) { return vec4f(0.); } let M = textureLoad(gM, ip, 0); let n4 = textureLoad(gN, ip, 0); let rough = min(M.r, select(1., .2, n4.a > .2)); if (rough > .6) { return vec4f(0.); }
  let P = worldAt(F, uv, d); let N = normalize(n4.xyz); let cam = fr(F, CAM).xyz; let V = normalize(P - cam); let noise = ign(floor(px), fr(F, SIZE).w); let j = disk(vec2f(noise, fract(noise * 13.7))) * rough * rough * .55; let b = basis(N); let H = normalize(N + b[0] * j.x + b[1] * j.y); let R = reflect(V, H); if (dot(R, N) < .01) { return vec4f(0.); }
  let VP = frm(F, VP_J); let reach = 14.; let a = VP * vec4f(P + N * .02, 1.); let e = VP * vec4f(P + R * reach, 1.); var t = 0.; var hit = -1.; var was = 0.; let S = select(26, 14, fr(F, SIZE).z > .5);
  for (var i = 1; i <= S; i++) { let k = (f32(i) - 1. + noise) / f32(S); t = k * k * reach + .03; let c = VP * vec4f(P + N * .015 + R * t, 1.); if (c.w < .05) { break; } let q = vec2f(c.x / c.w * .5 + .5, .5 - c.y / c.w * .5); if (any(q < vec2f(0.)) || any(q > vec2f(1.))) { break; } let zd = textureLoad(dep, vec2i(q * size), 0); if (zd < .01) { was = t; continue; } let nf = fr(F, NEARFAR); let z = nf.x * nf.y / (nf.y - zd * (nf.y - nf.x)); let gap = c.w - z; if (gap > .0 && gap < max(.06, (t - was) * 1.4)) { hit = t; break; } was = t; }
  if (hit < 0.) { return vec4f(0.); } var lo = was; var hi = hit; for (var i = 0; i < 5; i++) { let m = (lo + hi) * .5; let c = VP * vec4f(P + N * .015 + R * m, 1.); let q = vec2f(c.x / c.w * .5 + .5, .5 - c.y / c.w * .5); let nf = fr(F, NEARFAR); let z = nf.x * nf.y / (nf.y - textureLoad(dep, vec2i(q * size), 0) * (nf.y - nf.x)); if (c.w > z) { hi = m; } else { lo = m; } }
  let W = P + R * hi; let c = frm(F, PREV_VP) * vec4f(W, 1.); let q = vec2f(c.x / c.w * .5 + .5, .5 - c.y / c.w * .5); let ed = min(min(q.x, q.y), min(1. - q.x, 1. - q.y)); if (ed < 0.) { return vec4f(0.); } let col = textureSampleLevel(last, Ls, q, 0.).rgb; return vec4f(min(col, vec3f(20.)), sat(ed * 12.) * (1. - sat((rough - .4) * 5.)) * sat(1.2 - hi / reach));
}`;

/** Rebuilds the full-size picture from smaller, slightly shifted ones: each output pixel gathers the nearest new samples and what it already knew. Kept in a squeezed range so that lamps do not crawl. */
export const resolveFn = /* wgsl */`fn resolve(F: texture_2d<f32>, H: texture_2d<f32>, K: texture_2d<f32>, V: texture_2d<f32>, dep: texture_depth_2d, last: texture_2d<f32>, Ls: sampler, uv: vec2f, jit: vec4f) -> vec4f {
  let size = fr(F, SIZE).xy; let os = vec2f(textureDimensions(last)); let mx = vec2i(size) - 1; let p = (uv + jit.xy) * size; let c0 = vec2i(floor(p)); var sum = vec3f(0.); var ws = 0.; var m1 = vec3f(0.); var m2 = vec3f(0.); var zn = 2.; var zp = c0; var close = 0.; var lo = 1e3; var hi = 0.; let sharp = 1.6 * min(os.x / size.x, 2.);
  for (var y = -1; y <= 1; y++) { for (var x = -1; x <= 1; x++) { let q = clamp(c0 + vec2i(x, y), vec2i(0), mx); let h = max(textureLoad(H, q, 0).rgb, vec3f(0.)); let c = h / (1. + max(h.r, max(h.g, h.b))); let d = vec2f(c0 + vec2i(x, y)) + .5 - p; let w = exp(-dot(d, d) * sharp); sum += c * w; ws += w; close = max(close, w); let e = ycc(c); m1 += e; m2 += e * e; lo = min(lo, e.x); hi = max(hi, e.x); if ((x & y & 1) == 0) { let z = textureLoad(dep, q, 0); if (z < zn) { zn = z; zp = q; } } } }
  let now = sum / max(ws, 1e-4); m1 /= 9.; let sd = sqrt(max(m2 / 9. - m1 * m1, vec3f(0.))); var v = textureLoad(V, clamp(zp, vec2i(0), mx), 0).xy * vec2f(.5, -.5); if (zn >= 1.) { let c = frm(F, PREV_VP) * vec4f(fr(F, CAM).xyz + viewRay(F, uv) * 5000., 1.); v = uv - vec2f(c.x / c.w * .5 + .5, .5 - c.y / c.w * .5); } let was = uv - v; // 64 on top of the count marks what moved against the background here. Where that has gone the old colour is the blade's or the man's, not the wall's, however well it would fit
  var gone = 0.; if (zn < 1.) { let nf = fr(F, NEARFAR); let z = nf.x * nf.y / (nf.y - zn * (nf.y - nf.x)); let c = frm(F, PREV_VP) * vec4f(fr(F, CAM).xyz + viewRay(F, uv) * z, 1.); let still = uv - vec2f(c.x / c.w * .5 + .5, .5 - c.y / c.w * .5); gone = select(0., 64., length((v - still) * os) > 1.5); }
  if (jit.z > .5 || any(was < vec2f(0.)) || any(was > vec2f(1.))) { return vec4f(now, 1. + gone); }
  let mark = textureLoad(last, clamp(vec2i(was * os), vec2i(0), vec2i(os) - 1), 0).a; if (mark >= 64. && gone < 1.) { return vec4f(now, 1.); }
  // sharp look-up of the old picture, five taps
  let sp = was * os; let t1 = floor(sp - .5) + .5; let f = sp - t1; let w0 = f * (-.5 + f * (1. - .5 * f)); let w1 = 1. + f * f * (-2.5 + 1.5 * f); let w2 = f * (.5 + f * (2. - 1.5 * f)); let w3 = f * f * (-.5 + .5 * f); let w12 = w1 + w2; let a0 = (t1 - 1.) / os; let a3 = (t1 + 2.) / os; let a12 = (t1 + w2 / w12) / os;
  let mid = textureSampleLevel(last, Ls, a12, 0.); var o = mid.rgb * w12.x * w12.y; var ow = w12.x * w12.y; o += textureSampleLevel(last, Ls, vec2f(a12.x, a0.y), 0.).rgb * w12.x * w0.y; o += textureSampleLevel(last, Ls, vec2f(a0.x, a12.y), 0.).rgb * w0.x * w12.y; o += textureSampleLevel(last, Ls, vec2f(a3.x, a12.y), 0.).rgb * w3.x * w12.y; o += textureSampleLevel(last, Ls, vec2f(a12.x, a3.y), 0.).rgb * w12.x * w3.y; ow += w12.x * (w0.y + w3.y) + w12.y * (w0.x + w3.x); o = max(o / ow, vec3f(0.));
  let speed = length(v * os); let react = textureLoad(K, clamp(c0, vec2i(0), mx), 0).r; let box = sd * mix(1.6, .9, sat(speed * .5)) + .002; let e = ycc(o) - m1; let k = max(1., max(abs(e.x) / box.x, max(abs(e.y) / box.y, abs(e.z) / box.z))); var ke = m1 + e / k; ke.x = clamp(ke.x, lo - (hi - lo) * .04, hi + (hi - lo) * .04); let kept = rgbOf(ke); // beside an edge the spread alone lets the old picture stay well past its brightest neighbour while the light falls: a light seam along the skyline after every strike
  var n = min(select(min(mid.a, 40.), mark - 64., mark >= 64.) * mix(1., .55, sat((k - 1.) * .5)), 1. / .045); n = mix(n, min(n, 4.), react); let a = max(1. / (n + 1.), .045) * mix(.25, 1., sat(close * 1.15)) ; let a2 = max(a, react * .3); return vec4f(mix(kept, now, sat(a2)), min(n + sat(close * 1.2), 40.) + gone);
}
fn ycc(c: vec3f) -> vec3f { return vec3f(c.r * .25 + c.g * .5 + c.b * .25, c.r * .5 - c.b * .5, -c.r * .25 + c.g * .5 - c.b * .25); }
fn rgbOf(c: vec3f) -> vec3f { let t = c.x - c.z; return max(vec3f(t + c.y, c.x + c.z, t - c.y), vec3f(0.)); }`;
/** the first shrink reads the squeezed picture */
/** The eye. b: against glare, quick and slight. g: in the dark it opens, over seconds, and closes quickly. That is measured by the light of the whole view, so a lit doorway keeps it shut and a dark room beside a lit one stays dark. r: both together. Only the picture changes: whether a guard sees him is asked of the baked light. */
export const meterFn = /* wgsl */`fn meter(F: texture_2d<f32>, H: texture_2d<f32>, last: texture_2d<f32>, Ls: sampler, dt: f32, reset: f32, night: f32) -> vec4f {
  var s = 0.; var w = 0.; var sum = 0.; for (var y = 0; y < 12; y++) { for (var x = 0; x < 20; x++) { let u = (vec2f(f32(x), f32(y)) + .5) / vec2f(20., 12.); let c = textureSampleLevel(H, Ls, u, 0.).rgb; let l = lum(min(max(c, vec3f(0.)), vec3f(8.))); let k = 1. - .6 * length(u - .5); s += log2(l + .004) * k; sum += min(l, .25) * k; w += k; } }
  let avg = exp2(s / w); let want = clamp(pow(.05 / max(avg, 1e-4), .22), .8, 1.); let wide = clamp(pow(NIGHT_FROM / (sum / w + 1e-5), .95), 1., mix(1., NIGHT_MOST, night));
  let was = textureLoad(last, vec2i(0), 0); if (reset > .5 || !(was.b > 0.)) { return vec4f(want * wide, wide, want, 1.); }
  let a = was.b + (want - was.b) * (1. - exp(-dt * select(1.6, 4., want < was.b))); let b = was.g * pow(wide / was.g, 1. - exp(-dt * select(.38, 4., wide < was.g))); return vec4f(a * b, b, a, 1.);
}`.replaceAll('NIGHT_FROM', '.004').replaceAll('NIGHT_MOST', '10.');
export const downFn = /* wgsl */`fn shrink(A: texture_2d<f32>, s: sampler, px: vec2f, first: f32, ex: texture_2d<f32>) -> vec4f {
  let r = 1. / vec2f(textureDimensions(A)); let u = px * 2. * r; var c = vec3f(0.); var w = 0.; for (var i = 0; i < 4; i++) { let o = vec2f(select(-1., 1., (i & 1) == 1), select(-1., 1., i > 1)); var v = textureSampleLevel(A, s, u + o * r, 0.).rgb; if (first > .5) { v = min(v, vec3f(.985)); v = v / (1. - max(v.r, max(v.g, v.b))); } v = clamp(v, vec3f(0.), vec3f(64.)); if (first > .5) { v *= textureLoad(ex, vec2i(0), 0).r; v *= mix(.25, 1., smoothstep(.5, 2.5, lum(v))); /* glare comes from lamps and what they burn out; evenly lit walls would only lay a grey veil over the dark places */ } let k = select(1., 1. / (1. + lum(v)), first > .5); c += v * k; w += k; } return vec4f(c / w, 1.);
}`;
export const upFn = /* wgsl */`fn grow(A: texture_2d<f32>, s: sampler, px: vec2f, k: f32) -> vec4f { let r = 1. / vec2f(textureDimensions(A)); let u = px * .5 * r; var c = textureSampleLevel(A, s, u, 0.).rgb * 4.; for (var i = 0; i < 4; i++) { let o = vec2f(select(-1., 1., (i & 1) == 1), select(-1., 1., i > 1)); c += textureSampleLevel(A, s, u + o * r, 0.).rgb * 2.; c += textureSampleLevel(A, s, u + select(vec2f(o.x, 0.), vec2f(0., o.y), i > 1) * r * 1.4, 0.).rgb; } return vec4f(c / 16. * k, 1.); }`;

/** Aiming: the eye rests on the front sight, so the rear sight and the slide near the eye go soft; in the world only things nearer than the target do. The target itself is never blurred. */
export const focusFn = /* wgsl */`fn focus(F: texture_2d<f32>, A: texture_2d<f32>, dep: texture_depth_2d, s: sampler, uv: vec2f, f: vec4f, g: vec4f) -> vec4f {
  // f: strength in pixels, focus on the gun, focus in the world, turn   g: gun near, far, world near, far
  let sz = vec2f(textureDimensions(A)); let m = textureSampleLevel(A, s, uv, 0.); let c0 = coc(dep, uv, f, g); var c = m.rgb; var w = 1.; let R = f.x;
  for (var i = 0; i < 18; i++) { let r = sqrt((f32(i) + .5) / 18.) * R; let a = f32(i) * 2.39996 + f.w; let u = uv + vec2f(cos(a), sin(a)) * r / sz; let ci = coc(dep, u, f, g); let k = sat((max(ci, min(c0, ci + 1.)) - r) + 1.); if (k > 0.) { c += textureSampleLevel(A, s, u, 0.).rgb * k; w += k; } }
  return vec4f(c / w, m.a);
}
fn coc(dep: texture_depth_2d, uv: vec2f, f: vec4f, g: vec4f) -> f32 {
  let z = textureLoad(dep, vec2i(clamp(uv, vec2f(0.), vec2f(.999)) * vec2f(textureDimensions(dep))), 0);
  if (z < .01) { let q = z * 100.; let d = g.x * g.y / (g.y - q * (g.y - g.x)); return f.x * sat((1. / max(d, .08) - 1. / f.y) * .55); }
  if (z >= 1.) { return 0.; } let d = g.z * g.w / (g.w - z * (g.w - g.z)); return f.x * sat((1. / d - 1. / f.z) * .7 - .12);
}`;

export const filmFn = /* wgsl */`fn film(A: texture_2d<f32>, B: texture_2d<f32>, ex: texture_2d<f32>, s: sampler, uv: vec2f, px: vec2f, p0: vec4f, tint: vec4f, lift: vec4f, p1: vec4f, time: f32) -> vec4f {
  // p0: saturation, contrast, vignette, grain   p1: hurt, dim, fade, gamma
  let q = uv - .5; let r = dot(q, q); let ca = q * r * .0045; let ip = vec2i(px); let mx = vec2i(textureDimensions(A)) - 1; let m = textureLoad(A, ip, 0).rgb; let n0 = textureLoad(A, max(ip - vec2i(1, 0), vec2i(0)), 0).rgb; let n1 = textureLoad(A, min(ip + vec2i(1, 0), mx), 0).rgb; let n2 = textureLoad(A, max(ip - vec2i(0, 1), vec2i(0)), 0).rgb; let n3 = textureLoad(A, min(ip + vec2i(0, 1), mx), 0).rgb; let lo = min(m, min(min(n0, n1), min(n2, n3))); let hi = max(m, max(max(n0, n1), max(n2, n3)));
  var c = clamp(m + (m * 4. - n0 - n1 - n2 - n3) * .16, lo - (hi - lo) * .06, hi + (hi - lo) * .06); c.r = mix(c.r, textureSampleLevel(A, s, uv + ca, 0.).r, .5); c.b = mix(c.b, textureSampleLevel(A, s, uv - ca, 0.).b, .5); c = clamp(c, vec3f(0.), vec3f(.985)); c = c / (1. - max(c.r, max(c.g, c.b))); c = max(c, vec3f(0.)) * textureLoad(ex, vec2i(0), 0).r * .8;
  let nite = sat((textureLoad(ex, vec2i(0), 0).g - 2.) / 5.); let bl = textureSampleLevel(B, s, uv, 0.).rgb; c = c * .985 + bl * .055; let l0 = lum(c); c = max(mix(vec3f(l0), c, mix(1., p0.x, .6)), vec3f(0.)); let rods = nite * .65 * (1. - smoothstep(.01, .12, l0)); c = mix(c, l0 * vec3f(.78, 1.02, 1.42), rods); /* what little light there is, is seen without colour, and bluish */ let wide = textureLoad(ex, vec2i(0), 0).g; c *= mix(1., l0 / (l0 + .0013 / max(wide * .4, 1.)), sat(wide - 1.)); /* the blacks stay: only the middle and the glints rise */
  // film curve: soft shoulder per channel with some shared desaturation in the brights
  let pk = max(c.r, max(c.g, c.b)); let over = sat((pk - 1.) / 9.); c = mix(c, vec3f(lum(c)), over * .35); // straight up to a bright grey, so that dark places are exactly as dark as in classic; lamps and highlights roll off
  c = select(.28 + .72 * (1. - exp(-(c - .28) / .72)), c, c < vec3f(.28));
  c = pow(max(c, vec3f(0.)), vec3f(1. / 2.2 * p1.w)); c = (c - .35) * p0.y + .35; c = c * tint.rgb * tint.a + lift.rgb; let l = lum(max(c, vec3f(0.))); c *= 1. - min(p0.z, .5) * .5 * smoothstep(.12, .62, r * 1.3);
  c = mix(c, vec3f(l * .5, l * .05, l * .035), p1.x * smoothstep(.03, .42, r)); c *= 1. - p1.y;
  let g = hash12(px + fract(time * 13.7) * 511.) + hash12(px.yx + fract(time * 7.3) * 317.) - 1.; c += g * .011 * (1. + nite * 1.2) * (.35 + sqrt(max(l, 0.))) * (1. - l * .6); c *= p1.z; return vec4f(max(c, vec3f(0.)) + (hash12(px + 91.) - .5) / 255., 1.);
}`;
