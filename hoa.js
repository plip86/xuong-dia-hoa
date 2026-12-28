// Ghép cả đĩa hoa từ bản vẽ: các vòng cánh, cốt đĩa, tự đắp đáy, mặt hoa, đế, dấu dán trên cánh.
// Trong lúc dựng, z = 0 là đáy hoa. Vòng 0 là vòng ngoài cùng.
var Hoa = (function () {
  'use strict';
  const node = typeof module !== 'undefined', H = node ? require('./hinh.js') : Hinh, C = node ? require('./canh.js') : Canh, V = node ? require('./van.js') : Van, A = node ? require('./mat.js') : Mat, E = node ? require('./de.js') : De, O = node ? require('./noi.js') : Noi;
  const { TAU, RAD, clamp, mix, smooth, NONE } = H, EPS = .3;
  const lop = (x, h) => Math.max(1, Math.round(x / h)) * h; // làm tròn theo lớp in

  // Đổi một vòng cánh trong bản vẽ thành số đo thật (mm)
  function row(d, o, fit) {
    const R = d.D / 2, line = d.may.line, rf = d.long / 100 * R, c = Object.assign({}, o);
    c.r0 = Math.max(3, rf + o.goc); c.r1 = Math.max(c.r0 + 6, R * o.vuon / 100 * fit.r); c.day0 = Math.max(2, o.day0) * line; c.day1 = Math.max(2, o.day1) * line;
    c.z0 = o.nang + c.day0 / 2 / Math.max(.45, Math.cos(o.a0 * RAD)); c.z1 = Math.max(c.z0, d.H * o.cao / 100 * fit.z); c.phinh = o.phinh / 100; c.tip = Math.max(.5, line * 2.2); c.pha = 0; c.hat = d.hat || 1;
    c.spine = C.spine(c); const q = [0, 0, 0]; C.along(c.spine, c.spine.L * o.bung / 100, q); const cs = Math.max(0, Math.cos(q[2])); c.pitch = 2 * q[0] * Math.tan(Math.PI / Math.max(3, o.n)) * cs + TAU * q[0] / o.n * (1 - cs); c.half = Math.max(3, c.pitch * o.rong / 200); c.off = Math.PI / 2 + (o.xoay / 100) * TAU / o.n; return c;
  }
  const angle = (c, i) => c.off + i * TAU / c.n;
  // Cánh tự nhiên: mỗi cánh lệch một chút
  function vary(c, i) {
    if (!c.tn) return c; const r = H.rng(c.hat * 977 + i * 131 + Math.round(c.r0 * 7)), k = c.tn / 100, g = () => (r() + r() - 1), e = Object.assign({}, c);
    e.r1 = c.r1 - Math.abs(g()) * .09 * k * (c.r1 - c.r0); e.z1 = c.z1 * (1 - Math.abs(g()) * .16 * k); e.a1 = c.a1 + g() * 12 * k; e.khum = c.khum + g() * 14 * k; e.xoan = c.xoan + g() * 7 * k; e.half = c.half * (1 + g() * .09 * k); e.gon = c.gon + Math.abs(g()) * 1.1 * k; e.pha = r() * TAU; e.nhon = clamp(c.nhon + g() * 14 * k, 0, 100); e.lech = g() * .055 * k * TAU / c.n * 2; e.hat = c.hat + i; e.spine = C.spine(e); return e;
  }
  // Vòng đài lá: ôm sát dưới vòng cánh ngoài cùng, nằm ngay trên bàn in
  function sepal(d) { const o = d.vong[0], e = d.de; return Object.assign({}, o, { n: Math.max(3, Math.round(e.mui || o.n)), xoay: 50, goc: o.goc + 1.2, nang: 0, vuon: mix(o.goc / 3 + d.long, o.vuon, e.vuon / 100), cao: Math.max(8, o.cao * e.vuon / 100 * .82), a0: Math.max(o.a0 * .9, 16), a1: Math.max(28, o.a1 - 2), phinh: 34, uon: 0, rong: e.rong, nhon: 74, bung: 34, eo: 62, that: 0, vai: 30, khum: Math.min(26, o.khum), mep: 0, gon: 0, ranh: 0, xoan: 0, lom: 0, day0: 5, day1: 3, tn: 0, suong: 0, van: Object.assign({}, o.van, { kieu: 'sen', so: 6, cao: .4, mat: 'ngoai', chim: false }), giua: { rong: 1.6, cao: .6 }, vien: { rong: 0, cao: 0 }, mau2: { kieu: 'khong' }, dai: true }); }

  // Cốt đĩa: đáy phẳng, lòng phẳng, vành nối gốc các vòng cánh
  function hub(d, rows, o) {
    const R = d.D / 2, L = d.may.line, rf = d.long / 100 * R, day = lop(d.day, d.may.lop), out = Math.max(...rows.map(c => c.r0)), w = L * 3, h = Math.max(day + .6, Math.min(d.H * .6, day + d.thanh)), rb = Math.max(rf + w, out + .5), sl = 1 / Math.tan(d.may.goc * RAD), P = [];
    // đáy: chừa hốc cho dấu dưới đáy, hoặc rãnh khớp với đế rời
    if (o.dau) P.push([0, o.dau.h], [o.dau.r, o.dau.h], [o.dau.r, 0]); else P.push([0, 0]);
    if (o.rj) { const w2 = 1.75, s = Math.min(1.4, day - L * 1.6); P.push([o.rj - w2, 0], [o.rj - w2, s], [o.rj + w2, s], [o.rj + w2, 0]); }
    P.push([rb, 0]);
    if (d.thanh > .2) { const top = rb + h * sl * .8, inn = Math.max(rf + .4, top - Math.max(w, (top - rf) * .5)); P.push([top, h - .4], [top - .4, h], [Math.max(inn, rf + .6), h], [rf, day]); } else P.push([rb + .6, day * .55], [rb, day], [rf, day]);
    P.push([0, day]); return { m: H.revolve(P, 240), day, rf, rb, h };
  }
  // Dấu dưới đáy: chìm vào mặt đáy, chữ ngược để lật lên đọc xuôi
  function under(t, line, lp, r, h, tol, kb) { const s = A.dau(Object.assign({}, t, { kieu: 'duong', cao: 1 }), line, kb); if (s.loi) return s; const F = new O.Nen(r + 1.2, kb), G = s.F; F.hinh(r + .3, (x, y) => r + .3 - Math.hypot(x, y), 1); F.khoet((x, y) => { const u = -x, v = y; return Math.abs(u) > G.E - G.g || Math.abs(v) > G.E - G.g ? 9 : -G.at(G.S, u, v); }); return { m: O.khoi(F, () => 0, 0, tol, { thap: 0, tran: h + .25, day: () => 0 }), thin: s.thin }; }

  function mapped(M, A0, r) { // bản đồ làm mượt và bản đồ lấy thấp nhất quanh mỗi ô
    const n = M.n, S = new Float32Array(A0.length), L = new Float32Array(A0.length); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0, w = 0, lo = NONE; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const i = clamp(y + b, 0, n - 1) * n + clamp(x + a, 0, n - 1), z = A0[i]; if (z < -NONE / 2) continue; const k = 1 / (1 + a * a + b * b); s += z * k; w += k; if (z < lo) lo = z; } const i = y * n + x; S[i] = w ? s / w : -NONE; L[i] = w ? lo : -NONE; } return { S, L };
  }

  function flower(d, q) { // q: { k: bậc lưới cánh (0: tự chọn), kb: bậc lưới hình nổi, tol, g: ô bản đồ }
    const line = d.may.line, lp = d.may.lop, tan = Math.tan(d.may.goc * RAD), fit = { r: 1, z: 1 }, note = [], net = [], parts = [], R = d.D / 2, e = d.de, dai = e.kieu === 'dai' ? sepal(d) : null; let rows, foot = 0;
    // chỉnh cho đường kính và chiều cao cuối cùng đúng bằng số người dùng đặt
    for (let pass = 0; pass < 3; pass++) { rows = d.vong.map(o => row(d, o, fit)); let r = 0, z = 0; foot = 0; for (const c of rows) { const G = C.grid(c, 5, null); for (let i = 0; i < G.T.length; i += 3) { r = Math.max(r, Math.hypot(G.T[i], G.T[i + 1])); z = Math.max(z, G.T[i + 2]); foot = Math.max(foot, Math.hypot(G.B[i], G.B[i + 1]) - Math.max(0, G.B[i + 2]) / tan); } } fit.r *= clamp(R / r, .7, 1.4); fit.z *= clamp(d.H / z, .5, 2); }
    rows = (dai ? [dai] : []).concat(d.vong).map(o => row(d, o, fit)); const flat = rows[rows.length - 1].a0 < 16;
    // đế
    const solidBase = e.kieu !== 'khong' && e.kieu !== 'dai', roi = solidBase && e.roi, hb = solidBase ? lop(e.cao, lp) : 0, dd = (d.trien || []).find(t => t.bat !== false && t.noi0 === 'day' && ((t.noi || '').trim() || O.TRIEN[t.net])), dh = lp * 3; let dr = dd ? dd.rong / 2 + 2.5 : 0;
    const rough = hub(d, rows, {}), rj = roi ? Math.max(dr + 4, rough.rb * .62) : 0; if (dd) { dr = Math.min(dr, rough.rb - 4); }
    const cot = hub(d, rows, { dau: dd && (!solidBase || roi) ? { r: dr, h: dh } : null, rj: roi && rj < rough.rb - 4 ? rj : 0 }), chan = Math.max(cot.rb, foot + .6);
    const M = new H.Map2(Math.max(R, solidBase ? chan * e.rong / 100 * 1.05 : 0) + 6, q.g || 1), NG = M.make(-NONE), ground = NG.slice(); let base = null, bed = 0;
    if (solidBase) { base = E.build(Object.assign({}, e, { cao: hb }), chan, rows[0].n, line, lp, q.tol, { goc: d.may.goc, rj, day: dd && !roi && e.kieu !== 'la-sen' ? { r: dr, h: dh } : null }); for (const p of base.parts) { if (!roi) M.scan(ground, p.m.pos, p.m.idx, true); parts.push({ nhom: 'de', mau: p.mau, ten: p.ten, m: p.m, at: [0], roi }); } if (!roi) bed = -hb; }
    if (dd) { const u = under(dd, line, lp, dr, dh, q.tol, q.kb - 1); if (u.loi) note.push(`Dấu dưới đáy: bộ chữ vẽ tay chưa có ký tự “${u.loi}”.`); else { net.push(['Dấu dưới đáy', u.thin]); parts.push({ nhom: solidBase && !roi ? 'de' : 'cot', mau: solidBase && !roi ? 'de' : 'cot', ten: 'dau duoi day', m: H.turn(u.m, 0, bed), at: [0] }); } }
    M.scan(ground, cot.m.pos, cot.m.idx, true); const box = m => ({ lo: M.scan(M.make(NONE), m.pos, m.idx, false), hi: M.scan(NG.slice(), m.pos, m.idx, true) }), stack = [box(cot.m)]; if (base && !roi) for (const p of base.parts) stack.push(box(p.m)); const floor = M.scan(NG.slice(), cot.m.pos, cot.m.idx, true); parts.push({ nhom: 'cot', mau: 'cot', ten: 'cot dia', m: cot.m, at: [0] });
    // từng vòng cánh, từ ngoài vào trong
    let fill = 0; const info = { chan: 0 }; rows.forEach((c, ri) => {
      const all = []; for (let i = 0; i < c.n; i++) all.push(vary(c, i)); const uniq = c.tn ? all : [c], raw = uniq.map(x => C.grid(x, 5, null)), I = C.coarse(33, 1), dir = i => { const a = angle(c, i) + (all[i].lech || 0); return [Math.cos(a), Math.sin(a), a]; }, pick = i => raw[c.tn ? i : 0];
      const Br = M.make(NONE), Tr = NG.slice(); for (let i = 0; i < c.n; i++) { const [u, v] = dir(i), G = pick(i); M.scan(Br, G.B, I, false, u, v); M.scan(Tr, G.T, I, true, u, v); }
      for (let i = 0; i < Br.length; i++) if (Br[i] < NONE && Br[i] < 0) Br[i] = 0; let F = Br;
      if (d.may.dap) { let r, a = d.may.goc; for (;; a -= 3) { r = H.drain(M, Br, stack, bed, Math.tan(a * RAD), q.lan); if (r.fine || a <= 28) break; } info.goc = Math.min(info.goc || 90, a); F = r.F; for (let i = 0; i < F.length; i++) if (F[i] < NONE && F[i] > r.G[i] && F[i] - r.G[i] < .36 && !r.held[i]) F[i] = r.G[i]; /* sát nền quá thì hạ hẳn xuống nền */ info.lan = Math.max(info.lan || 0, r.pass); }
      const big = Math.max(c.spine.L, 2 * c.half), k = q.k || clamp(Math.ceil(Math.log2(big / q.o)), 7, uniq.length > 6 ? 8 : 9);
      uniq.forEach((x, u) => { // đáy từng cánh: hạ xuống tới mặt tự đỡ, hoặc tới mặt trên của thứ nằm ngay dưới
        const [a, b, w0] = dir(u), own = M.make(NONE), near = NG.slice(); M.scan(own, raw[u].B, I, false, a, b); for (const s of [-2, -1, 1, 2]) { if (c.n < 3) continue; const j = (u + s + c.n * 2) % c.n; if (j === u) continue; const [y0, y1] = dir(j), t = NG.slice(); M.scan(t, pick(j).T, I, true, y0, y1); for (let i = 0; i < t.length; i++) if (t[i] > near[i] && t[i] < own[i] - .02) near[i] = t[i]; }
        const drop = M.make(0); let sum = 0; if (d.may.dap) for (let i = 0; i < own.length; i++) { const z = Math.max(0, own[i]); if (own[i] >= NONE) continue; const g = ground[i]; let to; if (g > z - .02) { if (F[i] > Br[i] - .05) continue; to = F[i]; } else if (near[i] > -NONE / 2 && z - near[i] < 9) to = Math.max(near[i], g) - EPS; else to = Math.max(F[i], g > -NONE / 2 ? g - EPS : bed); const v = z - to; if (v > .04) { drop[i] = v; sum += v; } } fill += sum * M.g * M.g * (c.tn ? 1 : c.n) / 1000;
        const G = C.grid(x, k, V.make(x, line)), { B, T, D, FX, FY, O: Ol, n } = G; for (let i = 0; i < B.length; i += 3) { if (B[i + 2] < 0) B[i + 2] = 0; if (T[i + 2] < 0) T[i + 2] = 0; const v = M.at(drop, B[i] * a - B[i + 1] * b, B[i] * b + B[i + 1] * a); if (v > .02) B[i + 2] = Math.max(bed, B[i + 2] - v); }
        const m2 = x.mau2 || {}, key = c.dai ? 'de' : 'canh' + (dai ? ri - 1 : ri), at = c.tn ? [w0] : all.map((_, i) => dir(i)[2]), put = (mau, ten, m) => parts.push({ nhom: c.dai ? 'de' : 'canh', vong: c.dai ? -1 : dai ? ri - 1 : ri, mau, ten, m, at }), nm = c.dai ? 'dai la' : 'canh vong ' + ((dai ? ri - 1 : ri) + 1);
        if (!m2.kieu || m2.kieu === 'khong') put(key, nm, C.solid(G, q.tol, null));
        else if (m2.kieu === 'haimat') { const mid = { n: G.n, k: G.k, T: G.M.slice(), B, M: G.M, N: G.N }; for (let i = 2; i < mid.T.length; i += 3) if (mid.T[i] < 0) mid.T[i] = 0; put(key, nm + ' mat trong', C.solid({ n: G.n, k: G.k, T, B: mid.T }, q.tol, null)); put(key + 'b', nm + ' mat ngoai', C.solid({ n: G.n, k: G.k, T: mid.T, B }, q.tol, null)); }
        else { const S = new Float32Array(n * n), L = x.spine.L, u0 = m2.muc / 100, wide = Math.max(line * 2.4, m2.muc / 100 * 16); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = j * n + i, w = Ol.W[j], s = w > 1e-6 ? FY[o] / w : 0; S[o] = m2.kieu === 'dau' ? FX[o] - L * (1 - u0 + .2 * (1 - s * s) - .1) : m2.kieu === 'goc' ? L * u0 * (1 - .35 * s * s) - FX[o] : Math.min(wide - D[o], FX[o] - 3); if (Math.abs(S[o]) < 1e-4) S[o] = 1e-4; } const inv = S.map(v => -v); let on = 0; for (const v of S) if (v > 0) on++; if (on > n * 2) put(key + 'b', nm + ({ dau: ' dau canh', goc: ' goc canh', vien: ' vien canh' }[m2.kieu]), C.solid(G, q.tol, S)); if (on < n * n - n * 2) put(key, nm, C.solid(G, q.tol, inv)); }
      });
      stack.push({ lo: F, hi: Tr }); for (let i = 0; i < Tr.length; i++) { if (Tr[i] > ground[i]) ground[i] = Tr[i]; if (Tr[i] > floor[i]) floor[i] = Tr[i]; }
      const mong = Math.min(c.day0, c.day1); if (!c.dai) { net.push([`Mép cánh vòng ${(dai ? ri : ri + 1)}`, mong]); if (c.van.kieu !== 'khong' && c.van.cao) net.push([`Vân cánh vòng ${(dai ? ri : ri + 1)}`, c.van.rong]); }
    });
    return { parts, note, net, fill, lan: info.lan, goc: info.goc, lift: roi ? 0 : hb, bedRoi: -hb, foot: chan, bed, roi, cot, rows, M, floor, flat, top: ground, base: base && base.info, dai: !!dai };
  }

  // Dấu dán trên cánh
  function petals(d, q, f, parts, note, net) {
    for (const [ti, t] of (d.trien || []).entries()) { if (t.bat === false || t.noi0 !== 'canh' || !(t.noi || '').trim() && !O.TRIEN[t.net] && !O.HINH[t.hinh]) continue; const line = d.may.line, c = f.rows[clamp(Math.round(t.vong || 1) - 1, 0, d.vong.length - 1) + (f.dai ? 1 : 0)], s = A.dau(t, line, q.kb - 1); if (s.loi) { note.push(`Dấu trên cánh: bộ chữ vẽ tay chưa có ký tự “${s.loi}”.`); continue; } if (s.thin < 9) net.push(['Dấu trên cánh', s.thin]);
      const at = []; for (let i = 0; i < c.n; i++) { const x = vary(c, i); at.push([x, angle(c, i) + (x.lech || 0)]); } const use = t.moi ? at : at.slice(0, 1), put = (x, L) => { const r = E.dan(x, s.F, x.spine.L * t.doc / 100, t.xoay * RAD, .5, d.may.lop, q.tol); if (r.out && !note.some(n => n.startsWith('Dấu trên cánh đang'))) note.push('Dấu trên cánh đang tràn ra ngoài mép cánh. Thu nhỏ dấu hoặc dời vị trí.'); parts.push({ nhom: 'trien', so: ti, mau: 'trien' + ti, ten: 'dau tren canh', m: r.m, at: L }); };
      if (c.tn) for (const [x, w] of use) put(x, [w]); else put(c, use.map(e => e[1])); }
  }

  const nho = new Map(), key = (d, q) => JSON.stringify([d.D, d.H, d.long, d.day, d.thanh, d.hat, d.may.line, d.may.lop, d.may.goc, d.may.dap, d.de, d.vong, (d.trien || []).filter(t => t.noi0 === 'day'), q], (k, v) => k === 'd' && v && v.length > 64 ? undefined : k === 'b64' ? undefined : k === 'mask' && v ? v.id : v);
  function build(d, q) {
    const K = key(d, q); let f = nho.get(K); if (f) nho.delete(K); else f = flower(d, q); nho.set(K, f); while (nho.size > 3) nho.delete(nho.keys().next().value);
    const parts = f.parts.slice(), note = f.note.slice(), net = f.net.slice(), line = d.may.line, lp = d.may.lop, { M, floor, flat, cot, rows } = f, R = d.D / 2; petals(d, q, f, parts, note, net);
    // mặt hoa phủ theo mặt đang có
    const near = f.near || (f.near = mapped(M, floor, 1)), rf = cot.rf, xa = flat ? rf + (R - rf) * .55 : rf - .4, inR = flat ? Math.max(2, Math.min(...rows.map(c => c.r0)) - 1.2) : rf - .2, face = A.build({ d, line, lop: lp, rf, day: cot.day, xa, tol: q.tol, kb: q.kb, base: (x, y) => Math.hypot(x, y) < inR ? cot.day : Math.max(.4, M.at(near.S, x, y, -NONE)) });
    for (const p of face.parts) parts.push({ nhom: p.mau.startsWith('chu') ? 'chu' : p.mau.startsWith('trien') && p.mau !== 'trienvien' ? 'trien' : p.mau === 'trienvien' ? 'vien' : 'mat', so: +(/\d+$/.exec(p.mau) || [0])[0], mau: p.mau, ten: p.ten, m: p.m, at: [0] }); note.push(...face.info.note); net.push(...face.info.net);
    return Object.assign({}, f, { parts, note, net, face: face.info });
  }
  return { build, row, hub, lop, angle, nho };
})();
if (typeof module !== 'undefined') module.exports = Hoa;
