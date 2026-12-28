// Khung xem 3D (WebGL2): đổ bóng mềm, cánh mỏng thấu sáng, vân lớp in, mặt cắt, tô độ dốc, bấm chọn từng phần.
var Ve = (function () {
  'use strict';
  const DINH = `#version 300 es
layout(location=0) in vec3 P; layout(location=1) in vec4 N; layout(location=2) in float A;
uniform mat4 VP, LP; uniform vec4 R; uniform vec2 U; out vec3 w; out vec3 n; out float ao; out vec3 l;
void main() { vec3 p = vec3(P.x * R.x - P.y * R.y + U.x, P.x * R.y + P.y * R.x + U.y, P.z + R.z); w = p; n = vec3(N.x * R.x - N.y * R.y, N.x * R.y + N.y * R.x, N.z); ao = A; vec4 q = LP * vec4(p, 1.); l = q.xyz * .5 + .5; gl_Position = VP * vec4(p, 1.); }`;
  const CHUNG = `precision highp float; precision highp sampler2D;
uniform sampler2D S; uniform vec3 L, E; uniform float RNG, TEX; uniform vec4 C1, C2;
bool cat(vec3 w) { return dot(w, C1.xyz) > C1.w || dot(w, C2.xyz) > C2.w; }
float h1(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 sang(vec3 c) { c = max(c, 0.); c = c * (1. + c * .18) / (1. + c * .42); return pow(c, vec3(1. / 2.2)); }
float bong(vec3 l, float ndl) { if (l.x < 0. || l.y < 0. || l.x > 1. || l.y > 1.) return 1.; float b = (.35 + 1.5 * (1. - ndl)) / RNG, a = h1(gl_FragCoord.xy) * 6.283, s = 0.; mat2 m = mat2(cos(a), sin(a), -sin(a), cos(a)); for (int i = 0; i < 12; i++) { float r = sqrt((float(i) + .5) / 12.) * 2.6, t = float(i) * 2.39996; s += step(l.z - b, texture(S, l.xy + m * vec2(cos(t), sin(t)) * r * TEX).r); } return s / 12.; }
float day(vec3 l) { float s = 0.; for (int i = 0; i < 5; i++) { float t = float(i) * 1.2566; s += max(0., l.z - texture(S, l.xy + vec2(cos(t), sin(t)) * 2. * TEX).r); } return s / 5. * RNG; }`;
  const MAU = `#version 300 es
${CHUNG}
in vec3 w; in vec3 n; in float ao; in vec3 l; uniform vec3 K; uniform float LOP, SOI, SANG, NAP; uniform int CHE; out vec4 o;
void main() {
  if (cat(w)) discard; vec3 V = normalize(E - w); bool back = !gl_FrontFacing; if (back && NAP > .5) { float g = step(.5, fract((w.x + w.y + w.z) / 2.4)); o = vec4(sang(K * mix(.5, .62, g)), 1.); return; }
  vec3 N = normalize(n); if (dot(N, V) < -.2) N = -N; vec3 G = N;
  float px = fwidth(w.z) / LOP, fl = SOI * smoothstep(.55, .16, px) * smoothstep(.05, .3, length(N.xy)); if (fl > 0.) { float f = fract(w.z / LOP) * 2. - 1.; N = normalize(N + vec3(0., 0., f * .62 * fl)); }
  float ndl = dot(N, L), sh = ndl > 0. ? bong(l, max(0., dot(G, L))) : 0., dif = max(0., ndl) * sh, thin = exp(-day(l) / 1.7) * .34, tr = (dot(G, L) < 0. ? -dot(G, L) : 0.) * thin;
  vec3 H = normalize(L + V), sky = vec3(.92, .97, 1.04), gnd = vec3(.40, .50, .44); float am = N.z * .5 + .5, sp = pow(max(0., dot(N, H)), 42.) * .36 * sh, fr = pow(1. - max(0., dot(N, V)), 4.) * .16 * ao;
  vec3 L2 = normalize(vec3(-L.x * .8, -L.y * .4 + .5, .35)); float fil = max(0., dot(N, L2)) * .16 * ao;
  vec3 c = K * (mix(gnd, sky, am) * .62 * ao + vec3(1.05, 1.01, .95) * 1.18 * dif + fil + tr * vec3(1.15, .95, .9) * 2.2) + sp + fr * sky;
  if (CHE == 1) { float d = degrees(asin(clamp(-n.z / max(1e-4, length(n)), -1., 1.))); float t = 90. - d; vec3 b = vec3(.62, .68, .65); if (d > 0. && w.z > .5) b = t < 30. ? vec3(.86, .2, .14) : t < 38.5 ? vec3(.93, .66, .18) : b; c = b * (.35 + .75 * max(0., dot(N, normalize(vec3(.3, -.5, .8)))) * .8 + .3 * (1. - am)); }
  c += SANG * (K * .35 + .12); o = vec4(sang(c), 1.);
}`;
  const NEN = `#version 300 es
${CHUNG}
in vec3 w; in vec3 l; uniform vec3 K, K2; uniform sampler2D T; uniform float NE, RAD, KE; uniform vec4 BAN; out vec4 o;
void main() { float r = length(w.xy), sh = bong(l, L.z), a = 1.; vec2 u = w.xy / NE * .5 + .5; if (u.x > 0. && u.y > 0. && u.x < 1. && u.y < 1.) { float e = smoothstep(.0, .12, min(min(u.x, u.y), min(1. - u.x, 1. - u.y))); a = mix(1., texture(T, u).r, e); }
  float q = r - RAD * .82, wv = sin(q * .34) * exp(-max(q, 0.) * .016) * smoothstep(-6., 16., q); vec2 dir = w.xy / max(r, 1.); vec3 N = normalize(vec3(-dir * wv * .17 * (1. - KE), 1.)), V = normalize(E - w), H = normalize(L + V); float sp = pow(max(0., dot(N, H)), 60.) * .22 * sh;
  float fade = smoothstep(RAD * 1.15, RAD * 3.4, r); vec3 c = mix(K2, K, fade) * (.52 * a + .62 * sh * max(0., dot(N, L)) / max(.3, L.z)); c += sp * vec3(.8, .95, .9) * (1. - fade);
  if (KE > .5) { vec2 g = abs(fract(w.xy / 10. - .5) - .5) / fwidth(w.xy / 10.), g5 = abs(fract(w.xy / 50. - .5) - .5) / fwidth(w.xy / 50.); vec2 m = step(abs(w.xy), BAN.xy); float in1 = m.x * m.y, li = max((1. - min(min(g.x, g.y), 1.)) * .10, (1. - min(min(g5.x, g5.y), 1.)) * .2); vec2 e = abs(abs(w.xy) - BAN.xy) / fwidth(w.xy); float ed = (abs(w.x) < BAN.x + 1. && e.y < 1.6) || (abs(w.y) < BAN.y + 1. && e.x < 1.6) ? .85 : 0.; c = mix(c, c * 1.35 + .02, in1); c = mix(c, vec3(.8, .92, .86), li * in1); c = mix(c, BAN.z > .5 ? vec3(.62, .88, .72) : vec3(.95, .3, .2), ed); }
  o = vec4(sang(c), 1.); }`;
  const BD = `#version 300 es
precision highp float; in vec3 w; uniform vec4 C1, C2; void main() { if (dot(w, C1.xyz) > C1.w || dot(w, C2.xyz) > C2.w) discard; }`, SO = `#version 300 es
precision highp float; in vec3 w; uniform vec4 C1, C2; uniform float ID; out vec4 o; void main() { if (dot(w, C1.xyz) > C1.w || dot(w, C2.xyz) > C2.w) discard; o = vec4(ID / 255., gl_FrontFacing ? 1. : 0., 0., 1.); }`, PH = `#version 300 es
precision highp float; in vec3 w; uniform vec3 K; out vec4 o; void main() { o = vec4(K, 1.); }`;

  const lin = h => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
  const nhan = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const vec = { tru: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cheo: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dv: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cham: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] };
  const nhin = (e, t, up) => { const z = vec.dv(vec.tru(e, t)), x = vec.dv(vec.cheo(up, z)), y = vec.cheo(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -vec.cham(x, e), -vec.cham(y, e), -vec.cham(z, e), 1]); };
  const xa = (f, a, n, fr) => { const t = 1 / Math.tan(f / 2); return new Float32Array([t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (fr + n) / (n - fr), -1, 0, 0, 2 * fr * n / (n - fr), 0]); };
  const thang = (r, n, f) => new Float32Array([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);

  class Khung {
    constructor(cv, o) {
      this.cv = cv; this.o = o || {}; const gl = this.gl = cv.getContext('webgl2', { antialias: true, alpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('webgl2');
      this.parts = []; this.nen = null; this.vung = null; this.cam = { y: .42, p: .72, d: 520, t: [0, 0, 18] }; this.dich = null; this.fov = 28 * Math.PI / 180; this.rad = 110; this.cao = 50; this.lift = 0;
      this.cai = { catDoc: 0, catNgang: 0, goc: 0, lop: .2, soi: 1, che: 0, ban: null }; this.K = lin('#16352b'); this.K2 = lin('#2d5a49'); this.sang = new Map(); this.can = false; this.bong = null; this.le = [0, 0]; this.SM = 2048; this.bongHong = true;
      this.khoi();
      cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.mat = true; if (this.o.mat) this.o.mat(); }); cv.addEventListener('webglcontextrestored', () => this.songLai()); this.chuot(); new ResizeObserver(() => this.veLai()).observe(cv);
    }
    khoi() { // mọi thứ nằm trong bộ nhớ đồ hoạ
      const gl = this.gl; this.p = { mau: this.trinh(DINH, MAU), nen: this.trinh(DINH, NEN), bd: this.trinh(DINH, BD), so: this.trinh(DINH, SO), ph: this.trinh(DINH, PH) };
      this.st = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.st); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, this.SM, this.SM, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      this.sf = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.sf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.st, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      this.nt = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.nt); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array([255])); this.NE = 200; this.loc();
      const q = new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]).map(v => v * 1600); this.gp = this.luoi(q, new Int8Array(16).map((_, i) => i % 4 === 2 ? 127 : 0), new Uint8Array(4).fill(255), new Uint32Array([0, 1, 2, 0, 2, 3])); this.hf = null; this.hw = 0; this.bongHong = true;
    }
    songLai() { const hex = this.parts.map(p => p.hex), v = this.P0; this.mat = false; this.parts = []; this.vung = null; this.khoi(); if (this.r0) { this.nap(this.r0); this.parts.forEach((p, i) => { p.hex = hex[i] || p.hex; }); this.datVung(v); } if (this.o.lai) this.o.lai(); this.veLai(); }
    loc() { const gl = this.gl; for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
    trinh(vs, fs) { const gl = this.gl, mk = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h)); return h; }, p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; }
    luoi(pos, nor, ao, idx) { const gl = this.gl, va = gl.createVertexArray(), B = []; gl.bindVertexArray(va); const buf = (loc, d, n, t, nz) => { const b = gl.createBuffer(); B.push(b); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, t, nz, 0, 0); }; buf(0, pos, 3, gl.FLOAT, false); buf(1, nor, 4, gl.BYTE, true); buf(2, ao, 1, gl.UNSIGNED_BYTE, true); const e = gl.createBuffer(); B.push(e); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); gl.bindVertexArray(null); return { va, B, n: idx.length }; }
    bo(m) { const gl = this.gl; for (const b of m.B) gl.deleteBuffer(b); gl.deleteVertexArray(m.va); }

    // nạp kết quả dựng từ luồng phụ
    nap(r) {
      this.r0 = r; this.P0 = null; const gl = this.gl; for (const p of this.parts) this.bo(p.g); this.parts = r.parts.map(p => ({ g: this.luoi(p.pos, p.nor, p.ao, p.idx), at: p.at, mau: p.mau, nhom: p.nhom, vong: p.vong, so: p.so, ten: p.ten, roi: p.roi, hex: '#cccccc' })); this.lift = r.lift; this.bedRoi = r.bedRoi; this.rad = r.rong / 2; this.cao = r.cao; this.foot = r.foot; this.coRoi = this.parts.some(p => p.roi);
      gl.bindTexture(gl.TEXTURE_2D, this.nt); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, r.nen.n, r.nen.n, 0, gl.RED, gl.UNSIGNED_BYTE, r.nen.a); this.loc(); this.NE = r.nen.E; this.bongHong = true; if (this.vung) { this.bo(this.vung); this.vung = null; } this.veLai();
    }
    toMau(f) { for (const p of this.parts) p.hex = f(p.mau); this.veLai(); }
    datVung(P) { this.P0 = P; if (this.vung) { this.bo(this.vung); this.vung = null; } if (P && P.length) { const n = P.length / 3; this.vung = this.luoi(P, new Int8Array(n * 4), new Uint8Array(n).fill(255), Uint32Array.from({ length: n }, (_, i) => i)); } this.veLai(); }
    dat(o) { Object.assign(this.cai, o); this.bongHong = true; this.veLai(); }
    nhay(f) { const t = performance.now(); this.sang.clear(); this.parts.forEach((p, i) => { if (f(p)) this.sang.set(i, t); }); this.veLai(); }
    veLai() { if (this.can) return; this.can = true; requestAnimationFrame(() => { this.can = false; this.ve(); }); }

    // ---------- máy quay ----------
    bay(o, ms) { const a = { y: this.cam.y, p: this.cam.p, d: this.cam.d, t: this.cam.t.slice() }, b = Object.assign({}, a, o); let dy = (b.y - a.y) % (2 * Math.PI); if (dy > Math.PI) dy -= 2 * Math.PI; if (dy < -Math.PI) dy += 2 * Math.PI; if (matchMedia('(prefers-reduced-motion: reduce)').matches) ms = 0; this.dich = { a, b, dy, t0: performance.now(), ms: ms === undefined ? 520 : ms }; this.veLai(); }
    // khoảng cách vừa khung khi nhìn chúi góc p, khung rộng gấp a lần cao
    vua(k, p, a) { let to = 1; if (!a) { const H = Math.max(1, this.cv.clientHeight), He = Math.max(H * .45, H - this.le[0] - this.le[1]); a = this.cv.clientWidth / He; to = H / He; } if (p === undefined) p = this.cam.p; const c = Math.cos(p), v = this.rad * Math.abs(Math.sin(p)) + this.cao * .5 * c, w = this.coRoi ? this.rad + 7 + this.foot : this.rad * 1.02; return Math.max(v, w / a) / Math.tan(this.fov / 2) * 1.06 * to * (k || 1) + this.rad * .5 * c; }
    goc(ten) { this.daXoay = ten !== 'nghieng'; const G = { nghieng: { y: .42, p: .72 }, tren: { y: 0, p: Math.PI / 2 - .001 }, canh: { y: .2, p: .1 }, day: { y: .42, p: -.95 } }[ten]; this.bay({ ...G, d: this.vua(.98, G.p), t: [this.coRoi ? 7 + this.foot : 0, 0, this.cao * .5] }); }
    tongCao() { return this.cao; }
    mat3() { const c = this.cam, cp = Math.cos(c.p); return [c.t[0] + c.d * cp * Math.sin(c.y), c.t[1] - c.d * cp * Math.cos(c.y), c.t[2] + c.d * Math.sin(c.p)]; }
    chuot() {
      const cv = this.cv, P = new Map(); let di = 0, luc = 0, cu = null; const pan = (dx, dy) => { const c = this.cam, k = 2 * c.d * Math.tan(this.fov / 2) / cv.clientHeight, sy = Math.sin(c.y), cy = Math.cos(c.y), sp = Math.sin(c.p), cp = Math.cos(c.p); c.t[0] += (-dx * cy - dy * sp * sy * 1) * k * 1; c.t[1] += (-dx * sy + dy * sp * cy) * k; c.t[2] += dy * cp * k; const m = this.rad * 1.4; for (let i = 0; i < 3; i++) c.t[i] = Math.max(-m, Math.min(m, c.t[i])); };
      cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); this.dich = null; this.daXoay = true; if (P.size === 1) { di = 0; luc = performance.now(); } cu = null; });
      cv.addEventListener('pointermove', e => { if (!P.has(e.pointerId)) return; const [x, y] = P.get(e.pointerId), dx = e.clientX - x, dy = e.clientY - y; P.set(e.pointerId, [e.clientX, e.clientY]); di += Math.abs(dx) + Math.abs(dy); if (P.size === 1) { if (e.buttons & 6 || e.shiftKey) pan(dx, dy); else { this.cam.y -= dx * .0085; this.cam.p = Math.max(-1.5, Math.min(Math.PI / 2 - .001, this.cam.p + dy * .0075)); } } else { const [a, b] = [...P.values()], q = [Math.hypot(a[0] - b[0], a[1] - b[1]), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (cu) { this.cam.d = Math.max(60, Math.min(2400, this.cam.d * cu[0] / q[0])); pan(q[1] - cu[1], q[2] - cu[2]); } cu = q; } this.veLai(); });
      const up = e => { if (!P.delete(e.pointerId)) return; cu = null; if (e.type === 'pointerup' && di < 6 && performance.now() - luc < 500 && !P.size && e.button === 0 && this.o.chon) { const h = this.hoi(e.clientX, e.clientY); this.o.chon(h); } }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault());
      cv.addEventListener('wheel', e => { e.preventDefault(); this.dich = null; this.daXoay = true; this.cam.d = Math.max(60, Math.min(2400, this.cam.d * Math.exp(Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 18 : 1))) * .0022))); this.veLai(); }, { passive: false });
      cv.addEventListener('dblclick', () => this.goc('nghieng')); cv.addEventListener('keydown', e => { const k = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key]; if (k) { this.cam.y += k[0]; this.cam.p = Math.max(-1.5, Math.min(1.5697, this.cam.p + k[1])); } else if (e.key === '+' || e.key === '=') this.cam.d *= .9; else if (e.key === '-') this.cam.d /= .9; else return; e.preventDefault(); this.veLai(); });
    }

    // ---------- vẽ ----------
    catMat() { const c = this.cai, a = c.goc * Math.PI / 180, r = this.rad + 60, h = this.tongCao() + 3; return [c.catDoc > 0 ? [Math.sin(a), -Math.cos(a), 0, r * (1 - 2 * c.catDoc)] : [0, 0, 0, 1], c.catNgang > 0 ? [0, 0, 1, h * (1 - c.catNgang)] : [0, 0, 0, 1]]; }
    keo(pr, f) { const gl = this.gl; this.parts.forEach((p, i) => { if (f && f(p, i) === false) return; gl.bindVertexArray(p.g.va); const roi = p.roi, dx = roi ? this.rad + (this.foot || 60) + 14 : 0, dz = roi ? -this.bedRoi : this.lift; for (const a of p.at) { gl.uniform4f(pr.u.R, Math.cos(a), Math.sin(a), dz, 0); gl.uniform2f(pr.u.U, dx, 0); gl.drawElements(gl.TRIANGLES, p.g.n, gl.UNSIGNED_INT, 0); } }); }
    ve(o) {
      const gl = this.gl; if (this.mat || !this.parts.length && !o) { if (!this.mat) { gl.clearColor(...this.K.map(v => Math.pow(v, 1 / 2.2)), 1); gl.clear(gl.COLOR_BUFFER_BIT); } return; } o = o || {};
      let tiep = false; if (this.dich) { const d = this.dich, t = d.ms ? Math.min(1, (performance.now() - d.t0) / d.ms) : 1, e = 1 - Math.pow(1 - t, 3); this.cam.y = d.a.y + d.dy * e; this.cam.p = d.a.p + (d.b.p - d.a.p) * e; this.cam.d = d.a.d + (d.b.d - d.a.d) * e; for (let i = 0; i < 3; i++) this.cam.t[i] = d.a.t[i] + (d.b.t[i] - d.a.t[i]) * e; if (t < 1) tiep = true; else this.dich = null; }
      const cv = this.cv, dpr = Math.min(2, devicePixelRatio || 1), W = o.W || Math.max(2, Math.round(cv.clientWidth * dpr)), Hh = o.H || Math.max(2, Math.round(cv.clientHeight * dpr)); if (cv.width !== W || cv.height !== Hh) { cv.width = W; cv.height = Hh; }
      const L = vec.dv([-.46, -.52, .86]), R = Math.max(this.rad, 40) * 1.28 + 10, tm = [0, 0, this.tongCao() * .4], LV = nhin([tm[0] + L[0] * 600, tm[1] + L[1] * 600, tm[2] + L[2] * 600], tm, [0, 1, 0]), coRoi = this.coRoi, Rs = coRoi ? R * 2.3 : R, near = 600 - Rs * 1.5, farr = 600 + Rs * 1.5, LP = nhan(thang(Rs, near, farr), LV), [C1, C2] = this.catMat(), cat = C1[0] || C1[1] || C2[2];
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
      if (this.bongHong) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.sf); gl.viewport(0, 0, this.SM, this.SM); gl.clear(gl.DEPTH_BUFFER_BIT); const p = this.p.bd; gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.VP, false, LP); if (p.u.LP) gl.uniformMatrix4fv(p.u.LP, false, LP); gl.uniform4fv(p.u.C1, C1); gl.uniform4fv(p.u.C2, C2); this.keo(p); gl.bindFramebuffer(gl.FRAMEBUFFER, null); this.bongHong = false; }
      const e = this.mat3(), PJ = xa(this.fov, W / Hh, Math.max(4, this.cam.d - 900), this.cam.d + 2600); if (!o.W) PJ[9] = (this.le[0] - this.le[1]) / Math.max(1, cv.clientHeight); const VP = nhan(PJ, nhin(e, this.cam.t, Math.abs(Math.cos(this.cam.p)) < .002 ? [-Math.sin(this.cam.y), Math.cos(this.cam.y), 0] : [0, 0, 1]));
      gl.viewport(0, 0, W, Hh); const nen = o.nen === undefined ? this.K : o.nen, sangK = nen.map(v => { const c = v * .52 * 1 + v * .62; return Math.pow(c * (1 + c * .18) / (1 + c * .42), 1 / 2.2); }); gl.clearColor(...sangK, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const chung = p => { gl.useProgram(p.p); const u = p.u; gl.uniformMatrix4fv(u.VP, false, VP); gl.uniformMatrix4fv(u.LP, false, LP); gl.uniform3fv(u.L, L); gl.uniform3fv(u.E, e); gl.uniform1f(u.RNG, farr - near); gl.uniform1f(u.TEX, 1 / this.SM * (R / Rs)); gl.uniform4fv(u.C1, C1); gl.uniform4fv(u.C2, C2); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.st); gl.uniform1i(u.S, 0); return u; };
      if (e[2] > 0 && !o.trong) { const u = chung(this.p.nen); gl.uniform3fv(u.K, this.K); gl.uniform3fv(u.K2, this.K2); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.nt); gl.uniform1i(u.T, 1); gl.uniform1f(u.NE, this.NE); gl.uniform1f(u.RAD, this.rad); const b = this.cai.ban; gl.uniform1f(u.KE, b ? 1 : 0); gl.uniform4f(u.BAN, b ? b[0] / 2 : 0, b ? b[1] / 2 : 0, b && b[2] ? 1 : 0, 0); gl.uniform4f(u.R, 1, 0, -.02, 0); gl.uniform2f(u.U, 0, 0); gl.uniform4f(u.C1, 0, 0, 0, 1); gl.bindVertexArray(this.gp.va); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_INT, 0); }
      { const u = chung(this.p.mau), now = performance.now(); gl.uniform1f(u.LOP, this.cai.lop); gl.uniform1f(u.SOI, this.cai.soi); gl.uniform1f(u.NAP, cat ? 1 : 0); gl.uniform1i(u.CHE, this.cai.che); this.keo(this.p.mau, (p, i) => { gl.uniform3fv(u.K, lin(p.hex)); let s = 0; if (this.sang.has(i)) { const t = (now - this.sang.get(i)) / 700; if (t < 1) { s = Math.pow(1 - t, 1.6) * .9; tiep = true; } else this.sang.delete(i); } gl.uniform1f(u.SANG, s); }); }
      if (this.vung && this.cai.che === 1) { const p = this.p.ph; gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.VP, false, VP); gl.uniform4f(p.u.R, 1, 0, 0, 0); gl.uniform2f(p.u.U, 0, 0); gl.uniform3f(p.u.K, .86, .12, .1); gl.bindVertexArray(this.vung.va); gl.drawElements(gl.TRIANGLES, this.vung.n, gl.UNSIGNED_INT, 0); }
      gl.bindVertexArray(null); this.VP = VP; if (tiep) this.veLai();
    }
    hoi(x, y) { // phần nào nằm dưới con trỏ
      const gl = this.gl, cv = this.cv, b = cv.getBoundingClientRect(), px = Math.round((x - b.left) / b.width * cv.width), py = Math.round((1 - (y - b.top) / b.height) * cv.height); if (!this.VP) return null; const [C1, C2] = this.catMat(), p = this.p.so; if (!this.hf) { this.hf = gl.createFramebuffer(); this.hc = gl.createRenderbuffer(); this.hd = gl.createRenderbuffer(); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.hf); if (this.hw !== cv.width || this.hh !== cv.height) { this.hw = cv.width; this.hh = cv.height; gl.bindRenderbuffer(gl.RENDERBUFFER, this.hc); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, this.hw, this.hh); gl.bindRenderbuffer(gl.RENDERBUFFER, this.hd); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, this.hw, this.hh); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, this.hc); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.hd); }
      gl.viewport(0, 0, this.hw, this.hh); gl.enable(gl.SCISSOR_TEST); gl.scissor(px, py, 1, 1); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.VP, false, this.VP); gl.uniform4fv(p.u.C1, C1); gl.uniform4fv(p.u.C2, C2); this.keo(p, (q, i) => { gl.uniform1f(p.u.ID, i + 1); }); const d = new Uint8Array(4); gl.readPixels(px, py, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindVertexArray(null); this.veLai(); return d[0] ? this.parts[d[0] - 1] : null;
    }
    chup(W, H, o) { const c = Object.assign({}, this.cam, { t: this.cam.t.slice() }), cai = Object.assign({}, this.cai), d = this.dich; this.dich = null; if (o && o.cam) Object.assign(this.cam, o.cam); if (o && o.cai) { Object.assign(this.cai, o.cai); this.bongHong = true; } this.ve({ W, H }); const k = document.createElement('canvas'); k.width = o && o.w || W; k.height = o && o.h || H; const x = k.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(this.cv, 0, 0, k.width, k.height); this.cam = c; this.cai = cai; if (o && o.cai) this.bongHong = true; this.dich = d; this.veLai(); return k; }
  }
  return { Khung, lin };
})();
