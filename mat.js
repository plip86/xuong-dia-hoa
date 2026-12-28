// Giữa đĩa: gương, nhụy, hoa văn mặt hoa, chữ, dấu triện, triện viền. Mỗi màu ra một khối riêng.
var Mat = (function () {
  'use strict';
  const node = typeof module !== 'undefined', H = node ? require('./hinh.js') : Hinh, N = node ? require('./net.js') : Net, O = node ? require('./noi.js') : Noi, { TAU, RAD, clamp, mix, smooth } = H, { Nen, khoi, HINH } = O;
  const cong = (P, m) => N.curve(P, m || 6);

  // Nền theo màu: cùng màu thì vẽ chung một nền cho gọn khối
  class Bo { constructor(E, k) { this.E = E; this.k = k; this.m = new Map(); } nen(mau, tang) { const key = mau + '|' + (tang || 0); if (!this.m.has(key)) this.m.set(key, { mau, tang: tang || 0, F: new Nen(this.E, this.k) }); return this.m.get(key).F; } }

  // ---------- Gương và nhụy ----------
  function nhuy(o, cx, B) {
    const { line, rf } = cx, tam = o.tam === 'khong' ? 0 : Math.max(2.5, o.tamRong / 100 * rf), h = o.tamCao;
    if (o.tam === 'guong') { const F = B.nen('guong'); F.hinh(tam, HINH.tron(tam), s => h * (s < 1.2 ? Math.sqrt(Math.max(.05, 1 - Math.pow(1 - s / 1.2, 2))) : 1)); }
    if (o.tam === 'sao') { const F = B.nen('guong'), a = tam; F.hinh(a * 1.05, (x, y) => { const t = Math.atan2(x, y), k = ((t / TAU * 5) % 1 + 1.5) % 1 - .5, u = Math.hypot(x, y); const p = Math.abs(k) * 2; return (a * mix(1, .46, Math.pow(p, .8)) - u) * .8; }, s => h * (.55 + .45 * Math.min(1, s / (a * .35)))); }
    if (o.tam === 'cum') { const F = B.nen('guong'), r = tam; F.cau(0, 0, r * .5, r * .5, 0, h * 1.25); const n = Math.max(5, Math.round(TAU * r * .7 / Math.max(2.2, r * .5))); for (let i = 0; i < n; i++) { const a = i / n * TAU; F.cau(r * .7 * Math.sin(a), r * .7 * Math.cos(a), r * .3, r * .3, 0, h); } }
    if (o.tam === 'guong' && o.hat && !cx.coChu) { // hạt sen xếp vòng
      const r = Math.max(line * 2.6, tam * .085 * (o.hatTo || 100) / 100), F = o.hatKieu === 'lo' ? null : B.nen('hat', 1), lo = [], put = (x, y) => { if (F) { F.cau(x, y, r, r, 0, h * .62, h - .15); } lo.push([x, y]); }; put(0, 0); const step = Math.max(r * 2 + line * 2.4, tam * .24); for (let R = step; R < tam - r - line * 2; R += step) { const n = Math.max(5, Math.round(TAU * R / (step * 1.12))); for (let i = 0; i < n; i++) { const a = (i + (R / step % 2 < 1 ? .5 : 0)) / n * TAU; put(R * Math.sin(a), R * Math.cos(a)); } }
      if (!F) B.nen('guong').khoet((x, y) => { let s = 9; for (const [a, b] of lo) s = Math.min(s, Math.hypot(x - a, y - b) - r); return s; });
    }
    if (o.so > 0 && o.lop > 0) { // tua nhụy so le, đầu tua là hạt phấn
      const F = B.nen('nhuy'), G = B.nen('phan'), R1 = tam + (cx.xa - tam) * o.dai / 100, ran = H.rng((cx.d.hat || 1) * 53 + 11), g = () => ran() * 2 - 1, w = Math.max(line, o.manh / 2), pa = Math.max(line * 1.5, o.phan / 2), room = R1 - tam;
      const most = Math.floor(TAU * Math.max(tam, 3) / (2 * w + line * 1.1)); // gốc tua không được dính bết vào nhau
      for (let l = 0; l < o.lop; l++) { const n = Math.min(o.so, Math.max(5, most)), len = [1, .78, .56, .4][l] || .4, up = [.8, .92, 1, 1][l] || 1, off = [0, .5, .25, .75][l] || 0; if (room * len < pa * 2.2) continue; for (let i = 0; i < n; i++) { const a = (i + off + g() * .17 * o.lech / 50) / n * TAU, L = room * len * (1 - .16 * o.lech / 50 * ran()), be = (o.cong / 100) * (.12 + .06 * g()) * (l % 2 ? 1 : 1), P = v => { const r = tam - .6 + (L + .6 - pa) * v, b = a + be * v * v * 3; return [r * Math.sin(b), r * Math.cos(b)]; }, A = P(1), C = P(.88); F.net(cong([[...P(0), w * 1.12], [...P(.33), w * 1.05], [...P(.66), w], [...A, w]], 5), o.cao * .56 * up, { phang: true }); G.cau(A[0], A[1], pa * 1.32, pa * .82, Math.atan2(A[1] - C[1], A[0] - C[0]), o.cao * up); } }
    }
    return tam;
  }

  // ---------- Hoa văn mặt hoa ----------
  function maiMay(o, cx, B) { const f = N.medal({ n: 641, depth: 2.4, floral: true }), R = cx.rf * o.rong / 100, F = B.nen('hoavan'); F.lay(f, R); for (let i = 0; i < F.Z.length; i++) F.Z[i] *= o.cao / 1.6; return R; }
  function trong(o, cx, B) { // mặt trống đồng: sao nhiều cánh, chim Lạc, các vành hoa văn
    const R = cx.rf * o.rong / 100, F = B.nen('hoavan'), h = o.cao, L = cx.line, m = clamp(Math.round(o.so2 || 14), 8, 18), r = R * .3, w = L * 2.2;
    F.hinh(r, (x, y) => { const t = Math.atan2(x, y), k = Math.abs(((t / TAU * m) % 1 + 1.5) % 1 - .5) * TAU / m, d = Math.hypot(x, y), u = d * Math.cos(k), v = d * Math.sin(k), tip = r, b = r * .42 * Math.tan(Math.PI / m); return Math.max(r * .4 - d, Math.min(b * (tip - u) / (tip - r * .42) - v, tip - u) * .98); }, s => h * smooth(-.1, .3, s));
    const vanh = (a, k) => O.vanh(F, R * a, w * (k || 1), h * .8), dai = (kieu, a, b) => O.dai(F, kieu, R * a, R * (b - a), h * .75, L, {});
    vanh(.345); if (R * .1 > 4.2) { dai('vong', .37, .47); vanh(.495); } const lo = R * .1 > 4.2 ? .515 : .37, hi = .81, band = R * (hi - lo), n = Math.max(3, Math.min(o.chim || 6, Math.floor(TAU * R * (lo + hi) / 2 / (band * 1.62)))), S = band / 1.56, rm = R * (lo + hi) / 2;
    for (let i = 0; i < n; i++) { const a0 = i / n * TAU, at = (u, v) => { const a = a0 - u * S / rm, q = rm + (v - .02) * S; return [q * Math.sin(a), q * Math.cos(a)]; }, net = (P, up) => F.net(cong(P.map(([u, v, k]) => [...at(u, v), Math.max(L, k * S)]), 7), h * (up || 1), { deu: 1 });
      net([[-.74, -.02, .06], [-.4, 0, .115], [0, .03, .14], [.32, .1, .1], [.5, .2, .075]]); F.cau(...at(.56, .23), Math.max(L * 1.6, .115 * S), Math.max(L * 1.5, .1 * S), 0, h * 1.15); net([[.62, .24, .062], [.88, .26, .05], [1.16, .23, .03]]); net([[.54, .32, .045], [.38, .43, .055], [.15, .47, .03]]);
      net([[.12, .1, .11], [.02, .4, .125], [-.2, .74, .04]]); net([[-.16, .08, .085], [-.33, .36, .1], [-.56, .62, .035]]); net([[.1, -.06, .105], [0, -.36, .12], [-.22, -.72, .04]]); net([[-.18, -.07, .08], [-.35, -.33, .095], [-.58, -.58, .035]]); for (const v of [.21, 0, -.21]) net([[-.66, v * .3 - .02, .05], [-.98, v * .85, .062], [-1.24, v * 1.2, .035]]); }
    vanh(.822); if (R * .07 > 3.2) dai('rang', .845, .915); vanh(.94); if (R * .035 > 1.6) vanh(.985, .9); return R;
  }
  function xoay(o, cx, B) { // hoa xoay nhiều tầng, mỗi tầng một vòng cánh viền nét
    const R = cx.rf * o.rong / 100, F = B.nen('hoavan'), h = o.cao, L = cx.line, m = clamp(Math.round(o.so2 || 8), 4, 20), t = clamp(Math.round(o.tang || 3), 1, 5), w = Math.max(L, .5 * o.manh2 || L * 1.15), r0 = R * .16; F.cau(0, 0, r0 * .52, r0 * .52, 0, h * 1.2); for (let i = 0; i < m; i++) { const a = i / m * TAU; F.cau(r0 * .86 * Math.sin(a), r0 * .86 * Math.cos(a), Math.max(L * 1.2, r0 * .2), Math.max(L * 1.2, r0 * .15), Math.PI / 2 - a, h); }
    for (let j = 0; j < t; j++) { const a0 = R * mix(.2, 1, j / t), a1 = R * mix(.2, 1, (j + 1) / t) * (j === t - 1 ? .985 : 1.03), n = m * (TAU * a0 / m > 26 ? 2 : 1), off = j % 2 ? .5 : 0, A = TAU / n; for (let i = 0; i < n; i++) { const c = (i + off) * A, at = (u, v) => { const q = a0 + (a1 - a0 - w) * v, a = c + u * A * .5; return [q * Math.sin(a), q * Math.cos(a), w]; }; F.net(cong([at(-.55, .02), at(-.93, .36), at(-.66, .72), at(0, 1), at(.66, .72), at(.93, .36), at(.55, .02)], 8), h * .85, { phang: true }); const sp = A * .5 * (a0 + a1) / 2; if (sp > L * 8) F.net(cong([at(0, .12), at(0, .4), at(0, .66)], 4), h * .85, { phang: true }); if (sp > L * 14) for (const s of [-1, 1]) F.net(cong([at(.2 * s, .14), at(.42 * s, .38), at(.3 * s, .62)], 5), h * .85, { phang: true }); } }
    return R;
  }
  function anh(o, cx, B) { const A = o.anh, R = cx.rf * o.rong / 100; if (!A || !A.d) return 0; const F = B.nen('hoavan'), { w, h: hh, d } = A, k = 2 * R / Math.hypot(w, hh) * (o.phong || 100) / 100, th = (o.nguong || 50) / 100 * 255, inn = N.edt(w, hh, i => d[i] < th), out = N.edt(w, hh, i => d[i] >= th), sd = new Float32Array(w * hh); for (let i = 0; i < sd.length; i++) sd[i] = (d[i] >= th ? Math.sqrt(inn[i]) - .5 : .5 - Math.sqrt(out[i])) * k; F.each(-R, -R, R, R, (x, y, q) => { const u = x / k + w / 2, v = hh / 2 - y / k; if (u < 0 || v < 0 || u > w - 1.01 || v > hh - 1.01) return; const i = u | 0, j = v | 0, p = u - i, r = v - j, a = j * w + i, L = A => (A[a] * (1 - p) + A[a + 1] * p) * (1 - r) + (A[a + w] * (1 - p) + A[a + w + 1] * p) * r, s = Math.min(L(sd), R - Math.hypot(x, y)); if (s < -3 * F.g) return; F.put(q, s, s > 0 ? o.cao * (o.bong ? .35 + .65 * L(d) / 255 : smooth(-.1, .25, s)) : 0); }); return R; }

  // ---------- Chữ ----------
  // R: bán kính vùng đặt chữ. Trả về { F, thin (mm) } hoặc { loi }
  function chuGiua(t, R, line, kb) {
    const f = new N.Field(513), F = new Nen(Math.min(R * 1.45, R + 26), kb); if (t.mask) { t.mask.least = 2.05 * line / R / (t.co / 100 * 1.2); t.mask.scale = 1; N.puff(f, t.mask, 1); } else { const w = N.write(t.noi); if (w.bad) return { loi: w.bad }; N.brush(f, w.options, 1, 1, line * 1.02 / R / (t.co / 100 * 1.2)); }
    const z = t.co / 100 * 1.2, h = t.cao; F.lay(f, R * z, { xoay: t.xoay * RAD, dx: t.dx, dy: t.dy }); lung(F, t.lung, h); return { F, thin: f.thin * R * z };
  }
  const lung = (F, kieu, h) => { const { S, Z } = F; for (let i = 0; i < S.length; i++) if (S[i] > 0) Z[i] = kieu === 'phang' ? h * smooth(-.12, .2, S[i]) : kieu === 'vat' ? h * Math.min(1, .45 + S[i] * .8) : h * Z[i]; };
  function chuVong(t, R, line, kb) { // chữ chạy theo vòng tròn bán kính R (chân chữ), t.co: cao chữ hoa (mm)
    const F = new Nen(R + t.co * 1.7 + 3, kb), lat = t.nguoc ? -1 : 1, lap = Math.max(1, t.lap | 0), pts = (u, v) => { const a = u / R, q = R + lat * v; return lat > 0 ? [q * Math.sin(a), q * Math.cos(a)] : [q * Math.sin(a), -q * Math.cos(a)]; }; let wide = 0, thin = 9;
    const go = (a, x, y) => { const c = Math.cos(a), s = Math.sin(a); return [x * c + y * s, -x * s + y * c]; };
    if (!t.mask) { const w = N.write(t.noi, true); if (w.bad) return { loi: w.bad }; const P = w.options[0], flat = P.flat(), lo = Math.min(...flat.map(p => p[0] - p[2])), hi = Math.max(...flat.map(p => p[0] + p[2])), k = Math.min(t.co / 330, TAU * R / lap * .94 / (hi - lo)); wide = (hi - lo) * k; for (let i = 0; i < lap; i++) for (const S of P) { const Q = N.curve(S, 9).map(([x, y, r]) => { const w = Math.max(line * 1.02, r * k), e = pts((x - (lo + hi) / 2) * k, -y * k), g = go(i / lap * TAU + (t.xoay || 0) * RAD * -1, e[0], e[1]); thin = Math.min(thin, 2 * w); return [g[0], g[1], w]; }); F.net(Q, 1, { full: 27 * k }); } }
    else { const M = t.mask, { w, h, a } = M, k = Math.min(t.co / (h - 24) * 1.25, TAU * R / lap * .94 / (w - 24)), inn = N.edt(w, h, i => a[i] < 128), out = N.edt(w, h, i => a[i] >= 128), sd = new Float32Array(w * h), rid = []; let top = 0; for (let i = 0; i < sd.length; i++) { sd[i] = (a[i] >= 128 ? Math.sqrt(inn[i]) - .5 : .5 - Math.sqrt(out[i])) * k; if (sd[i] > top) top = sd[i]; } for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, v = sd[i]; if (v > .5 * k && v >= sd[i - 1] && v >= sd[i + 1] && v >= sd[i - w] && v >= sd[i + w]) rid.push(v); } rid.sort((p, q) => p - q); const slim = rid[rid.length * .15 | 0] || line, grow = clamp(line * 1.02 - slim, 0, .4); thin = 2 * (slim + grow); wide = w * k;
      F.each(-F.E, -F.E, F.E, F.E, (x, y, q) => { for (let i = 0; i < lap; i++) { const g = go(-(i / lap * TAU) + (t.xoay || 0) * RAD, x, y), r = Math.hypot(g[0], g[1]), A = lat > 0 ? Math.atan2(g[0], g[1]) : Math.atan2(g[0], -g[1]), u = A * R / k + w / 2, v = h / 2 + (h / 2 - 12) - lat * (r - R) / k; if (u < 0 || v < 0 || u > w - 1.01 || v > h - 1.01) continue; const c = u | 0, j = v | 0, p = u - c, f = v - j, o = j * w + c, s = (sd[o] * (1 - p) + sd[o + 1] * p) * (1 - f) + (sd[o + w] * (1 - p) + sd[o + w + 1] * p) * f + grow; if (s > -3 * F.g) F.put(q, s, s > 0 ? .35 + .65 * Math.sqrt(1 - Math.pow(1 - Math.min(1, s / (top + grow)), 2)) : 0); } }); }
    lung(F, t.lung, t.cao); return { F, thin, wide };
  }

  // ---------- Dấu triện ----------
  function dau(t, line, kb) { // trả về nền của con dấu, tâm (0, 0), bán kính t.rong / 2
    const r = t.rong / 2, F = new Nen(r * 1.25 + 1.5, kb), sh = HINH[t.hinh], w = Math.max(2 * line, t.vien || 0), h = t.cao; let thin = 9;
    let T = null; if (O.TRIEN[t.net]) { const pad = sh ? (t.kieu === 'am' ? Math.max(line * 2, r * .1) + (t.vienDoi ? w * 1.7 + line * .9 : 0) : w + line * 1.7 + (t.vienDoi ? w * .8 + line * 1.3 : 0)) : 0, in0 = sh ? { vuong: t.net === 'hy' ? 1.02 : .86, chunhat: .72, tron: 1, bat: .96, mai: .78, sen: .8, la: .5, holo: .6, daoqua: .86 }[t.hinh] * r - pad : r; T = new Nen(F.E, kb); thin = O.trien(T, t.net, Math.max(3, in0 * Math.min(1.2, (t.co || 100) / 100)), line, h, 0, t.hinh === 'holo' ? -r * .38 : 0); }
    else if ((t.noi || '').trim()) { // chữ tự co cho vừa khít khuôn dấu, chừa mép
      const pad = t.kieu === 'am' ? Math.max(line * 2.2, r * .13) + (t.vienDoi ? w * 1.7 + line * .9 : 0) : w + line * 1.9 + (t.vienDoi ? w * .8 + line * 1.3 : 0), my = t.hinh === 'holo' ? -r * .38 : t.hinh === 'daoqua' ? -r * .06 : 0, to = (t.co || 100) / 100, k = t.mask ? null : N.write(t.noi); if (k && k.bad) return { loi: k.bad };
      const fit = !sh ? HINH.tron(r + pad) : t.kieu !== 'am' && (t.hinh === 'mai' || t.hinh === 'sen') ? HINH.tron(r * (t.hinh === 'mai' ? .84 : .9) + pad * .4) : sh(r), draw = (f, z) => { f.S.fill(-1); f.H.fill(0); if (t.mask) { t.mask.least = 2.05 * line / z; t.mask.scale = 1; N.puff(f, t.mask, 1); } else N.brush(f, k.options, 1, 1, line * 1.02 / z); };
      let z = r * .9, cx = 0, cy = 0; { const f = new N.Field(161), P = []; let x0 = 9, x1 = -9, y0 = 9, y1 = -9; draw(f, z); for (let j = 0; j < f.n; j++) for (let i = 0; i < f.n; i++) if (f.S[j * f.n + i] > 0) { const x = (i - f.n / 2) / f.k, y = (f.n / 2 - j) / f.k; P.push([x, y]); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (P.length) { cx = (x0 + x1) / 2; cy = (y0 + y1) / 2; let a = r * .1, b = r * 3; for (let q = 0; q < 12; q++) { const m = (a + b) / 2; let ok = true; for (const p of P) if (fit((p[0] - cx) * m, (p[1] - cy) * m + my) < pad) { ok = false; break; } if (ok) a = m; else b = m; } z = a * Math.min(1.3, to); } }
      const f = new N.Field(385);
      draw(f, z); T = new Nen(F.E, kb); T.lay(f, z, { dx: -cx * z, dy: my - cy * z }); thin = f.thin * z; }
    if (!sh) { if (T) { lung(T, 'phang', h); return { F: T, thin }; } return { F, thin }; }
    if (t.kieu === 'am') { F.hinh(r * 1.15, sh(r), s => h * smooth(-.12, .2, s)); if (T) F.khoet((x, y, q) => -T.S[q]); if (t.vienDoi) F.khoet((x, y) => Math.abs(sh(r)(x, y) - w * 1.7) - line * .75); }
    else { F.hinh(r * 1.15, (x, y) => { const s = sh(r)(x, y); return Math.min(s, w - s); }, h); if (t.vienDoi) F.hinh(r * 1.15, (x, y) => { const s = sh(r)(x, y) - w - line * 1.3; return Math.min(s, w * .8 - s); }, h); if (T) { F.khoet((x, y, q) => -T.S[q] - line * 1.5); lung(T, 'phang', h); for (let i = 0; i < T.S.length; i++) if (T.S[i] > -3) F.put(i, T.S[i], T.Z[i]); } }
    return { F, thin };
  }

  // ---------- Ghép ----------
  // cx: { d, line, lop, rf: bán kính lòng, day: cao mặt lòng, xa: bán kính xa nhất nhụy với tới, base(x, y): mặt đang có, tol, kb }
  function build(cx) {
    const { d, line, lop, rf, base, tol, kb } = cx, o = d.mat, ds = d.chu.filter(t => t.bat !== false && (t.noi || '').trim()), out = [], note = [], info = { net: [] }; cx.coChu = ds.some(t => t.kieu === 'giua');
    const E = Math.max(rf, cx.xa) + 3, B = new Bo(E, kb), add = (F, mau, ten, b, sink, op) => { if (F.used) out.push({ mau, ten, m: khoi(F, b, sink, tol, Object.assign({ thap: lop }, op)) }); };
    let tam = 0, nen = 0; const chuTrien = k => (o, cx, B) => { const R = cx.rf * o.rong / 100; info.net.push(['Chữ triện giữa lòng', O.trien(B.nen('hoavan'), k, R, cx.line, o.cao)]); return R; }, cao = { nhuy, 'mai-may': maiMay, trong, xoay, anh, tho: chuTrien('tho'), hy: chuTrien('hy'), loc: chuTrien('loc') };
    if (o.nen && o.kieu !== 'nhuy') { nen = o.nenCao; const r = rf * Math.min(100, o.rong + 2) / 100; B.nen('guong').hinh(r, HINH.tron(r), s => nen * (s < .8 ? Math.sqrt(Math.max(.1, 1 - Math.pow(1 - s / .8, 2))) : 1)); }
    if (cao[o.kieu]) tam = cao[o.kieu](o, cx, B); const guong = o.kieu === 'nhuy' && o.tam === 'guong', podR = guong ? tam : 0, podH = guong ? o.tamCao : nen;
    // triện viền
    const dvien = []; for (const v of d.vien || []) { if (v.bat === false) continue; const w = Math.max(line * (v.kieu === 'hat' ? 4 : 8), v.rong), r0 = Math.min(rf * v.o / 100, rf - .6) - w, F = B.nen('trienvien'); if (r0 < 3) { note.push('Triện viền quá rộng so với lòng đĩa.'); continue; } dvien.push([r0 - (v.ke ? line * 3.3 : 0), r0 + w + (v.ke ? line * 3.3 : 0)]); O.dai(F, v.kieu, r0, w, v.cao, line, { dam: (v.dam || 100) / 100 }); if (v.ke) { O.vanh(F, r0 - line * 2.2, line * 2.2, v.cao); O.vanh(F, r0 + w + line * 2.2, line * 2.2, v.cao); } info.net.push(['Triện viền', 2 * Math.max(line, w * (O.DAI[v.kieu].dam || .1) * (v.dam || 100) / 100)]); }
    // chữ và dấu trên lòng đĩa
    const cat = [], tren = []; ds.forEach((t, i) => { const R = t.kieu === 'vong' ? clamp(t.o / 100 * rf - t.co * .3, 4, rf * 1.6) : (podR ? podR - 1.2 : rf * .98), r = t.kieu === 'vong' ? chuVong(t, R, line, kb) : chuGiua(t, Math.max(6, R), line, kb); if (r.loi) { note.push(`Bộ chữ vẽ tay chưa có ký tự “${r.loi}”. Đổi sang phông khác cho dòng này.`); return; } info.net.push([`Chữ “${t.noi.replace(/\n/g, ' ').slice(0, 14)}”`, r.thin]); if (t.kieu === 'vong') { const hi = R + (t.nguoc ? t.co * .35 : t.co * 1.3), lo = R - (t.nguoc ? t.co * 1.3 : t.co * .35); for (const [p, r2] of dvien) if (hi > p + .3 && lo < r2 - .3) { note.push(`Chữ vòng “${t.noi.slice(0, 14)}” đang đè lên triện viền. Giảm bán kính vòng chữ hoặc cỡ chữ.`); break; } } (t.cach === 'noi' ? tren : cat).push({ F: r.F, t, mau: 'chu' + i, ten: 'chu ' + t.noi.replace(/\n/g, ' ') }); });
    for (const [i, t] of (d.trien || []).entries()) { if (t.bat === false || t.noi0 !== 'long') continue; const r = dau(t, line, kb - 1); if (r.loi) { note.push(`Bộ chữ vẽ tay chưa có ký tự “${r.loi}” trong dấu triện. Đổi phông cho dấu.`); continue; } const a = t.goc * RAD, q = t.xa / 100 * rf, F = new Nen(q + r.F.E + 1, kb), cx0 = q * Math.sin(a), cy0 = q * Math.cos(a), c = Math.cos(-t.xoay * RAD), s = Math.sin(-t.xoay * RAD); F.each(cx0 - r.F.E * 1.4, cy0 - r.F.E * 1.4, cx0 + r.F.E * 1.4, cy0 + r.F.E * 1.4, (x, y, p) => { const X = (x - cx0) * c - (y - cy0) * s, Y = (x - cx0) * s + (y - cy0) * c; if (Math.abs(X) > r.F.E - r.F.g || Math.abs(Y) > r.F.E - r.F.g) return; const sd = r.F.at(r.F.S, X, Y); if (sd > -3 * F.g) F.put(p, sd, r.F.at(r.F.Z, X, Y)); }); if (r.thin < 9) info.net.push(['Dấu triện', r.thin]); tren.push({ F, t: { cao: t.cao }, mau: 'trien' + i, ten: 'dau trien', dau: true }); }
    // khắc chìm và khảm: khoét gương, không có gương thì trải thêm một mặt mỏng rồi khoét
    if (cat.length) { const de = Math.max(...cat.map(c => c.t.cao)); let F = podR ? B.nen('guong') : null, top = podH; if (!podR) { F = B.nen(nen ? 'guong' : 'long'); const r = rf * .985; if (!nen) F.hinh(r, HINH.tron(r), s => de * (s < .7 ? Math.sqrt(Math.max(.1, 1 - Math.pow(1 - s / .7, 2))) : 1)); top = Math.max(nen, de); } for (const c of cat) { const G = c.F; F.khoet((x, y) => Math.abs(x) > G.E - G.g || Math.abs(y) > G.E - G.g ? 9 : -G.at(G.S, x, y)); if (c.t.cach === 'kham') add(G, c.mau, c.ten, (x, y) => base(x, y) + top, 0, { day: (x, y) => base(x, y) - .3, thap: 0, tran: base(0, 0) + top }); } info.khac = top; }
    if (cx.chiNen) return { nen: [...B.m.values()].map(b => b.F) }; // chỉ cần nền để vẽ hình nhỏ
    const TEN = { guong: 'guong hoa', nhuy: 'nhuy', phan: 'dau nhuy', hat: 'hat', hoavan: 'hoa van', trienvien: 'trien vien', long: 'mat long' };
    for (const { mau, tang, F } of B.m.values()) { const onPod = mau === 'hoavan' ? nen : 0; add(F, mau, TEN[mau], (x, y) => base(x, y) + onPod, onPod + .45, { mep: /^(nhuy|phan|hat)$/.test(mau) ? .34 : 0, tam: .8 }); }
    for (const c of tren) { const top = (x, y) => base(x, y) + (podR ? (Math.hypot(x, y) < podR + 2 ? podH : podH * smooth(podR + 7, podR + 2, Math.hypot(x, y))) : nen); add(c.F, c.mau, c.ten, top, .3, { mep: c.t.lung === 'tron' ? .34 : c.t.lung === 'vat' ? .45 : 0, day: (x, y) => (podR && Math.hypot(x, y) > podR - 1.4 ? base(x, y) - .45 : top(x, y) - .3) }); }
    info.note = note; info.podR = podR; info.podH = podH; return { parts: out, info };
  }
  return { build, chuGiua, chuVong, dau, nhuy };
})();
if (typeof module !== 'undefined') module.exports = Mat;
