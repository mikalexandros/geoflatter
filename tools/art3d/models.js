// De modellen voor render.js. Y is omhoog, +z is de voorkant, een figuur is ongeveer 2 hoog. Kleuren als #rrggbb.
const LIB = `
float dot2(vec3 v){ return dot(v, v); }
float sph(vec3 p, float r){ return length(p) - r; }
float ell(vec3 p, vec3 r){ float a = length(p/r), b = length(p/(r*r)); return a*(a - 1.)/b; }
float cap(vec3 p, vec3 a, vec3 b, float r){ vec3 q = p - a, d = b - a; return length(q - d*clamp(dot(q, d)/dot(d, d), 0., 1.)) - r; }
float rc(vec3 p, vec3 a, vec3 b, float r1, float r2_){ vec3 ba = b - a, pa = p - a; float h = clamp(dot(pa, ba)/dot(ba, ba), 0., 1.); return (length(pa - ba*h) - mix(r1, r2_, h))*.93; }
float box(vec3 p, vec3 b, float r){ vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float cyl(vec3 p, float h, float r, float e){ vec2 d = vec2(length(p.xz) - r + e, abs(p.y) - h + e); return min(max(d.x, d.y), 0.) + length(max(d, 0.)) - e; }
float tor(vec3 p, float R, float r){ return length(vec2(length(p.xz) - R, p.y)) - r; }
float hose(vec3 p, vec3 a, vec3 b, vec3 c, float r){ float d = 9.; vec3 q = a; for (int i = 1; i < 8; i++){ float t = float(i)/7.; vec3 n = mix(mix(a, b, t), mix(b, c, t), t); d = min(d, cap(p, q, n, r)); q = n; } return d; }
float smin(float a, float b, float k){ float h = clamp(.5 + .5*(b - a)/k, 0., 1.); return mix(b, a, h) - k*h*(1. - h); }
float smax(float a, float b, float k){ return -smin(-a, -b, k); }
M U(M a, M b){ if (a.d < b.d) return a; return b; }
M S(M a, M b, float k){ float h = clamp(.5 + .5*(b.d - a.d)/k, 0., 1.); return M(mix(b.d, a.d, h) - k*h*(1. - h), mix(b.c, a.c, h), mix(b.g, a.g, h), mix(b.e, a.e, h)); }
M cut(M a, float b, vec3 c, float k){ M m = a; m.d = smax(a.d, -b, k); if (-b > a.d - .004){ m.c = c; m.g = .15; m.e = 0.; } return m; }   // hapje eruit, met de kleur van binnen
void ink(inout M m, float d, vec3 c, float g){ if (d < 0.){ m.c = c; m.g = g; m.e = 0.; } }                                              // verf op het oppervlak
float arc(vec2 p, float R, float w, float h){ return p.y > h ? 9. : abs(length(p) - R) - w; }                                          // glimlach: het stuk van een ring onder h
// Kraaloog: glanzend zwart met een vast wit lichtje
M bead(vec3 p, vec3 c, float r){ vec3 q = p - c; M m = M(ell(q, vec3(r*.92, r*1.12, r*.7)), #17151c, .9, 0.); if (length(q.xy - vec2(-.3, .42)*r) < r*.3 && q.z > 0.){ m.c = #ffffff; m.e = .9; } return m; }
// Bol oog: wit met een pupil die kijkt naar l
M ball(vec3 p, vec3 c, float r, vec3 l, float s){ vec3 q = p - c, n = normalize(q), w = normalize(l); M m = M(sph(q, r), #fffdf6, .75, 0.); float a = dot(n, w); if (a > s){ m.c = #17151c; m.g = .9; } if (dot(n, normalize(w + vec3(-.24, .3, 0))) > .975 + .02*(1. - r)){ m.c = #ffffff; m.e = .9; } return m; }
void cheeks(inout M m, vec3 p, vec2 c, float r){ if (p.z > 0. && length((vec2(abs(p.x), p.y) - c)*vec2(1, 1.25)) < r) m.c = mix(m.c, #ff6f86, .6); }
`;
const av = {};
av.angler = `M model(vec3 p){ vec3 q = vec3(abs(p.x), p.yz);
  float b = ell(p - vec3(0, -.1, 0), vec3(.86, .76, .78)); b = smin(b, ell(p - vec3(0, -.52, .2), vec3(.66, .36, .62)), .2);
  M m = M(b, mix(#1f6f8f, #3fb1b5, smoothstep(.1, -.7, p.y)), .55, 0.);
  if (length(fract(p.xy*3.1 + p.z) - .5) < .12 && p.y > .25) m.c = #6fd4cf;
  m = cut(m, ell(p - vec3(0, -.24, .85), vec3(.62, .3, .62)), #4a1030, .05);
  m = U(m, M(ell(p - vec3(0, -.5, .42), vec3(.34, .1, .3)), #ff7a8f, .5, 0.));
  for (int i = 0; i < 3; i++){ float x = .09 + .19*float(i), z = .80 - x*x*.75; m = U(m, M(rc(q, vec3(x, .05 - x*x*.35, z - .03), vec3(x, -.15 - x*x*.25, z + .03), .062, .012), #fff6df, .7, 0.));
    m = U(m, M(rc(q, vec3(x + .06, -.51 + x*x*.3, z - .0), vec3(x + .06, -.31 + x*x*.2, z + .03), .062, .012), #fff6df, .7, 0.)); }
  m = U(m, ball(p, vec3(-.36, .34, .52), .23, vec3(.12, -.05, 1), .82)); m = U(m, ball(p, vec3(.36, .36, .52), .2, vec3(-.15, .1, 1), .82));
  vec3 f = q - vec3(.9, -.18, -.05); f.xy *= r2(.5); m = S(m, M(ell(f, vec3(.3, .2, .07)), #f2994a, .5, 0.), .05);
  m = S(m, M(ell(p - vec3(0, .62, -.25), vec3(.07, .3, .36)), #f2994a, .5, 0.), .05);
  m = U(m, M(hose(p, vec3(0, .55, .1), vec3(0, 1.25, .1), vec3(.12, 1.12, .72), .045), #1f6f8f, .5, 0.));
  return U(m, M(sph(p - vec3(.12, 1.02, .8), .17), #ffe27a, .4, .9)); }`;
av.shroom = `float dt(vec3 n, vec3 d, float s){ return smoothstep(s - .012, s + .012, dot(n, normalize(d))); }
M model(vec3 p){ vec3 q = vec3(abs(p.x), p.yz);
  M m = M(rc(p, vec3(0, -.72, 0), vec3(0, -.1, 0), .47, .36), #fff0d6, .25, 0.);
  if (p.z > 0.) ink(m, arc(p.xy - vec2(0, -.52), .1, .024, -.03), #6b2b2b, .3);
  cheeks(m, p, vec2(.29, -.6), .09);
  m = U(m, bead(q, vec3(.17, -.44, .42), .085));
  vec3 c = p - vec3(0, -.1, 0); float d = ell(c, vec3(1.02, .9, 1.02)); vec3 n = normalize(c*vec3(1, 1.1, 1));
  float w = dt(n, vec3(.1, .9, .6), .955) + dt(n, vec3(-.75, .5, .7), .955) + dt(n, vec3(.75, .32, .8), .968) + dt(n, vec3(.05, .28, 1), .975) + dt(n, vec3(-.8, .9, -.2), .96) + dt(n, vec3(.9, .8, -.1), .95) + dt(n, vec3(-.98, .16, .1), .975);
  d -= .035*w; d = smax(d, -(c.y - .02), .1); vec3 col = mix(#e02f2a, #ffffff, min(w, 1.)); if (c.y < .05 && length(c.xz) < .93) col = #ffdcb4;
  return U(m, M(d, col, .8, 0.)); }`;
