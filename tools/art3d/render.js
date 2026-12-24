// Rendert de 3D-figuurtjes (avatars, Pinnetje, kaarten, kroon) naar spritebladen in art/.
// Elk model is een afstandsfunctie in GLSL (models.js). Een raymarcher in de browser belicht ze allemaal met dezelfde lamp,
// daarna wordt elk plaatje op zijn eigen omtrek uitgesneden en in een raster gezet.
//   npm i playwright && node tools/art3d/render.js            alles
//   node tools/art3d/render.js avatars /tmp/proef 2           een blad, naar een andere map, sneller (minder scherp)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const { LIB, SHEETS } = require('./models.js');
const ROOT = path.join(__dirname, '../..');

const HEAD = `precision highp float; precision highp int;
uniform vec2 R; uniform vec3 V; uniform vec2 O; uniform float T; uniform vec3 A; uniform vec3 A2; uniform float LITE;
struct M { float d; vec3 c; float g; float e; };   // afstand, kleur, glans, licht van zichzelf
#define PI 3.14159265
mat2 r2(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
`;
const TAIL = `
M map(vec3 p){ p.yz *= r2(-O.y); p.xz *= r2(O.x); return model(p); }
vec3 nrm(vec3 p){ vec2 e = vec2(.0012, -.0012); return normalize(e.xyy*map(p+e.xyy).d + e.yyx*map(p+e.yyx).d + e.yxy*map(p+e.yxy).d + e.xxx*map(p+e.xxx).d); }
float shadow(vec3 p, vec3 l){ float r = 1., t = .03; for (int i = 0; i < 34; i++){ float h = map(p + l*t).d; r = min(r, 9.*h/t); t += clamp(h, .025, .16); if (r < .01 || t > 3.) break; } return smoothstep(0., 1., r); }
float occ(vec3 p, vec3 n){ float o = 0., s = 1.; for (int i = 0; i < 5; i++){ float h = .02 + .085*float(i); o += (h - map(p + n*h).d)*s; s *= .78; } return clamp(1. - 1.35*o, 0., 1.); }
void main(){
  vec2 uv = V.xy + (gl_FragCoord.xy/R*2. - 1.)*V.z;
  vec3 ro = vec3(0, 0, 9), rd = normalize(vec3(uv/9., -1.));
  float t = 5.5; M m; bool hit = false;
  for (int i = 0; i < 150; i++){ m = map(ro + rd*t); if (m.d < .0009){ hit = true; break; } t += m.d*.72; if (t > 13.) break; }
  if (!hit){ gl_FragColor = vec4(0); return; }
  if (LITE > .5){ gl_FragColor = vec4(1); return; }
  vec3 p = ro + rd*t, n = nrm(p), v = -rd, L = normalize(vec3(-.52, .78, .68));
  float nl = dot(n, L), sh = shadow(p + n*.012, L), ao = occ(p, n), nv = clamp(dot(n, v), 0., 1.);
  float dif = clamp((nl + .22)/1.22, 0., 1.)*mix(.28, 1., sh*step(0., nl) + (1. - step(0., nl))*.6);
  vec3 sky = mix(vec3(.46,.36,.36), vec3(.74,.83,.98), n.y*.5 + .5);
  vec3 c = m.c, col = c*(dif*vec3(1.42,1.34,1.22) + sky*ao*.62);
  col += c*c*.22*(1. - abs(nl))*ao;                                                   // zacht doorschijnen op de grens van licht en schaduw
  vec3 r = reflect(-v, n); float fr = .05 + .95*pow(1. - nv, 5.);
  vec3 key = normalize(vec3(-.5, .75, .75)), u = normalize(cross(key, vec3(0,1,0))), w = cross(u, key);
  float box = smoothstep(.40, .30, abs(dot(r, u)))*smoothstep(.40, .30, abs(dot(r, w)))*step(0., dot(r, key));      // venster links boven
  float strip = smoothstep(.12, .03, abs(r.x - .82))*smoothstep(.75, .3, abs(r.y));                                    // smalle lamp rechts
  col += (box*.85*mix(.5, 1., sh) + strip*.28 + (.25 + .3*r.y)*.35)*m.g*(.35 + fr)*ao;
  col += pow(1. - nv, 3.)*(.35 + .35*n.y)*ao*mix(vec3(1), c, .45)*.5;
  col = mix(col, m.c*(1.08 + .25*nv), m.e);
  col = col*(1. + col*.10)/(1. + col*.36)*1.1;
  gl_FragColor = vec4(pow(clamp(col, 0., 1.), vec3(1./2.2)), 1);
}`;
// #rrggbb in GLSL wordt een lineaire vec3
const lin = h => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
const glsl = s => s.replace(/#([0-9a-f]{6})\b/gi, m => `vec3(${lin(m).map(x => x.toFixed(4)).join(',')})`);

(async () => {
  const only = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : null, out = process.argv[3] || path.join(ROOT, 'art'), SS = +process.argv[4] || 4;
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const jobs = [];
  for (const [name, sh] of Object.entries(SHEETS)) if (!only || only.some(o => name.startsWith(o))) jobs.push([name, sh]);
  const run = async ([name, sh]) => {
    const pg = await b.newPage(); pg.on('console', m => console.log(name, m.text())); pg.on('pageerror', e => console.log(name, e.message));
    const t0 = Date.now();
    const url = await pg.evaluate(async ({ sh, HEAD, SS, src, acc }) => {
      const S = sh.size, cols = sh.cols, items = sh.items, sheet = document.createElement('canvas');
      sheet.width = S * cols; sheet.height = S * Math.ceil(items.reduce((a, i) => a + (i.frames || 1), 0) / cols);
      const ctx = sheet.getContext('2d'); let cell = 0;
      const cv = document.createElement('canvas'); cv.width = cv.height = S * SS; const gl = cv.getContext('webgl', { preserveDrawingBuffer: true, premultipliedAlpha: true, antialias: false });
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
      const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
      for (let k = 0; k < items.length; k++){
        const it = items[k], pr = gl.createProgram();
        try { gl.attachShader(pr, mk(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}')); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, src[k])); } catch (e) { console.log(it.id + ': ' + e.message); cell += it.frames || 1; continue; }
        gl.linkProgram(pr); gl.useProgram(pr); const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
        const U = n => gl.getUniformLocation(pr, n), F = it.frames || 1;
        const draw = (n, view, T, lite) => { gl.viewport(0, 0, n, n); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(U('R'), n, n); gl.uniform3f(U('V'), ...view); gl.uniform2f(U('O'), ...(it.view || [.38, .2])); gl.uniform1f(U('T'), T); gl.uniform1f(U('LITE'), lite);
          gl.uniform3f(U('A'), ...acc[0]); gl.uniform3f(U('A2'), ...acc[1]); gl.drawArrays(gl.TRIANGLES, 0, 3); };
        // Omtrek over alle beelden samen, zodat een animatie niet verspringt
        let x0 = 9, x1 = -9, y0 = 9, y1 = -9; const n = 160, px = new Uint8Array(n * n * 4);
        for (let f = 0; f < F; f++){ draw(n, [0, 0, 2.4], f / F, 1); gl.readPixels(0, 0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, px);
          for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (px[(y * n + x) * 4 + 3]){ const X = (x + .5) / n * 4.8 - 2.4, Y = (y + .5) / n * 4.8 - 2.4; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); } }
        const pad = 1.09, half = Math.max(x1 - x0, y1 - y0) / 2 * pad + .02, cx = (x0 + x1) / 2, cy = it.base ? y0 + half - .03 : (y0 + y1) / 2;    // base: voeten op de onderrand
        for (let f = 0; f < F; f++, cell++){
          draw(S * SS, [cx, cy, half], f / F, 0);
          const t = document.createElement('canvas'); t.width = t.height = S; let from = cv, w = S * SS;
          while (w > S){ const h = document.createElement('canvas'), nx = Math.max(S, w / 2); h.width = h.height = nx; h.getContext('2d').drawImage(from, 0, 0, w, w, 0, 0, nx, nx); from = h; w = nx; }
          ctx.drawImage(from, cell % cols * S, Math.floor(cell / cols) * S);
        }
      }
      return [sheet.toDataURL('image/webp', sh.q || .86), sheet.width, sheet.height];
    }, { sh: { ...sh, items: sh.items.map(({ sdf, ...r }) => r) }, HEAD, SS, src: sh.items.map(i => glsl(HEAD + LIB + i.sdf + TAIL)), acc: (sh.acc || ['#e8552a', '#8f300f']).map(lin) });
    const f = path.join(out, name + '.webp'); fs.writeFileSync(f, Buffer.from(url[0].split(',')[1], 'base64'));
    console.log(`${name}.webp  ${url[1]}x${url[2]}  ${(fs.statSync(f).size / 1024).toFixed(0)} kB  ${((Date.now() - t0) / 1000).toFixed(0)} s`); await pg.close();
  };
  for (const j of jobs) await run(j);
  await b.close();
})();
