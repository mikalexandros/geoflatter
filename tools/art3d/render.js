// Drukt de 3D-figuurtjes (avatars, Pinnetje, kaarten, kroon) als spritebladen in art/.
// Elk model is een afstandsfunctie in GLSL (models.js). De browser meet per punt welke inkt er ligt, of er licht op valt, hoe diep het is
// en welke kant het op wijst. De drukgang (print) maakt daar een prent van: inktlijnen op de randen, arcering in de schaduw.
// Elk blad is er twee keer: <naam>.webp met inkt en papier, en <naam>-m.webp met de omtrek. Wat COL is blijft open:
// daar schijnt de achtergrondkleur door die de CSS binnen de omtrek zet. Zo krijgt elk figuur de kleur van zijn speler.
//   npm i playwright && node tools/art3d/render.js            alles
//   node tools/art3d/render.js avatars,cards /tmp/proef 2     deze bladen, naar een andere map, sneller (minder scherp)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const { LIB, SHEETS } = require('./models.js');
const ROOT = path.join(__dirname, '../..'), PAGES = 4;

const HEAD = `precision highp float; precision highp int;
uniform vec2 R; uniform vec3 V; uniform vec2 O; uniform float T; uniform float LITE;
struct M { float d; vec3 c; };   // afstand, inkt
#define PI 3.14159265
#define INK vec3(0)
#define COL vec3(.5)
#define PAP vec3(1)
mat2 r2(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
`;
const TAIL = `
M map(vec3 p){ p.yz *= r2(-O.y); p.xz *= r2(O.x); return model(p); }
vec3 nrm(vec3 p){ vec2 e = vec2(.0012, -.0012); return normalize(e.xyy*map(p+e.xyy).d + e.yyx*map(p+e.yyx).d + e.yxy*map(p+e.yxy).d + e.xxx*map(p+e.xxx).d); }
float shadow(vec3 p, vec3 l){ float t = .04; for (int i = 0; i < 40; i++){ float h = map(p + l*t).d; if (h < .002) return 0.; t += clamp(h, .02, .16); if (t > 3.) break; } return 1.; }
void main(){
  vec2 uv = V.xy + (gl_FragCoord.xy/R*2. - 1.)*V.z;
  vec3 ro = vec3(0, 0, 9), rd = normalize(vec3(uv/9., -1.));
  float t = 5.5; M m; bool hit = false;
  for (int i = 0; i < 150; i++){ m = map(ro + rd*t); if (m.d < .0009){ hit = true; break; } t += m.d*.72; if (t > 13.) break; }
  if (!hit){ gl_FragColor = vec4(0); return; }
  if (LITE > .5){ gl_FragColor = vec4(1); return; }
  vec3 p = ro + rd*t, n = nrm(p), L = normalize(vec3(-.62, .72, .5)); float nl = dot(n, L);
  float lit = nl > .12 ? shadow(p + n*.015, L) : 0., ink = m.c.r < .25 ? 0. : m.c.r < .75 ? 1. : 2.;
  gl_FragColor = vec4((1. + ink*2. + lit)*30./255., clamp((t - 7.)/4., 0., 1.), n.xy*.5 + .5);   // inkt en licht, diepte, richting
}`;