av.wisp = `M model(vec3 p){ vec3 q = vec3(abs(p.x), p.yz); float a = atan(p.x, p.z);
  float b = length(vec3(p.x, max(p.y, 0.), p.z)) - .72 + .05*smoothstep(.0, -.8, p.y);
  b = smax(b, -.78 - p.y + .09*sin(a*6.), .08);
  M m = M(b*.8, mix(#3cc7b1, #b9fff0, smoothstep(-.7, .7, p.y)), .55, .12);
  m = U(m, ball(p, vec3(0, .1, .5), .38, vec3(.08, .02, 1), .86));
  if (p.z > 0.) ink(m, arc(p.xy - vec2(0, -.3), .13, .025, -.05), #0f5a52, .3);
  cheeks(m, p, vec2(.4, -.3), .1);
  m = S(m, M(rc(q, vec3(.7, -.2, .1), vec3(.95, -.02, .25), .13, .09), #6fe3cf, .5, .1), .1);
  m = U(m, M(hose(q, vec3(.22, .6, 0), vec3(.3, 1.05, 0), vec3(.62, 1.08, .1), .04), #3cc7b1, .5, 0.));
  return U(m, M(sph(q - vec3(.66, 1.08, .1), .15), #ffe27a, .4, .9)); }`;
av.face = `M model(vec3 p){ float b = sph(p, .95); M m = M(b, mix(#f7a51c, #ffd23f, smoothstep(-.8, .5, p.y)), .75, 0.);
  m = cut(m, ell(p - vec3(.04, -.36, .9), vec3(.5, .3, .4)), #5c1626, .05);
  m = U(m, M(box(p - vec3(-.05, -.12, .82), vec3(.2, .07, .06), .03), #ffffff, .8, 0.));
  float t = ell(p - vec3(.14, -.5, .82), vec3(.24, .17, .26)); t = smin(t, ell(p - vec3(.18, -.72, .93), vec3(.22, .27, .1)), .12);
  M u = M(t, #ff6f86, .7, 0.); if (abs(p.x - .16 - .02*p.y) < .016 && p.y < -.45) u.c = #d2475f; m = U(m, u);
  m = U(m, ball(p, vec3(-.34, .34, .74), .36, vec3(.45, -.35, 1), .84));
  m = U(m, ball(p, vec3(.42, .42, .74), .25, vec3(-.5, .35, 1), .84));
  vec3 e = p - vec3(-.36, .82, .62); e.xy *= r2(-.35); m = U(m, M(cap(e, vec3(-.2, 0, 0), vec3(.2, 0, 0), .06), #8a4a10, .3, 0.));
  e = p - vec3(.44, .82, .56); e.xy *= r2(-.3); return U(m, M(cap(e, vec3(-.15, 0, 0), vec3(.15, 0, 0), .055), #8a4a10, .3, 0.)); }`;
av.snail = `M model(vec3 p){ // kijkt naar links
  vec3 s = p - vec3(.28, .12, 0); float a = atan(s.y, s.x), r = length(s.xy); float w = sin(a + 13.*pow(r + .02, .8));
  M m = M((ell(s, vec3(.74, .74, .5)) - .035*w)*.8, mix(#5a37a8, #a072e8, smoothstep(-.4, .6, w)), .8, 0.);
  vec2 cl = floor(s.xy*8.), ce = fract(s.xy*8.) - .5; if (length(ce) < .2 && fract(sin(dot(cl, vec2(12.9, 78.2)))*437.5) > .74) m.c = #ffe27a;
  float b = rc(p, vec3(-.55, -.72, 0), vec3(.75, -.76, 0), .2, .13); b = smin(b, rc(p, vec3(.7, -.77, 0), vec3(1.05, -.84, 0), .13, .04), .05); b = smin(b, rc(p, vec3(-.62, -.66, 0), vec3(-.72, .05, .02), .21, .27), .14); b = max(b, -.92 - p.y);
  M k = M(b, mix(#7ccf5e, #c6f08a, smoothstep(-.8, .2, p.y)), .55, 0.);
  vec3 f = p - vec3(-.78, .05, .2); if (f.z > -.1) ink(k, arc(f.xy - vec2(-.02, -.06), .11, .022, -.03), #2d5a22, .3);
  m = U(m, k);
  m = U(m, M(min(cap(p, vec3(-.8, .2, .1), vec3(-.98, .72, .16), .05), cap(p, vec3(-.62, .2, .08), vec3(-.5, .54, .16), .05)), #9ade70, .5, 0.));
  m = U(m, ball(p, vec3(-.99, .82, .18), .2, vec3(-.1, 0, 1), .8));
  return U(m, ball(p, vec3(-.47, .62, .18), .16, vec3(-.2, .1, 1), .8)); }`;
av.apple = `M model(vec3 p){ vec3 o = p; p.xz *= 1. + .1*smoothstep(.2, -.9, p.y);
  float b = length(vec2(length(p.xz) - .3, p.y*.94)) - .62; b += .02*cos(atan(p.x, p.z)*5.)*smoothstep(-.2, -.8, p.y);
  M m = M(b*.9, mix(#c9182b, #f0453a, smoothstep(-.6, .5, p.y)), .95, 0.); if (length(p.xz) < .3 && p.y > .2) m.c = mix(#d8b13a, m.c, smoothstep(.05, .28, length(p.xz)));
  float h = min(sph(o - vec3(-.9, .34, .42), .3), min(sph(o - vec3(-1., -.06, .42), .32), sph(o - vec3(-.82, .1, .62), .27)));
  m = cut(m, h, #fff0c4, .015);
  m = U(m, M(ell(o - vec3(-.6, .1, .44), vec3(.05, .08, .05)), #5a2d14, .7, 0.));
  m = U(m, bead(o, vec3(-.06, .04, .9), .1)); m = U(m, bead(o, vec3(.42, .04, .81), .1)); if (o.z > 0.) ink(m, arc(o.xy - vec2(.18, -.12), .13, .026, -.03), #5e0b16, .3);
  m = U(m, M(hose(o, vec3(0, .3, 0), vec3(0, .7, 0), vec3(-.12, .98, 0), .055), #6b3f1d, .3, 0.));
  vec3 l = o - vec3(.3, .82, .04); l.xy *= r2(.45); l.y -= .25*l.x*l.x - .02; float f = max(max(length(l.xz - vec2(0, .28)) - .44, length(l.xz + vec2(0, .28)) - .44), abs(l.y) - .025) - .02;
  M k = M(f*.8, #5fb646, .7, 0.); if (abs(l.z) < .012) k.c = #3b8a2c; return U(m, k); }`;
av.ufo = `M model(vec3 p){ vec3 q = vec3(abs(p.x), p.yz); vec3 s = p - vec3(0, -.3, 0);
  float d = ell(s, vec3(1.15, .3, 1.15)); d = smin(d, ell(s - vec3(0, -.18, 0), vec3(.62, .24, .62)), .12);
  M m = M(d, #c9d3e6, .95, 0.); float r = length(s.xz); if (s.y > .02 && r > .66 && r < .74) m.c = #7d8bab; if (s.y < -.05 && r > .5) m.c = #8a97b8;
  float a = atan(s.x, s.z), k = PI/5., i = floor(a/k + .5); vec3 l = s; l.xz *= r2(i*k); l = s; float an = i*k; l -= vec3(sin(an)*.94, .1, cos(an)*.94);
  float odd = mod(i, 2.); m = U(m, M(sph(l, .1), mix(#ffd23f, #ff5d73, odd), .5, .75));
  m = U(m, M(tor(s - vec3(0, .2, 0), .56, .055), #5b688c, .9, 0.));
  vec3 g = p - vec3(0, .32, 0); float h = ell(g, vec3(.52, .46, .46)); h = smin(h, ell(g - vec3(0, -.32, 0), vec3(.34, .3, .32)), .1);
  M t = M(h, mix(#59b845, #a7ee6d, smoothstep(-.3, .4, g.y)), .6, 0.); if (g.z > 0.) ink(t, arc(g.xy - vec2(0, -.16), .1, .022, -.03), #1d4a1a, .3);
  m = U(m, t); vec3 e = q - vec3(.22, .37, .38); e.xy *= r2(.45); M y = M(ell(e, vec3(.13, .19, .09)), #15131b, 1., 0.); if (length(e.xy - vec2(-.03, .08)) < .04){ y.c = #ffffff; y.e = .9; } m = U(m, y);
  m = U(m, M(cap(q, vec3(.2, .68, 0), vec3(.36, .98, .05), .035), #7ccf5e, .5, 0.));
  m = U(m, M(sph(q - vec3(.37, 1.02, .05), .1), #ffe27a, .4, .85));
  return U(m, M(ell(s - vec3(0, -.4, 0), vec3(.34, .12, .34)), #8ff5ff, .3, .95)); }`;
av.duck = `M model(vec3 p){ // kijkt schuin naar links
  p.xz *= r2(.55); vec3 q = vec3(p.x, p.y, abs(p.z));
  float b = ell(p - vec3(.12, -.48, 0), vec3(.86, .5, .62)); b = smin(b, rc(p, vec3(.72, -.3, 0), vec3(1.05, .12, 0), .25, .06), .2); b = smax(b, -.9 - p.y, .1);
  b = smin(b, sph(p - vec3(-.32, .34, 0), .5), .12);
  M m = M(b, mix(#f5a30f, #ffd935, smoothstep(-.9, .2, p.y)), .95, 0.);
  vec3 w = q - vec3(.24, -.38, .58); w.xy *= r2(-.25); m = S(m, M(ell(w, vec3(.42, .26, .1)), #ffc21f, .9, 0.), .05);
  float k = ell(p - vec3(-.84, .27, 0), vec3(.27, .075, .24)); k = min(k, ell(p - vec3(-.8, .16, 0), vec3(.2, .06, .19))); m = S(m, M(k, #f4661b, .85, 0.), .02);
  vec3 e = q; e = vec3(-(q.z - .3), q.y - .48, -(q.x + .62)); vec3 c = vec3(-.62, .47, .33); M y = M(sph(q - c, .1), #17151c, 1., 0.); if (length(p - c*vec3(1, 1, sign(p.z)) - vec3(-.06, .06, .06*sign(p.z))) < .055){ y.c = #ffffff; y.e = .9; } m = U(m, y);
  return U(m, M(rc(p, vec3(-.3, .8, 0), vec3(-.12, .98, 0), .09, .04), #ffc21f, .9, 0.)); }`;
av.cactus = `float rib(vec3 p, float r){ return -.022*cos(atan(p.x, p.z)*9.); }
M model(vec3 p){ vec3 q = vec3(abs(p.x), p.yz); float b = cap(p, vec3(0, -.5, 0), vec3(0, .42, 0), .42) + rib(p, .4);
  b = smin(b, hose(p, vec3(.3, -.12, 0), vec3(.86, -.16, 0), vec3(.8, .36, 0), .16), .06); b = smin(b, hose(p, vec3(-.3, -.3, 0), vec3(-.84, -.34, 0), vec3(-.78, .1, 0), .15), .06);
  M m = M(b*.85, mix(#2f8f4a, #63c866, smoothstep(-.03, .03, -rib(p, .4))), .45, 0.);
  if (p.z > 0.) ink(m, arc(p.xy - vec2(.02, -.02), .13, .026, -.04), #123d20, .3);
  float g = min(ell(q - vec3(.2, .26, .4), vec3(.2, .145, .09)), box(p - vec3(0, .33, .43), vec3(.32, .03, .04), .02)); g = min(g, cap(q, vec3(.38, .33, .36), vec3(.44, .34, 0), .03)); M s = M(g, #17151c, 1., 0.); if (abs(q.x*.8 + p.y - .47) < .02 && p.y < .32) s.c = #8f9bb5; m = U(m, s);
  vec3 f = p - vec3(.08, .9, .05); float a = atan(f.x, f.z), k = PI*2./6., i = floor(a/k + .5)*k; vec3 pe = f - vec3(sin(i)*.16, 0, cos(i)*.16); m = U(m, M(sph(pe, .11), #ff5d8a, .5, 0.)); m = U(m, M(sph(f - vec3(0, .06, 0), .1), #ffd23f, .4, 0.));
  vec3 t = p - vec3(0, -.82, 0); float r = .46 + .16*t.y; float po = max(length(t.xz) - r, abs(t.y) - .26) - .02; po = min(po, cyl(t - vec3(0, .24, 0), .09, .58, .04));
  return U(m, M(po*.9, #d0673a, .3, 0.)); }`;
av.owl = `M model(vec3 p){ vec3 q = vec3(abs(p.x), p.yz);
  float b = ell(p - vec3(0, -.08, 0), vec3(.8, .92, .7)); b = smin(b, rc(q, vec3(.42, .6, .05), vec3(.62, 1.02, .08), .17, .03), .16);
  M m = M(b, mix(#7a4a2b, #a8683a, smoothstep(-.8, .8, p.y)), .35, 0.);
  vec2 s = p.xy - vec2(0, -.52); if (p.z > .1 && length(s*vec2(1, .8)) < .5){ m.c = #ffe3b8; vec2 g = s*vec2(5., 6.); g.x += .5*mod(floor(g.y), 2.); vec2 f = fract(g) - vec2(.5, .75); if (abs(length(f) - .4) < .09 && f.y < .0) m.c = #d99a5b; }
  vec3 d = q - vec3(.33, .3, .52); d.xz *= r2(.25); m = S(m, M(ell(d, vec3(.38, .38, .13)), #ffe3b8, .3, 0.), .03);
  m = U(m, ball(q, vec3(.31, .3, .54), .27, vec3(-.12, 0, 1), .6)); { vec3 e = q - vec3(.31, .3, .54); float a = dot(normalize(e), normalize(vec3(-.12, 0, 1))); if (m.d == sph(e, .27) && a < .84 && m.e < .5){ m.c = #ffc426; } }
  m = U(m, M(rc(p, vec3(0, .16, .74), vec3(0, -.04, .84), .1, .02), #f4861b, .7, 0.));
  vec3 w = q - vec3(.76, -.2, .02); w.xy *= r2(-.18); m = S(m, M(ell(w, vec3(.16, .5, .38)), #633a22, .35, 0.), .04);
  return U(m, M(min(cap(q, vec3(.18, -.97, .35), vec3(.16, -.98, .52), .075), cap(q, vec3(.3, -.97, .33), vec3(.36, -.98, .48), .075)), #f4861b, .6, 0.)); }`;
av.ghost = `M model(vec3 p){ vec3 q = vec3(abs(p.x), p.yz); float a = atan(p.x, p.z), r = mix(.66, .8, smoothstep(.28, -.9, p.y)) + .045*sin(a*7.)*smoothstep(-.1, -.8, p.y);
  float b = length(vec3(p.x, max(p.y - .28, 0.), p.z)) - r; b = smax(b*.85, -.86 - p.y + .06*sin(a*7. + 1.), .1);
  b = smin(b, rc(p, vec3(-.55, -.1, .2), vec3(-1.02, .3, .3), .2, .13), .14); b = smin(b, rc(p, vec3(.55, -.1, .2), vec3(1.0, -.06, .42), .2, .13), .14);
  M m = M(b, mix(#c9d6f7, #ffffff, smoothstep(-.8, .1, p.y)), .5, .04);
  m = cut(m, ell(p - vec3(0, -.12, .74), vec3(.17, .22, .26)), #3a1b3f, .03); m = U(m, M(ell(p - vec3(0, -.26, .6), vec3(.13, .09, .16)), #ff6f86, .6, 0.));
  cheeks(m, p, vec2(.38, .1), .1); return U(m, bead(q, vec3(.22, .32, .6), .125)); }`;