(async () => {
  const only = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : null, out = process.argv[3] || path.join(ROOT, 'art'), SS = +process.argv[4] || 3;
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const names = Object.keys(SHEETS).filter(n => !only || only.includes(n)), jobs = names.flatMap(n => SHEETS[n].items.map((it, k) => ({ n, k, it }))), done = {};
  // Een figuur: alle beelden naast elkaar in een strook, prent en omtrek
  const draw = async (pg, { n, k, it }) => { const S = SHEETS[n].size, { sdf, ...o } = it;
    (done[n] = done[n] || [])[k] = await pg.evaluate(({ o, S, SS, src }) => {
      const N = S * SS, F = o.frames || 1, cv = document.createElement('canvas'); cv.width = cv.height = N;
      const gl = cv.getContext('webgl', { preserveDrawingBuffer: true, antialias: false, premultipliedAlpha: false }); gl.disable(gl.DITHER);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
      const mk = (t, s) => { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw new Error(o.id + ': ' + gl.getShaderInfoLog(q)); return q; };
      const pr = gl.createProgram(); gl.attachShader(pr, mk(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}')); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, src)); gl.linkProgram(pr); gl.useProgram(pr);
      const a = gl.getAttribLocation(pr, 'a'), U = n => gl.getUniformLocation(pr, n); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      const shot = (n, view, T, lite, px) => { gl.viewport(0, 0, n, n); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(U('R'), n, n); gl.uniform3f(U('V'), ...view); gl.uniform2f(U('O'), ...(o.view || [.38, .2])); gl.uniform1f(U('T'), T); gl.uniform1f(U('LITE'), lite); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, px); };
      // Omtrek over alle beelden samen, zodat een animatie niet verspringt
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9; const n = 160, lo = new Uint8Array(n * n * 4);
      for (let f = 0; f < F; f++){ shot(n, [0, 0, 2.4], f / F, 1, lo); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (lo[(y * n + x) * 4 + 3]){ const X = (x + .5) / n * 4.8 - 2.4, Y = (y + .5) / n * 4.8 - 2.4; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); } }
      const half = Math.max(x1 - x0, y1 - y0) / 2 * 1.1 + .02, view = [(x0 + x1) / 2, o.base ? y0 + half - .05 : (y0 + y1) / 2, half];    // base: voeten op de onderrand
      const G = new Uint8Array(N * N * 4), W = Math.max(2, Math.round(N * (o.line || .0085))), w = Math.max(1, W >> 1), P = N / (o.hatch || 40), D = W * .7 | 0;
      const ring = [[W,0],[-W,0],[0,W],[0,-W],[D,D],[-D,D],[D,-D],[-D,-D]], strip = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = S * F; c.height = S; return c; });
      const full = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = c.height = N; return c; });
      for (let f = 0; f < F; f++){
        shot(N, view, f / F, 0, G); const A = new ImageData(N, N), B = new ImageData(N, N);
        const id = (x, y) => x < 0 || y < 0 || x >= N || y >= N ? -1 : (y * N + x) * 4, code = i => i < 0 ? 0 : Math.round(G[i] / 30);
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++){
          const i = id(x, y), q = ((N - 1 - y) * N + x) * 4, c = code(i); let line = 0, near = 0;
          for (const [dx, dy] of ring){ const j = id(x + dx, y + dy), k = code(j); if (k) near = 1; if (!k !== !c || c && Math.abs(G[j + 1] - G[i + 1]) > 9) line = 1; }
          if (!c && !near) continue;
          if (c) B.data[q + 3] = 255;                                                                    // net binnen de lijn, anders steekt er kleur buiten
          const kind = c - 1 >> 1, lit = c - 1 & 1;
          if (c && !line) for (const [dx, dy] of [[w,0],[0,w]]){ const j = id(x + dx, y + dy), k = code(j); if (k && (k - 1 >> 1 !== kind || Math.abs(G[j + 2] - G[i + 2]) + Math.abs(G[j + 3] - G[i + 3]) > 90)) line = 1; }
          const ink = !c || line || kind === 0 || !lit && ((x + y) / P % 1) < .48;
          if (!ink && kind === 1) continue;                                                              // COL: open laten
          const v = ink ? [23, 25, 27] : [246, 238, 220]; A.data[q] = v[0]; A.data[q + 1] = v[1]; A.data[q + 2] = v[2]; A.data[q + 3] = 255;
        }
        [A, B].forEach((im, s) => { full[s].getContext('2d').putImageData(im, 0, 0); const t = strip[s].getContext('2d'); t.imageSmoothingQuality = 'high'; t.drawImage(full[s], 0, 0, N, N, f * S, 0, S, S); });
      }
      gl.getExtension('WEBGL_lose_context').loseContext(); return strip.map(c => c.toDataURL('image/png'));
    }, { o, S, SS, src: HEAD + LIB + sdf + TAIL }); };
  const t0 = Date.now(), pages = await Promise.all(Array.from({ length: PAGES }, () => b.newPage()));
  await Promise.all(pages.map(async pg => { for (let j; (j = jobs.shift()); ) await draw(pg, j).catch(e => console.log(j.n, j.it.id, e.message)); }));
  for (const n of names){ const { size: S, cols, items } = SHEETS[n];
    const urls = await pages[0].evaluate(async ({ strips, S, cols }) => { const cells = strips.reduce((a, s) => a + s.f, 0), out = [];
      for (const s of [0, 1]){ const c = document.createElement('canvas'); c.width = S * cols; c.height = S * Math.ceil(cells / cols); const x = c.getContext('2d'); let k = 0;
        for (const it of strips){ if (it.u){ const im = new Image(); im.src = it.u[s]; await im.decode(); for (let f = 0; f < it.f; f++) x.drawImage(im, f * S, 0, S, S, (k + f) % cols * S, Math.floor((k + f) / cols) * S, S, S); } k += it.f; }
        // Twee inkten en een paar randtinten: dan is WebP zonder verlies (kwaliteit 1) vijf keer kleiner dan met verlies
        const im = x.getImageData(0, 0, c.width, c.height), d = im.data; for (let i = 0; i < d.length; i += 4){ const g = d[i] < 75 ? 0 : d[i] > 195 ? 2 : 1; d[i] = [23, 135, 246][g]; d[i + 1] = [25, 131, 238][g]; d[i + 2] = [27, 123, 220][g]; d[i + 3] = Math.round(d[i + 3] / 51) * 51; if (!d[i + 3]) d[i] = d[i + 1] = d[i + 2] = 0; }
        x.putImageData(im, 0, 0); out.push(c.toDataURL('image/webp', 1)); }
      return out; }, { strips: items.map((it, k) => ({ f: it.frames || 1, u: (done[n] || [])[k] })), S, cols });
    urls.forEach((u, s) => { const f = path.join(out, n + (s ? '-m' : '') + '.webp'); fs.writeFileSync(f, Buffer.from(u.split(',')[1], 'base64')); console.log(`${path.basename(f)}  ${(fs.statSync(f).size / 1024).toFixed(0)} kB`); }); }
  console.log(((Date.now() - t0) / 1000).toFixed(0) + ' s'); await b.close();
})();