av.robot = `M model(vec3 p){ vec3 q = vec3(abs(p.x), p.yz); vec3 b = p - vec3(0, -.18, 0);
  M m = M(box(b, vec3(.78, .68, .58), .2), mix(#1f8f95, #4fd0c4, smoothstep(-.8, .5, p.y)), .7, 0.);
  if (b.z > .4 && max(abs(b.x) - .62, abs(b.y) - .52) < 0. && max(abs(b.x) - .6, abs(b.y) - .5) > -.005) m.c = #14666c;
  vec3 o = q - vec3(.66, -.72, .56); m = U(m, M(sph(q - vec3(.62, .34, .52), .06), #d5e2ea, 1., 0.));
  vec3 x = vec3(p.y - .02, p.z, p.x); vec3 r = p.xzy - vec3(-.27, .56, .04); m = U(m, M(tor(r, .24, .06), #e8eef4, .95, 0.)); m = U(m, M(ell(p - vec3(-.27, .04, .53), vec3(.22, .22, .12)), #ffc426, .8, .5)); m = U(m, M(ell(p - vec3(-.25, .03, .63), vec3(.09, .09, .05)), #17151c, 1., 0.));
  r = p.xzy - vec3(.32, .56, .07); m = U(m, M(tor(r, .16, .05), #e8eef4, .95, 0.)); m = U(m, M(ell(p - vec3(.32, .07, .54), vec3(.15, .15, .1)), #ff5d73, .8, .5)); m = U(m, M(ell(p - vec3(.33, .06, .62), vec3(.06, .06, .04)), #17151c, 1., 0.));
  M g = M(box(p - vec3(0, -.5, .56), vec3(.36, .12, .06), .05), #22303a, .6, 0.); if (max(abs(p.x) - .32, abs(p.y + .5) - .085) < 0. && abs(fract(p.x*6.2 + .5) - .5) > .1 && abs(p.y + .5) > .012) g.c = #f7fbff; m = U(m, g);
  m = U(m, M(cap(q, vec3(.78, -.15, 0), vec3(.92, -.15, 0), .2), #ffb52e, .7, 0.));
  m = U(m, M(cap(p, vec3(0, .5, 0), vec3(0, .82, 0), .055), #d5e2ea, .95, 0.)); m = U(m, M(cyl(p - vec3(0, .54, 0), .06, .2, .03), #ffb52e, .7, 0.));
  return U(m, M(sph(p - vec3(0, .95, 0), .17), #ffe27a, .5, .8)); }`;
av.skull = `M model(vec3 p){ vec3 q = vec3(abs(p.x), p.yz);
  float b = ell(p - vec3(0, .2, -.05), vec3(.86, .76, .82)); b = smin(b, box(p - vec3(0, -.52, .16), vec3(.44, .32, .42), .16), .16);
  M m = M(b, mix(#e2cfae, #fff8e6, smoothstep(-.8, .4, p.y)), .55, 0.);
  vec3 e = q - vec3(.35, .06, .74); e.xy *= r2(-.2); m = cut(m, ell(e, vec3(.25, .27, .34)), #2a1822, .05);
  m = cut(m, rc(q, vec3(.0, -.16, .86), vec3(.07, -.3, .82), .05, .07), #2a1822, .02);
  if (p.z > .2 && p.y < -.48){ float t = abs(fract(p.x*5. + .5) - .5); if (t > .455 && p.y > -.8) m.c = #5a4238; if (abs(p.y + .63) < .016 && abs(p.x) < .42) m.c = #5a4238; if (p.x > .1 && p.x < .3 && p.y > -.61){ m.c = #ffb921; m.g = 1.; } if (p.x > .285 && p.x < .305) m.c = #5a4238; }
  vec2 k = p.xy - vec2(-.3, .72); if (p.z > 0. && abs(k.x - .06*sign(sin(k.y*22.))*abs(fract(k.y*3.5) - .5)*2.) < .014 && abs(k.y) < .2) m.c = #8a6f58;
  return U(m, M(sph(p - vec3(.33, .05, .62), .1), #ffd23f, .5, .9)); }`;
av.toast = `float br(vec2 p){ p.x = abs(p.x); vec2 d = abs(p - vec2(0, -.18)) - vec2(.62, .6); float b = length(max(d, 0.)) + min(max(d.x, d.y), 0.) - .1; float t = length((p - vec2(.42, .5))*vec2(1., 1.1)) - .4; vec2 e = abs(p - vec2(0, .55)) - vec2(.42, .28); return smin(b, min(t, length(max(e, 0.)) + min(max(e.x, e.y), 0.) - .06), .06); }
M model(vec3 p){ vec3 q = vec3(abs(p.x), p.yz); float s = br(p.xy); vec2 w = vec2(s + .06, abs(p.z) - .2 + .06); float d = min(max(w.x, w.y), 0.) + length(max(w, 0.)) - .06;
  M m = M(d*.9, #b8702e, .35, 0.); if (s < -.075) m.c = mix(#ffdf9f, #f6c176, .5 + .5*sin(p.x*9. + sin(p.y*13.)*2.)*.5);
  vec3 b = p - vec3(.04, .5, .26); b.xy *= r2(.16); float u = box(b, vec3(.28, .2, .08), .06); u = smin(u, ell(p - vec3(-.12, .27, .19), vec3(.13, .16, .05)), .08); u = smin(u, ell(p - vec3(.2, .3, .19), vec3(.09, .12, .05)), .06); m = U(m, M(u, #ffd935, .95, 0.));
  cheeks(m, p, vec2(.44, -.26), .1); if (p.z > .1) ink(m, arc(p.xy - vec2(0, -.24), .16, .03, -.03), #5e2f14, .3);
  m = U(m, bead(q, vec3(.27, -.07, .22), .1));
  m = U(m, M(min(cap(q, vec3(.27, -.8, 0), vec3(.29, -1.02, 0), .07), cap(q, vec3(.29, -1.06, 0), vec3(.32, -1.06, .14), .085)), #d0673a, .5, 0.)); return m; }`;
av.octo = `M model(vec3 p){ vec3 q = vec3(abs(p.x), p.yz); float b = ell(p - vec3(0, .02, 0), vec3(.68, .64, .62));
  float a = atan(p.x, p.z), k = PI/4., i = floor(a/k)*k + k*.5; vec3 t = p; t.xz *= r2(-i); t = vec3(dot(p.xz, vec2(cos(i), -sin(i))), p.y, dot(p.xz, vec2(sin(i), cos(i)))); 
  float l = hose(t, vec3(0, -.3, .3), vec3(0, -.95, .5), vec3(0, -.8, .98), .15); l = min(l, hose(t, vec3(0, -.8, .98), vec3(0, -.72, 1.12), vec3(0, -.6, 1.02), .1)); b = smin(b, l, .12);
  M m = M(b*.85, mix(#c22e63, #ff7c93, smoothstep(-.8, .5, p.y)), .7, 0.); if (length(t.xy - vec2(0, -.7)) < .5 && t.z > .72 && length(fract(t.xz*vec2(3.4, 5.) + vec2(.5, 0)) - .5) < .2 && p.y < -.72) m.c = #ffd0d6;
  m = U(m, bead(q, vec3(.24, .08, .57), .125)); if (p.z > 0.) ink(m, arc(p.xy - vec2(0, -.1), .1, .024, -.03), #5e0f2c, .3); cheeks(m, p, vec2(.42, -.1), .09);
  vec3 o = p.xzy - vec3(.24, .62, .08); m = U(m, M(tor(o, .21, .032), #ffc426, 1., 0.)); m = U(m, M(hose(p, vec3(.45, .05, .55), vec3(.6, -.2, .5), vec3(.5, -.42, .4), .016), #ffc426, 1., 0.));
  vec3 h = p - vec3(-.16, .62, 0); h.xy *= r2(-.24); M z = M(min(cyl(h, .045, .52, .03), cyl(h - vec3(0, .3, 0), .3, .33 + .06*h.y, .04)), #24222d, .85, 0.); if (h.y > .06 && h.y < .19) z.c = #ffc426; return U(m, z); }`;
av.onion = `M model(vec3 p){ vec3 q = vec3(abs(p.x), p.yz); float a = atan(p.x, p.z); vec3 s = p - vec3(0, -.22, 0);
  float b = ell(s, vec3(.88, .74, .84)); b = smin(b, rc(p, vec3(0, .35, 0), vec3(0, .74, 0), .26, .1), .22); b += .012*cos(a*12.)*smoothstep(-.9, -.3, p.y);
  M m = M(b*.9, mix(mix(#a3386f, #d868a0, .5 + .5*cos(a*12.)), #fff0d0, smoothstep(.25, .75, p.y)), .7, 0.);
  m = U(m, M(min(hose(p, vec3(0, .7, 0), vec3(0, 1.0, 0), vec3(.3, 1.16, .05), .055), min(hose(p, vec3(0, .7, 0), vec3(0, 1.0, 0), vec3(-.3, 1.1, .05), .055), hose(p, vec3(0, .7, 0), vec3(.02, 1., 0), vec3(.0, 1.3, .08), .055))), #5fb646, .5, 0.));
  for (int i = 0; i < 1; i++){ m = U(m, M(cap(p, vec3(0, -.92, 0), vec3(0, -1., 0), .1), #e8d3a0, .2, 0.)); }
  vec3 e = q - vec3(.28, -.12, .76); m = U(m, bead(q, vec3(.28, -.12, .74), .115)); vec3 w = q - vec3(.3, .08, .76); w.xy *= r2(.45); m = U(m, M(cap(w, vec3(-.11, 0, 0), vec3(.11, 0, 0), .035), #5a1638, .3, 0.));
  vec2 f = vec2(p.x, -(p.y + .52)); if (p.z > 0.) ink(m, arc(f, .12, .026, -.03), #5a1638, .3);
  M t = M(rc(q, vec3(.36, -.48, .78), vec3(.32, -.24, .84), .1, .025), #6fd0ff, 1., .15); return U(m, t); }`;
av.gnome = `M model(vec3 p){ vec3 q = vec3(abs(p.x), p.yz); 
  M m = M(rc(p, vec3(0, -.62, 0), vec3(0, -.2, 0), .56, .42), #2f6fc4, .4, 0.);
  float d = ell(p - vec3(0, -.42, .3), vec3(.5, .56, .36)); d = smin(d, rc(p, vec3(0, -.6, .42), vec3(0, -1.0, .5), .24, .04), .16); d += .018*sin(p.x*16. + sin(p.y*7.)*1.4)*smoothstep(.1, -.3, p.y);
  m = U(m, M(d*.85, #fff8ea, .25, 0.));
  m = U(m, M(rc(q, vec3(.1, -.2, .66), vec3(.42, -.3, .56), .11, .03), #ffffff, .25, 0.));
  m = U(m, M(sph(p - vec3(0, -.06, .66), .19), #ffb08a, .55, 0.));
  float h = rc(p, vec3(0, .12, 0), vec3(.04, .66, 0), .6, .26); h = smin(h, rc(p, vec3(.04, .66, 0), vec3(.34, 1.12, .05), .25, .09), .08); h = smax(h, -p.y + .02, .06); float f = tor(p - vec3(0, .06, .02), .56, .11);
  M z = M(min(h, f), #d92f36, .4, 0.); if (f < h) z.c = #b81f2a; if (f > h && length(p.xy - vec2(-.2, .45)) < .11 && p.z > 0.) z.c = #ffd23f; if (f > h && length(p.xy - vec2(.2, .36)) < .08 && p.z > 0.) z.c = #ffd23f; m = U(m, z);
  m = U(m, M(rc(q, vec3(.5, -.4, .05), vec3(.62, -.72, .22), .15, .12), #2f6fc4, .4, 0.)); m = U(m, M(sph(q - vec3(.63, -.78, .26), .14), #ffb08a, .5, 0.));
  return U(m, M(ell(q - vec3(.28, -1.08, .22), vec3(.24, .14, .34)), #4a2d1c, .6, 0.)); }`;
av.clog = `M model(vec3 p){ // neus naar links
  p.xz *= r2(.3); vec3 q = vec3(p.x, p.y, abs(p.z));
  float b = ell(p - vec3(-.42, -.58, 0), vec3(.62, .4, .46)); b = smin(b, ell(p - vec3(.55, -.46, 0), vec3(.5, .5, .42)), .3); b = smin(b, rc(p, vec3(-.85, -.55, 0), vec3(-1.12, -.24, 0), .22, .07), .16);
  b = smin(b, box(p - vec3(.0, -.84, 0), vec3(.84, .12, .34), .08), .08); b = smax(b, -.94 - p.y, .04); b = max(b, -max(max(abs(p.x - .06) - .2, -.86 - p.y - .0), p.y + .86));
  M m = M(b, mix(#e58f0c, #ffcb30, smoothstep(-.9, -.3, p.y)), .85, 0.);
  m = cut(m, ell(p - vec3(.52, .02, 0), vec3(.44, .42, .3)), #8a4a12, .06);
  vec2 f = p.xy - vec2(-.42, -.5); float a = atan(f.x, f.y), r = length(f); if (q.z > .2){ if (r < .2*sqrt(abs(cos(a*2.5))) + .02) m.c = #d92f36; if (r < .06) m.c = #fff3cf; if (abs(p.y + .8) < .025) m.c = #d92f36; }
  m = U(m, M(ell(p - vec3(.52, -.22, 0), vec3(.4, .1, .27)), #4a2d1c, .1, 0.));
  m = U(m, M(hose(p, vec3(.5, -.25, 0), vec3(.48, .2, 0), vec3(.4, .5, 0), .055), #4aa03a, .4, 0.));
  vec3 l = p - vec3(.74, .14, .03); l.xy *= r2(-.4); m = U(m, M(ell(l, vec3(.1, .42, .06)), #5fb646, .5, 0.)); l = p - vec3(.24, .06, .1); l.xy *= r2(.45); m = U(m, M(ell(l, vec3(.09, .3, .06)), #5fb646, .5, 0.));
  vec3 t = p - vec3(.38, .74, 0); float an = atan(t.x, t.z), k = PI*2./6., i = floor(an/k + .5)*k; vec3 c = t - vec3(sin(i), 0, cos(i))*.15; float u = ell(c, vec3(.2, .36, .2));
  return U(m, M(u*.9, mix(#c21d3c, #ff5470, smoothstep(-.25, .3, t.y)), .65, 0.)); }`;
av.jelly = `M model(vec3 p){ vec3 q = vec3(abs(p.x), p.yz); vec3 s = p - vec3(0, .22, 0); float a = atan(p.x, p.z);
  float d = ell(s, vec3(.92, .84, .92)); d = smax(d, -s.y - .1 + .06*cos(a*10.), .12); 
  M m = M(d*.85, mix(#e0569f, #ffb3dc, smoothstep(-.2, .7, s.y)), .95, .1); if (length(fract(vec2(a*1.6, s.y*3.2)) - .5) < .16 && s.y > .38) m.c = #ffe0f2;
  for (int i = 0; i < 6; i++){ float f = float(i), an = f*PI/3. + .5; vec2 c = vec2(sin(an), cos(an))*.46; vec3 t = p; t.x += .09*sin(p.y*6. + f*1.7); t.z += .06*cos(p.y*5. + f); float L = -.72 - .22*mod(f, 2.); m = S(m, M(rc(t, vec3(c.x, .1, c.y), vec3(c.x*1.08, L, c.y*1.08), .125, .05)*.8, mix(#ffb3dc, #b06be0, smoothstep(-.1, -.8, p.y)), .7, .08), .05); }
  m = U(m, bead(q, vec3(.27, .44, .84), .115)); if (p.z > 0.) ink(m, arc(p.xy - vec2(0, .34), .12, .027, -.03), #7a1b52, .3); cheeks(m, p, vec2(.46, .3), .09); return m; }`;
av.clops = `M model(vec3 p){ vec3 q = vec3(abs(p.x), p.yz);
  float b = box(p - vec3(0, -.2, 0), vec3(.8, .72, .62), .46); b = smin(b, ell(p - vec3(0, .2, 0), vec3(.7, .6, .58)), .2); b += .008*sin(p.x*26.)*sin(p.y*26.)*sin(p.z*26.);
  M m = M(b*.9, mix(#5b3bb5, #9a72f0, smoothstep(-.8, .7, p.y)), .45, 0.);
  m = cut(m, ell(p - vec3(0, -.44, .66), vec3(.42, .17, .3)), #3a0f2c, .03);
  m = U(m, M(min(rc(q, vec3(.25, -.32, .61), vec3(.24, -.49, .66), .075, .015), rc(q, vec3(.09, -.32, .64), vec3(.09, -.42, .67), .06, .02)), #fff6df, .8, 0.));
  M y = ball(p, vec3(0, .22, .42), .4, vec3(.05, -.02, 1), .92); if (y.c.x > .5 && y.e < .5 && dot(normalize(p - vec3(0, .22, .42)), normalize(vec3(.05, -.02, 1))) > .8) y.c = #39b86a; m = U(m, y);
  vec3 l = p - vec3(0, .25, .42); m = U(m, M(smax(sph(l, .445), -(l.y - .16 + .0*l.x), .02), #7a55d6, .45, 0.));
  m = U(m, M(rc(q, vec3(.5, .52, 0), vec3(.82, 1.06, .02), .19, .03), #ffc94a, .7, 0.));
  m = S(m, M(rc(q, vec3(.78, -.3, .1), vec3(.98, -.62, .28), .17, .15), #7a55d6, .45, 0.), .08);
  return U(m, M(ell(q - vec3(.36, -.96, .16), vec3(.26, .15, .34)), #5b3bb5, .45, 0.)); }`;
av.cloud = `M model(vec3 p){ vec3 q = vec3(abs(p.x), p.yz); vec3 s = p - vec3(0, .22, 0);
  float b = sph(s - vec3(-.02, .22, 0), .56); b = smin(b, sph(s - vec3(-.56, -.06, .02), .42), .1); b = smin(b, sph(s - vec3(.55, 0, .02), .46), .1); b = smin(b, ell(s - vec3(0, -.2, .1), vec3(.8, .36, .46)), .1); b = smin(b, sph(s - vec3(.3, .42, -.1), .38), .06);
  M m = M(b, mix(#a9c4ee, #ffffff, smoothstep(-.5, .15, s.y)), .35, .05);
  m = U(m, bead(q, vec3(.22, .24, .58), .1)); if (p.z > 0.) ink(m, arc(p.xy - vec2(0, .14), .12, .026, -.03), #33446b, .3); cheeks(m, p, vec2(.42, .1), .1);
  m = U(m, M(cap(q, vec3(.27, -.1, .05), vec3(.27, -.6, .05), .075), #8fb0e6, .4, 0.));
  float t = cap(q, vec3(.27, -.62, .05), vec3(.27, -.86, .05), .16); t = smin(t, ell(q - vec3(.28, -.92, .2), vec3(.19, .16, .32)), .08); t = max(t, -1.02 - p.y); t = min(t, tor(q - vec3(.27, -.56, .05), .14, .05)); M z = M(t, #ffc21f, .95, 0.); if (p.y < -.96) z.c = #c98a0a; return U(m, z); }`;

// ---------- Pinnetje: vijf buien, zelfde lijf. K0 = de stand, T loopt van 0 tot 1 ----------
const pin = body => `
vec3 pinC(){ return A; }
// Lijf in eigen assen: bol boven, punt onder, wit gezichtsvlak zoals het gat in een kaartpin
M torso(vec3 p, vec3 col){ float b = rc(p, vec3(0, .42, 0), vec3(0, -.52, 0), .66, .07); b = smin(b, sph(p - vec3(0, .42, 0), .66), .1);
  M m = M(b, col, .95, 0.); float f = length(p.xy - vec2(0, .44)); vec3 r = p.xzy - vec3(0, .5, .44); 
  m = S(m, M(ell(p - vec3(0, .44, .47), vec3(.47, .47, .235)), #fff7ea, .5, 0.), .015); return m; }
M glove(vec3 p, vec3 h){ return M(min(sph(p - h, .15), tor((p - h).xzy*1., .0, .15)), #ffc94a, .6, 0.); }
M arm(M m, vec3 p, float s, vec3 el, vec3 h, vec3 col){ m = S(m, M(hose(p, vec3(s*.56, .2, .02), el, h, .07), col*.8, .6, 0.), .03); return U(m, M(sph(p - h, .155), #ffc94a, .6, 0.)); }
M leg(M m, vec3 p, vec3 hip, vec3 f, vec3 col){ m = S(m, M(hose(p, hip, mix(hip, f, .5) + vec3(sign(f.x)*.08, 0, .1), f + vec3(0, .08, 0), .08), col*.8, .6, 0.), .03); vec3 s = p - f; float d = ell(s - vec3(0, .04, .1), vec3(.17, .13, .27)); d = smax(d, -s.y - .03, .02); M z = M(d, #ffc94a, .7, 0.); if (s.y < .0) z.c = #fff7ea; return U(m, z); }
void smile(inout M m, vec3 p, vec2 c, float r, float w){ if (p.z > .4) ink(m, arc(p.xy - c, r, w, -.02), #2a1518, .4); }
${body}`;
const mood = {};
mood.smile = pin(`M model(vec3 p){ float t = T*2.*PI, h = max(0., sin(t))*.42, sq = 1. - .10*max(0., -sin(t)); vec3 col = pinC(); p.y /= sq;
  vec3 b = p - vec3(0, h, 0); b.xy *= r2(.09*sin(t)); M m = torso(b, col); vec3 q = vec3(abs(b.x), b.yz);
  m = U(m, bead(q, vec3(.17, .54, .69), .1)); cheeks(m, b, vec2(.31, .36), .07);
  if (b.z > .4){ vec2 f = b.xy - vec2(0, .38); if (f.y < 0. && length(f) < .19){ m.c = f.y < -.09 ? #ff6f86 : #5c1626; } }
  float w = sin(t*2.); m = arm(m, b, 1., vec3(1.05, .25, .1), vec3(.98 + .2*w, 1.0, .2), col); m = arm(m, b, -1., vec3(-.98, .3 + h*.6, .1), vec3(-.86, -.12 + 1.3*h, .25), col);
  m = leg(m, p, vec3(.12, -.28 + h, 0), vec3(.24, -1.02 + h*1.05, .02), col); return leg(m, p, vec3(-.12, -.28 + h, 0), vec3(-.24, -1.02 + h*.8, .02), col); }`);
mood.laugh = pin(`M model(vec3 p){ float t = T*2.*PI, j = abs(sin(t*2.)); vec3 col = pinC(); vec3 b = p - vec3(-.02, .05*j, 0); b.y += .3; b.xy *= r2(-.20 + .05*sin(t)); b.yz *= r2(.22 + .08*j); b.y -= .3;
  M m = torso(b, col); vec3 q = vec3(abs(b.x), b.yz);
  if (b.z > .4){ vec2 e = q.xy - vec2(.2, .5); if (arc(vec2(e.x, -e.y), .1, .03, .0) < 0.) m.c = #2a1518; vec2 f = b.xy - vec2(0, .42); float o = .25 + .03*j; if (f.y < 0. && length(f*vec2(1, .95)) < o){ m.c = length(f - vec2(0, -.22)) < .13 ? #ff6f86 : #5c1626; if (f.y > -.05) m.c = #ffffff; } }
  m = arm(m, b, -1., vec3(-1.05, -.05, .3), vec3(-.32, -.16 + .04*j, .56), col); m = arm(m, b, 1., vec3(1.1, .1, .15), vec3(.98, .82 + .16*j, .3), col);
  float u = fract(T*2.); for (int i = 0; i < 2; i++){ float k = fract(T*2. + .5*float(i)), s = i == 0 ? -1. : 1.; vec3 c = vec3(s*(.5 + .6*k), .72 + .5*k - 1.0*k*k, .5); m = U(m, M(sph(b - c, .085*(1. - k*.7)), #6fd0ff, 1., .2)); }
  m = leg(m, p, vec3(.12, -.28, 0), vec3(.26, -1.02 + .14*max(0., sin(t)), .06), col); return leg(m, p, vec3(-.12, -.28, 0), vec3(-.24, -1.02, .02), col); }`);
mood.cry = pin(`M model(vec3 p){ float t = T*2.*PI, j = sin(t*2.); vec3 col = pinC(); vec3 b = p - vec3(0, -.05 + .035*j, 0); b.yz *= r2(-.10 - .05*j);
  M m = torso(b, col); vec3 q = vec3(abs(b.x), b.yz);
  if (b.z > .4){ vec2 e = q.xy - vec2(.2, .56); if (arc(e, .1, .028, .0) < 0.) m.c = #2a1518; vec2 r = q.xy - vec2(.2, .72); if (abs(r.y + r.x*.5) < .026 && abs(r.x) < .1) m.c = #2a1518; vec2 f = b.xy - vec2(0, .18); f.x += .012*sin(b.y*40. + t*4.); if (f.y > 0. && length(f*vec2(1, 1.1)) < .17) m.c = f.y < .06 ? #ff6f86 : #5c1626; }
  m = arm(m, b, 1., vec3(.92, -.2, .1), vec3(.74, -.42 + .05*j, .3), col); m = arm(m, b, -1., vec3(-.92, -.2, .1), vec3(-.74, -.42 - .05*j, .3), col);
  for (int i = 0; i < 5; i++){ float k = fract(T*2. + float(i)*.2); vec3 c = vec3(.28 + .86*k, .56 + .85*k - 2.3*k*k, .66 - .1*k), w = vec3(abs(p.x), p.yz) - c; m = U(m, M(sph(w, .1 - .02*k), #5cc3ff, 1., .15)); }
  m = U(m, M(ell(p - vec3(0, -1.08, .06), vec3(1.0 + .05*j, .07, .62)), #5cc3ff, 1., .1));
  m = leg(m, p, vec3(.12, -.3, 0), vec3(.24, -1.0, .06), col); return leg(m, p, vec3(-.12, -.3, 0), vec3(-.24, -1.0, .06), col); }`);
mood.angry = pin(`M model(vec3 p){ float t = T*2.*PI, k = max(0., sin(t)), z = sin(t*8.)*.022; vec3 col = mix(pinC(), #b80d12, .72); vec3 b = p - vec3(z, 0, 0); b.yz *= r2(-.13); b.xy *= r2(.05*sin(t));
  M m = torso(b, col); vec3 q = vec3(abs(b.x), b.yz); if (b.z > .4 && m.c.y > .7) m.c = mix(m.c, #ff9a7a, .35*smoothstep(.2, .8, b.y));
  m = U(m, bead(q, vec3(.18, .46, .69), .085)); vec3 w = q - vec3(.2, .62, .71); w.xy *= r2(-.5); m = U(m, M(cap(w, vec3(-.13, 0, 0), vec3(.13, 0, 0), .045), #2a1518, .4, 0.));
  if (b.z > .4 && max(abs(b.x) - .17, abs(b.y - .25) - .065) < 0.){ m.c = #ffffff; if (abs(b.y - .25) < .012 || abs(fract(b.x*9. + .5) - .5) > .42 || max(abs(b.x) - .15, abs(b.y - .25) - .045) > 0.) m.c = #2a1518; }
  m = arm(m, b, 1., vec3(1.12, .12, .1), vec3(.96, -.3 + .1*sin(t*4.), .35), col); m = arm(m, b, -1., vec3(-1.12, .12, .1), vec3(-.96, -.3 - .1*sin(t*4.), .35), col);
  for (int i = 0; i < 3; i++){ float u = fract(T*2. + float(i)/3.); vec3 c = vec3(.66 + .42*u, .82 + .5*u, 0), v = vec3(abs(p.x), p.yz) - c; m = U(m, M(sph(v, .15*sin(PI*min(1., u*1.05 + .05))), #c3cfe2, .2, .2)); }
  m = leg(m, p, vec3(.12, -.28, 0), vec3(.3, -1.02 + .34*k, .02 + .12*k), col); return leg(m, p, vec3(-.12, -.28, 0), vec3(-.28, -1.02, .02), col); }`);
mood.dance = pin(`M model(vec3 p){ float t = T*2.*PI, c = cos(t), s = c/sqrt(c*c + .12)*1.06, j = abs(sin(t)); vec3 col = pinC(); vec3 b = p - vec3(.14*s, -.08*(1. - j), 0); b.xy *= r2(-.17*s); b.xz *= r2(.22*s);
  M m = torso(b, col); vec3 q = vec3(abs(b.x), b.yz);
  float g = min(box(q - vec3(.19, .52, .69), vec3(.17, .11, .05), .045), box(b - vec3(0, .59, .69), vec3(.4, .028, .045), .02)); M z = M(g, #17151c, 1., 0.); if (abs(q.x*.7 + b.y - .63) < .022 && b.y < .58 && b.y > .44) z.c = #9fb0cc; m = U(m, z);
  if (b.z > .4) ink(m, arc((b.xy - vec2(.03, .32))*r2(.2), .13, .026, -.02), #2a1518, .4);
  float u = .5 + .5*s, d = 1. - u;
  m = arm(m, b, 1., mix(vec3(1.0, -.1, .1), vec3(1.0, .5, .15), u), mix(vec3(.52, -.36, .36), vec3(1.08, 1.12, .2), u), col); m = arm(m, b, -1., mix(vec3(-1.0, -.1, .1), vec3(-1.0, .5, .15), d), mix(vec3(-.52, -.36, .36), vec3(-1.08, 1.12, .2), d), col);
  vec3 h = vec3(.14*s, -.32, 0); m = leg(m, p, h + vec3(.1, 0, 0), vec3(.34, -1.02 + .1*max(0., s)*0. + .12*max(0., -s)*j, .02), col); return leg(m, p, h - vec3(.1, 0, 0), vec3(-.34, -1.02 + .12*max(0., s)*j, .02), col); }`);

// ---------- Voorwerpen: sabotagekaarten en podium ----------
const ob = {};
ob.sun = `M model(vec3 p){ M m = M(sph(p, .74), mix(#ff8f1f, #ffd23f, smoothstep(-.6, .6, p.y)), .7, .35); float a = atan(p.x, p.y), k = PI/6., i = floor(a/k + .5)*k; vec2 d = vec2(sin(i), cos(i)); vec3 q = vec3(dot(p.xy, vec2(d.y, -d.x)), dot(p.xy, d), p.z); float L = mod(floor(a/k + .5), 2.) < .5 ? 1.24 : 1.08;
  return U(m, M(rc(q, vec3(0, .92, 0), vec3(0, L, 0), .1, .055), #ffb52e, .7, .35)); }`;
ob.moon = `float cr(vec3 n, vec3 d, float s){ return smoothstep(s - .03, s + .02, dot(n, normalize(d))); }
M model(vec3 p){ vec3 n = normalize(p); float c = cr(n, vec3(-.55, .62, .6), .94) + cr(n, vec3(.62, .45, .6), .965) + cr(n, vec3(.7, -.5, .5), .93) + cr(n, vec3(-.8, -.3, .4), .965) + cr(n, vec3(-.2, -.85, .45), .96) + cr(n, vec3(.12, .9, .3), .97);
  M m = M((sph(p, 1.) + .055*c)*.9, mix(#4a4c63, #30313f, min(c, 1.)), .3, 0.); vec3 q = vec3(abs(p.x), p.yz);
  if (p.z > 0.){ vec2 e = q.xy - vec2(.26, .04); if (arc(e, .13, .03, .0) < 0.) m.c = #0d0c12; if (arc(p.xy - vec2(.04, -.24), .15, .03, -.05) < 0. ) m.c = #0d0c12; } return m; }`;
ob.compass = `M model(vec3 p){ float r = length(p.xy); vec3 z = p.xzy;
  M m = M(cyl(z - vec3(0, -.1, 0), .16, 1., .06), #c8871a, .95, 0.); m = U(m, M(tor(z - vec3(0, .08, 0), .93, .1), #ffc94a, 1., 0.));
  M f = M(cyl(z - vec3(0, .0, 0), .09, .88, .01), #fff8ea, .25, .4); float a = atan(p.y, p.x); float w = sin(a + 17.*r); if (r < .8 && w > .1 && z.y > .05) f.c = #e2367a; if (r > .72 && r < .84 && abs(fract(a/PI*6.) - .5) > .44) f.c = #7a1b42; m = U(m, f);
  m = U(m, M(tor(p - vec3(0, 1.17, -.08), .15, .05)*1., #ffc94a, 1., 0.)); { vec3 l = p - vec3(0, 1.2, -.08); m = U(m, M(length(vec2(length(l.xy) - .17, l.z)) - .05, #ffc94a, 1., 0.)); }
  float t = T*2.*PI; t += .55*sin(t) + .3*sin(2.*t); vec2 n = p.xy*r2(t); float u = abs(n.x)*.97 + abs(n.y)*.26 - .165; float d = max(u, abs(p.z - .22 + abs(n.x)*.25) - .035) - .012; M k = M(d*.8, n.y > 0. ? #e02f3a : #3a2230, .8, 0.); m = U(m, k);
  return U(m, M(ell(p - vec3(0, 0, .26), vec3(.12, .12, .09)), #ffc94a, 1., 0.)); }`;
ob.chest = `M model(vec3 p){ vec3 q = vec3(abs(p.x), p.yz);
  M m = M(box(p - vec3(0, -.42, 0), vec3(1.0, .46, .64), .06), mix(#7a4320, #a3602c, .5 + .5*sin(p.y*20. + sin(p.x*5.)*.6)), .35, 0.); if (abs(fract((p.y + .42)*3.3) - .5) > .455) m.c = #4f2812;
  m = cut(m, box(p - vec3(0, .06, 0), vec3(.88, .3, .52), .04), #3a1c0e, .01);
  float n = sin(p.x*13.)*sin(p.z*13. + 1.)*.07; float c = ell(p - vec3(0, -.08, 0), vec3(.9, .38 , .54)) + n; m = U(m, M(c*.6, mix(#e8960f, #ffd84a, smoothstep(-.05, .05, -n)), 1., .12));
  m = U(m, M(cap(p, vec3(-.3, .22, .1), vec3(-.3, .25, .1), .13), #e8314a, 1., .1)); m = U(m, M(box((p - vec3(.36, .28, .16))*1., vec3(.12), .03), #39c4a5, 1., .1));
  vec3 l = p - vec3(0, .06, -.62); l.yz *= r2(1.02); l.z -= .62; float o = length(vec2(l.y*1.12, l.z)); float d = max(max(o - .64, -l.y), abs(l.x) - 1.); d = max(d, -max(max(o - .52, -l.y - .1), abs(l.x) - .88)); M u = M((d - .02)*.85, mix(#7a4320, #a3602c, .5 + .5*sin(l.z*18.)), .35, 0.); if (o < .56) u.c = #4f2812; m = U(m, u);
  float g = max(max(o - .69, -l.y - .02), min(abs(q.x - .68) - .09, 9.)); g = max(g, -(o - .6)); m = U(m, M((g - .01)*.85, #ffc94a, 1., 0.));
  m = U(m, M(box(q - vec3(.68, -.42, 0), vec3(.1, .49, .68), .03), #ffc94a, 1., 0.)); m = U(m, M(box(p - vec3(0, -.0, 0), vec3(1.03, .055, .68), .03), #ffc94a, 1., 0.)); m.d = max(m.d, -box(p - vec3(0, .1, 0), vec3(.9, .3, .54), .02)*1.) ; 
  if (c*.6 < m.d) m = M(c*.6, mix(#e8960f, #ffd84a, smoothstep(-.05, .05, -n)), 1., .12);
  M k = M(box(p - vec3(0, -.2, .68), vec3(.17, .2, .06), .05), #ffc94a, 1., 0.); if (length(p.xy - vec2(0, -.15)) < .055 || max(abs(p.x) - .022, abs(p.y + .24) - .08) < 0.) k.c = #3a1c0e; m = U(m, k);
  m = U(m, M(cap(p, vec3(-.3, .3, .12), vec3(-.3, .32, .12), .12), #e8314a, 1., .1)); return U(m, M(box((p - vec3(.34, .32, .2))*mat3(.8,.6,0,-.6,.8,0,0,0,1), vec3(.11), .03), #39c4a5, 1., .1)); }`;
ob.coin = `M model(vec3 p){ p.xz *= r2(T*PI); vec3 z = p.xzy; float r = length(p.xy); float d = cyl(z, .12, .95, .04); d = max(d, -(max(r - .74, .075 - abs(p.z)))); M m = M(d*.9, #ffc62e, 1., .08); if (r < .74) m.c = #f0a51a;
  float a = atan(p.x, p.y), k = PI*2./5.; a = mod(a + k*.5, k) - k*.5; vec2 s = r*vec2(abs(sin(a)), cos(a)); float st = dot(s - vec2(0, .5), vec2(.809, .588)*vec2(1, 1)); st = max(dot(s, vec2(.95, .31)) - .155, -9.); return U(m, M(max(st, abs(p.z) - .11)*.7, #ffe27a, 1., .1)); }`;
ob.crown = `M model(vec3 p){ float a = atan(p.x, p.z), r = length(p.xz), k = PI*2./5.; float f = abs(mod(a + k*.5, k) - k*.5)/(k*.5); float top = mix(.62, -.02, pow(f, .85)); float R = .84 + .12*p.y; float d = max(max(abs(r - R) - .055, p.y - top), -.5 - p.y)*.62 - .02;
  M m = M(d, #ffc42a, 1., .06); if (r < R - .03) m.c = #d9860f; m = U(m, M(tor(p - vec3(0, -.44, 0), .8, .1), #ffb01f, 1., .05));
  float i = floor(a/k + .5)*k; vec3 c = vec3(sin(i)*.92, .7, cos(i)*.92); m = U(m, M(sph(p - c, .13), #ffe27a, 1., .1)); 
  vec3 g = vec3(sin(i)*.86, .02, cos(i)*.86); m = U(m, M(sph(p - g, .13), mod(floor(a/k + .5), 2.) < .5 ? #e8314a : #2f9be0, 1., .1)); return U(m, M(ell(p - vec3(0, -.2, 0), vec3(.76, .5, .76)), #b8203a, .25, 0.)); }`;
ob.ship = `M model(vec3 p){ // vaart naar rechts
  vec3 s = p - vec3(0, -.7, 0); float w = .36*(1. - .55*smoothstep(.2, 1.15, s.x)) , y = s.y - .16*s.x*s.x; float d = ell(vec3(s.x, y, s.z), vec3(1.1, .46, w)); d = smax(d, y - .1, .02);
  M m = M(d*.7, mix(#5e3318, #8a4f26, .5 + .5*sin(y*34.)), .4, 0.); if (y > .02) m.c = #ffb52e; if (y > .085) m.c = #6e3d1c;
  m = U(m, M(box(p - vec3(-.82, -.34, 0), vec3(.24, .2, .27), .04), #7a4320, .4, 0.)); if (length(vec2(p.x + .82, p.y + .32)) < .07 && p.z > .2 && m.d < .02){ m.c = #ffe27a; m.e = .8; }
  m = U(m, M(min(cap(p, vec3(.05, -.6, 0), vec3(.05, 1.16, 0), .045), cap(p, vec3(.85, -.42, 0), vec3(1.42, -.12, 0), .035)), #5e3318, .4, 0.));
  vec3 v = p - vec3(.05, .28, 0); v.x -= .22*(1. - v.y*v.y*1.9) ; float u = max(abs(v.x) - .02, max(abs(v.y) - .54, abs(v.z) - (.64 - .12*v.y))) - .02; M z = M(u*.6, #24222d, .3, 0.); 
  vec2 k = vec2(v.z, v.y - .02); float h = min(length(k - vec2(0, .06)) - .22, max(abs(k.x) - .12, abs(k.y + .16) - .1)); if (h < 0.){ z.c = #fff6df; if (length(vec2(abs(k.x) - .085, k.y - .05)) < .06 || (k.y < -.14 && abs(fract(k.x*12.) - .5) > .4)) z.c = #24222d; } m = U(m, z);
  vec3 f = p - vec3(-.16, 1.08, .0); f.y += .05*sin(f.x*12.); return U(m, M((box(f, vec3(.22, .1, .015), .01))*.7, #e02f2a, .4, 0.)); }`;

const item = (o, extra) => Object.entries(o).map(([id, sdf]) => ({ id, sdf, ...extra }));
const ACC = { orange:['#ee4a1c', '#8f300f'], blue:['#2f7df0', '#1d4a91'], green:['#26a455', '#1c6a3a'], purple:['#8a4fe8', '#472a80'] };
const SHEETS = {
  avatars: { size: 224, cols: 6, q: .84, items: item(av, { base: 1 }) },
  cards: { size: 256, cols: 6, q: .86, items: [
    { id: 'sun', sdf: ob.sun, view: [0, 0] }, { id: 'moon', sdf: ob.moon, view: [0, 0] }, { id: 'chest', sdf: ob.chest, view: [.5, .42], base: 1 }, { id: 'ship', sdf: ob.ship, view: [-.62, .2], base: 1 }, { id: 'crown', sdf: ob.crown, view: [.2, .3] }, { id: 'pin', sdf: mood.smile, view: [.2, .12], base: 1 } ] },
  compass: { size: 224, cols: 4, q: .82, items: [{ id: 'compass', sdf: ob.compass, view: [.42, .3], frames: 16 }] },
  coin: { size: 96, cols: 8, q: .84, items: [{ id: 'coin', sdf: ob.coin, view: [0, .22], frames: 8 }] },
};
for (const [n, acc] of Object.entries(ACC)) SHEETS['pin-' + n] = { size: 192, cols: 16, q: .72, acc, items: Object.entries(mood).map(([id, sdf]) => ({ id, sdf, view: [.12, .14], frames: 16, base: 1 })) };
module.exports = { LIB, SHEETS };
