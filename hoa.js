// Ghép cả đĩa hoa từ bản vẽ: các vòng cánh, cốt đĩa, tự đắp đáy, mặt hoa, đế, dấu dán trên cánh.
// Trong lúc dựng, z = 0 là đáy hoa. Vòng 0 là vòng ngoài cùng.
var Hoa = (function () {
  'use strict';
  const node = typeof module !== 'undefined', H = node ? require('./hinh.js') : Hinh, C = node ? require('./canh.js') : Canh, V = node ? require('./van.js') : Van, A = node ? require('./mat.js') : Mat, E = node ? require('./de.js') : De, O = node ? require('./noi.js') : Noi, Y = node ? require('./day.js') : Day;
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

  // Cốt đĩa: lòng phẳng, vành nối gốc các vòng cánh. o: { tran: độ dày tấm đáy bên dưới, mui: các múi chân cánh (không có thì vách tròn, nằm khuất trong cánh) }
  const chia = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .8), L = []; for (let i = 1; i < n; i++) L.push([mix(a[0], b[0], i / n), mix(a[1], b[1], i / n)]); return L; };
  function hub(d, rows, o) {
    const R = d.D / 2, L = d.may.line, rf = d.long / 100 * R, day = lop(d.day, d.may.lop), out = Math.max(...rows.map(c => c.r0)), w = L * 3, h = Math.max(day + .6, Math.min(d.H * .6, day + d.thanh)), rb = Math.max(rf + w, out + .5), lim = 1 / Math.tan(d.may.goc * RAD), da = o.tran - d.may.lop;
    const top = rb + h * lim * .8, inn = Math.max(rf + .4, top - Math.max(w, (top - rf) * .5));
    if (d.thanh <= .2) return { m: H.revolve([[0, da], [rb + .6, da], [rb + .6, Math.max(da + .2, day * .55)], [rb, day], [rf, day], [0, day]], 240), day, rf, rb, h, r0: rb, inn };
    // vách ngoài: có múi thì lùi sau lưng cánh, tới khe giữa hai cánh thì theo đúng múi, khe sâu nhất cũng chừa đủ ba đường nhựa; không có múi thì vách tròn, nằm khuất trong cánh
    const KZ = 9, cao = i => mix(da, h - .4, i / KZ); let V, r0 = rb; if (o.mui) { r0 = rf + w * 1.2; const c2 = clamp((inn + w * 1.4 - r0) / h, .2, lim * .97); V = Y.vachSau(o.low, o.M, o.mui, Array.from({ length: KZ + 1 }, (_, i) => { const z = cao(i); return { z, day: r0 + z * c2 }; }), 360); } else V = Array.from({ length: KZ + 1 }, (_, i) => { const X = [], Y2 = [], r = mix(rb, top, i / KZ); for (let s = 0; s < 360; s++) { const a = s / 360 * TAU; X.push(r * Math.cos(a)); Y2.push(r * Math.sin(a)); } return { X, Y: Y2, z: cao(i) }; });
    // mai(x, y): độ cao tối đa của cốt đĩa tại đó. Vách cao quá mái thì cắt ngang ngay trên vách, không đẩy thẳng xuống kẻo lòi ra ngoài lưng cánh.
    const dung = mai => {
      const n = V[0].X.length, W = V.map(v => ({ X: v.X.slice(), Y: v.Y.slice(), Z: new Array(n).fill(v.z), z: v.z })), dinh = []; for (let s = 0; s < n; s++) { let k = KZ, P = [V[KZ].X[s], V[KZ].Y[s], V[KZ].z]; if (mai && mai(P[0], P[1]) < P[2]) { while (k > 0) { let thay = null; for (let u = 1; u <= 4; u++) { const t = u / 4, x = mix(V[k].X[s], V[k - 1].X[s], t), y = mix(V[k].Y[s], V[k - 1].Y[s], t), z = mix(V[k].z, V[k - 1].z, t); if (z <= mai(x, y)) { thay = [x, y, z]; break; } } if (thay) { P = thay; break; } k--; } if (!k) P = [V[0].X[s], V[0].Y[s], V[0].z]; } for (let i = 0; i <= KZ; i++) if (V[i].z > P[2]) { W[i].X[s] = P[0]; W[i].Y[s] = P[1]; W[i].Z[s] = P[2]; } dinh.push(P); }
      const lm = Math.max(...dinh.map(p => Math.hypot(p[0], p[1]))), tron = (z, f, gap) => { const X = [], Y2 = [], Z = []; for (const p of dinh) { const l = Math.hypot(p[0], p[1]), q = Math.min(l, f(l)) / l, x = p[0] * q, y = p[1] * q; X.push(x); Y2.push(y); Z.push(Math.min(z, mai ? Math.max(day, mai(x, y)) : z)); } return { X, Y: Y2, Z, z, gap }; };
      const b1 = Math.max(1, Math.ceil((lm - .4 - inn) / .8)), vanh = [tron(h, l => l - .4, true)]; for (let i = 1; i < b1; i++) vanh.push(tron(h, l => mix(l - .4, inn, i / b1))); vanh.push(tron(h, () => inn, !mai)); for (const [r, z] of chia([inn, h], [rf, day])) vanh.push(tron(z, () => r)); vanh.push(tron(day, () => rf, true)); W[KZ].gap = true; return Y.cuon(W.concat(vanh)); };
    return { m: null, dung, day, rf, rb, h, r0, inn };
  }
  // Lõi giữa khi đế rời: mặt đáy phẳng có rãnh khớp với đế, thêm hốc cho dấu dưới đáy
  function loi(d, day, o) { const s = Math.min(1.4, day - d.may.line * 1.6), w2 = 1.75, P = o.dau ? [[0, o.dau.h], [o.dau.r, o.dau.h], [o.dau.r, 0]] : [[0, 0]]; P.push([o.rj - w2, 0], [o.rj - w2, s], [o.rj + w2, s], [o.rj + w2, 0], [o.r, 0], [o.r, day], [0, day]); return H.revolve(P, 240); }
  // Dấu dưới đáy: chìm vào mặt đáy, chữ ngược để lật lên đọc xuôi
  function under(t, line, lp, r, h, tol, kb) { const s = A.dau(Object.assign({}, t, { kieu: 'duong', cao: 1 }), line, kb); if (s.loi) return s; const F = new O.Nen(r + 1.2, kb), G = s.F; F.hinh(r + .3, (x, y) => r + .3 - Math.hypot(x, y), 1); F.khoet((x, y) => { const u = -x, v = y; return Math.abs(u) > G.E - G.g || Math.abs(v) > G.E - G.g ? 9 : -G.at(G.S, u, v); }); return { m: O.khoi(F, () => 0, 0, tol, { thap: 0, tran: h + .25, day: () => 0 }), thin: s.thin }; }

  function mapped(M, A0, r) { // bản đồ làm mượt và bản đồ lấy thấp nhất quanh mỗi ô
    const n = M.n, S = new Float32Array(A0.length), L = new Float32Array(A0.length); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0, w = 0, lo = NONE; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const i = clamp(y + b, 0, n - 1) * n + clamp(x + a, 0, n - 1), z = A0[i]; if (z < -NONE / 2) continue; const k = 1 / (1 + a * a + b * b); s += z * k; w += k; if (z < lo) lo = z; } const i = y * n + x; S[i] = w ? s / w : -NONE; L[i] = w ? lo : -NONE; } return { S, L };
  }

  // độ cao mặt dưới tại một điểm (âm là nằm sát bàn in), chỉ tính vòng cánh ngoài
  const caoDay = (L, mui, tan, r0) => (x, y) => { let z = (Math.hypot(x, y) - r0) * tan; if (mui) return Math.min(z, mui.cao(x, y)); for (const [c, s, q] of L) { const X = x * c + y * s, Y1 = -x * s + y * c; if (X < 0 || Math.abs(Y1) > X * 2) continue; const n1 = q.NB + 1, P = q.P[Y1 < 0 ? 1 : 0], Z = q.Z[Y1 < 0 ? 1 : 0]; let b = 1e9, v = 99; for (let i = 0; i < Z.length; i += 2) { const e = (P[i * 3] - X) * (P[i * 3] - X) + (P[i * 3 + 1] - Y1) * (P[i * 3 + 1] - Y1); if (e < b) { b = e; v = Z[i]; } } if (b < 9 && v < z) z = v; } return z; };

  // Nới bản đồ nắp ra ngoài mép cánh, càng xa càng được cao (dốc tan), xa quá rong mm thì thôi chặn
  function loang(M, A, tan, rong) {
    const { n, g } = M, D = new Float32Array(A.length), F = A.slice(), s1 = g, s2 = g * Math.SQRT2; for (let i = 0; i < A.length; i++) D[i] = A[i] < NONE ? 0 : NONE;
    const xet = (q, p, s) => { if (A[q] < NONE || F[p] >= NONE) return; const z = F[p] + s * tan; if (z < F[q] && D[p] + s <= rong) { F[q] = z; D[q] = D[p] + s; } };
    for (let v = 0; v < 2; v++) { for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) { const q = y * n + x; xet(q, q - 1, s1); xet(q, q - n, s1); xet(q, q - n - 1, s2); xet(q, q - n + 1, s2); } for (let y = n - 2; y > 0; y--) for (let x = n - 2; x > 0; x--) { const q = y * n + x; xet(q, q + 1, s1); xet(q, q + n, s1); xet(q, q + n + 1, s2); xet(q, q + n - 1, s2); } }
    A.set(F); return A;
  }
  // Ép một cánh nằm dưới nắp. Chỗ nào cả lưng cánh cũng lòi lên trên nắp thì hai mặt chập lại, phần đó mất hẳn.
  function epNap(M, K1, G, a) {
    const { T, B, M: Md } = G, cs = Math.cos(a), sn = Math.sin(a), lay = (P, q) => M.at(K1, P[q] * cs - P[q + 1] * sn, P[q] * sn + P[q + 1] * cs, NONE); let co = 0;
    for (let q = 0; q < T.length; q += 3) { const zt = lay(T, q), zb = lay(B, q); const het = B[q + 2] > zb; let dung = het; if (T[q + 2] > zt) { T[q + 2] = Math.max(0, zt); dung = true; } if (!dung) continue; co++; if (het) { B[q] = T[q]; B[q + 1] = T[q + 1]; B[q + 2] = T[q + 2]; } Md[q + 2] = clamp(Md[q + 2], Math.min(B[q + 2], T[q + 2]), T[q + 2]); }
    return co;
  }
  const giap = (x, g) => g ? Object.assign({}, x, { noi: g.noi, kin: g.kin, tu: g.tu }) : x; // gắn đường giáp vào một cánh
  function flower(d, q) { // q: { k: bậc lưới cánh (0: tự chọn), kb: bậc lưới hình nổi, tol, g: ô bản đồ }
    const line = d.may.line, lp = d.may.lop, tan = Math.tan((d.may.goc + .5) * RAD), fit = { r: 1, z: 1 }, note = [], net = [], parts = [], R = d.D / 2, e = d.de, dai = e.kieu === 'dai' ? sepal(d) : null; let rows;
    // chỉnh cho đường kính và chiều cao cuối cùng đúng bằng số người dùng đặt
    for (let pass = 0; pass < 3; pass++) { rows = d.vong.map(o => row(d, o, fit)); let r = 0, z = 0; for (const c of rows) { const G = C.grid(c, 5, null); for (let i = 0; i < G.T.length; i += 3) { r = Math.max(r, Math.hypot(G.T[i], G.T[i + 1])); z = Math.max(z, G.T[i + 2]); } } fit.r *= clamp(R / r, .7, 1.4); fit.z *= clamp(d.H / z, .5, 2); }
    rows = (dai ? [dai] : []).concat(d.vong).map(o => row(d, o, fit)); const cuoi1 = rows[rows.length - 1], flat = cuoi1.a0 < 16 || (cuoi1.a0 < 34 && cuoi1.r0 < d.long / 100 * R - 2), day0 = lop(d.day, lp), tran = Math.max(lp * 2, Math.min(lp * Math.max(3, Math.round(.8 / lp)), day0 - lp)), zb = tran - lp;
    // chân cánh
    const vao = dai ? 1 : 0, hv = Math.max(day0 + .6, Math.min(d.H * .6, day0 + d.thanh)), quat = (c, nen, o) => Y.quat(c, d.may.dap ? tan : 1e-4, nen, o), ngoai = (c0 => (c0.tn ? Array.from({ length: c0.n }, (_, i) => vary(c0, i)) : [c0]).map(x => { const g = Y.giapCanh(x, hv), q = quat(giap(x, g), null, { h: hv, giap: g }); q.giap = g; return q; }))(rows[vao]), huong = i => { const c = rows[vao], a = angle(c, i) + (c.tn ? vary(c, i).lech || 0 : 0); return [Math.cos(a), Math.sin(a), ngoai[c.tn ? i : 0]]; }, mui = ngoai.every(x => x.mui) ? Y.vongMui(Array.from({ length: rows[vao].n }, (_, i) => huong(i))) : null, themNoi = (x, i) => giap(x, ngoai[i].giap);
    // lưng vòng cánh ngoài, dựng thô để biết vách cốt đĩa được phép đứng ở đâu
    const haLung = (G, f, B, i, o, sat) => { const z = B[i + 2] - f.ha(G.FX[o], G.FY[o]); return sat && mui ? f.mui.uon(z, B[i], B[i + 1]) : f.ep(z); }, M5 = mui ? new H.Map2(Math.max(...ngoai.map(x => x.mui.c0 + x.mui.R0)) + hv * 1.6 + 8, .7) : null, low5 = M5 && M5.make(NONE);
    if (mui) { const c = rows[vao], T = ngoai.map((f, i) => { const G = C.grid(themNoi(c.tn ? vary(c, i) : c, i), 6, null), B = G.B; for (let q = 0, o = 0; q < B.length; q += 3, o++) B[q + 2] = haLung(G, f, B, q, o, true); return B; }), I = C.coarse(65, 1); for (let i = 0; i < c.n; i++) { const [u, v] = huong(i); M5.scan(low5, T[c.tn ? i : 0], I, false, u, v); } }
    const cot = hub(d, rows.slice(vao), { tran, mui, low: low5, M: M5 });
    let foot = mui ? cot.r0 : cot.rb; rows.forEach((c, i) => { foot = Math.max(foot, i === vao ? Math.max(...ngoai.map(x => Math.max(x.xa, x.mui ? x.mui.c0 + x.mui.R0 : 0))) : quat(c).xa); });
    // đế
    const solidBase = e.kieu !== 'khong' && e.kieu !== 'dai', roi = solidBase && e.roi, hb = solidBase ? lop(e.cao, lp) : 0, dd0 = (d.trien || []).find(t => t.bat !== false && t.noi0 === 'day' && ((t.noi || '').trim() || O.TRIEN[t.net])), dh = lp * 3, dr0 = dd0 ? Math.min(dd0.rong / 2 + 2.5, cot.rb - 4) : 0, dau = dd0 ? under(dd0, line, lp, dr0, dh, q.tol, q.kb - 1) : null, dd = dau && !dau.loi ? dd0 : null, dr = dd ? dr0 : 0, rj0 = roi ? Math.max(dr + 4, cot.rb * .62) : 0, rj = rj0 < cot.rb - 5.5 ? rj0 : 0, chan = foot + .6;
    const M = new H.Map2(Math.max(R, solidBase ? chan * e.rong / 100 * 1.05 : 0) + 6, q.g || 1), NG = M.make(-NONE), ground = NG.slice(); let base = null, bed = 0;
    const sauNet = Math.min(lp * 3, tran - lp) - .04, netDe = solidBase && e.khac !== false && hb >= tran + lp * 2 ? { sau: sauNet, tran, rong: Math.max(.95, line * 2.3) } : null;
    if (solidBase) { base = E.build(Object.assign({}, e, { cao: hb }), chan, rows[0].n, line, lp, q.tol, { goc: d.may.goc, rj, net: netDe, day: dd && !roi ? { r: dr, h: dh } : null }); for (const p of base.parts) { if (!roi) M.scan(ground, p.m.pos, p.m.idx, true); parts.push({ nhom: 'de', mau: p.mau, ten: p.ten, m: p.m, at: [0], roi }); } if (!roi) bed = -hb;
      const I2 = base.info.net; if (I2) { const n2 = e.kieu === 'mui' ? Math.max(3, e.mui || d.vong[0].n) : d.vong[0].n, c0 = d.vong[0], off = e.kieu === 'mui' ? Math.PI / 2 : Math.PI / 2 + c0.xoay / 100 * TAU / c0.n, L2 = Array.from({ length: n2 }, (_, i) => { const a = off + i * TAU / n2; return [Math.cos(a), Math.sin(a), { chan: I2.bien(a) }]; }), trong = dd && !roi ? dr : 0;
        parts.push({ nhom: 'de', mau: 'de', ten: 'net duoi de', m: Y.tamDe({ k: q.kb, R: I2.R, bien: I2.bien, z0: -hb, tran, trong, khac: Y.net(L2, { sau: sauNet, line, sen: d.loai !== 'mai' && d.loai !== 'dao', chua: trong, cao: (x, y) => Math.hypot(x, y) - I2.bien(Math.atan2(y, x)) }) }, q.tol), at: [0], roi }); } }
    if (dau && dau.loi) note.push(`Dấu dưới đáy: bộ chữ vẽ tay chưa có ký tự “${dau.loi}”.`); else if (dd) { net.push(['Dấu dưới đáy', dau.thin]); parts.push({ nhom: solidBase && !roi ? 'de' : 'cot', mau: solidBase && !roi ? 'de' : 'cot', ten: 'dau duoi day', m: H.turn(dau.m, 0, bed), at: [0] }); }
    // Cánh vòng trong nằm trên hết: mỗi vòng là một cái nắp, những gì ở dưới (vòng ngoài, vành quanh lòng) không được chọc lên. nap[ri]: độ cao tối đa của vòng ri tại mỗi ô (NONE: không bị chặn)
    let tuVan = 0, rLong = 0; const nap = rows.map(() => null), co = cot.h > cot.day + .3 && !flat; { const ng = 49, I = C.coarse(ng, 1), DE = []; let cu = null; for (let ri = rows.length - 1; ri >= (co ? vao : 1); ri--) {
      const c = rows[ri], x0 = Math.min(cot.rf, ...rows.slice(0, ri + 1).map(x => x.r0)), lui = Math.max(2, c.r0 - x0 + 4), lay = ke => { const A = M.make(NONE), lam = x => C.ruot(ri === vao || c.dai ? x : giap(x, Y.giapCanh(x, 0)), ng, ke ? M.g : M.g * 2, ke ? lui : lui / Math.max(.3, Math.cos(c.a0 * RAD)), ke), P0 = c.tn ? null : lam(c); for (let i = 0; i < c.n; i++) { const x = vary(c, i), a = angle(c, i) + (x.lech || 0); M.scan(A, P0 || lam(x), I, false, Math.cos(a), Math.sin(a)); } return A; };
      // vành quanh lòng cũng phải nằm dưới cánh, chỉ còn thấy ở khe giữa hai cánh
      if (co) DE.push(loang(M, lay(true), .4, 20));
      if (!ri) break; const A = lay(false);
      loang(M, A, 2.75, 6);
      if (ri > 0) { if (cu) for (let i = 0; i < A.length; i++) if (cu[i] < A[i]) A[i] = cu[i]; cu = A; nap[ri - 1] = A; } }
      // cánh ôm sát lòng thì chạy thẳng xuống tới lòng đĩa; gốc cánh lùi ra từ 4 mm thì giữ cái vành tròn phía trước, bờ ngoài của vành cắm dốc xuống cho gọn
      if (co) { const c = rows[rows.length - 1], S = c.spine, doc = (cot.h - cot.day) / (cot.inn - cot.rf), top = []; for (let i = 0; i <= S.M; i += 2) { const h = mix(c.day0, c.day1, smooth(0, .8, i / S.M)) / 2; top.push([S.r[i] - Math.sin(S.a[i]) * h, S.z[i] + Math.cos(S.a[i]) * h]); }
        const mat = r => { for (let i = 1; i < top.length; i++) if (top[i][0] >= r) return r < top[0][0] ? cot.day : mix(top[i - 1][1], top[i][1], clamp((r - top[i - 1][0]) / (top[i][0] - top[i - 1][0] || 1), 0, 1)); return NONE; }; let rc = cot.rf; for (let r = cot.rf + .1; r <= cot.inn + .01; r += .1) { if (r > top[0][0] && cot.day + (r - cot.rf) * doc - mat(r) < 1) break; rc = r; } // vành chỉ cao tới chỗ còn hơn mặt cánh 1 mm, cao nữa là lấp ló răng cưa
        const cao1 = (rc - cot.rf) * doc * smooth(2.5, 4, c.goc), rc1 = cot.rf + cao1 / doc + 1.2; if (cao1 > .3) { let i = 0; while (i < S.M && S.r[i] < rc1) i++; tuVan = (i / S.M + .07) * 100; rLong = rc1; } /* vân cánh bắt đầu từ phía sau vành, để đường cánh ló ra khỏi vành được trơn */ cot.m = cot.dung((x, y) => { let z = NONE; for (const A of DE) z = Math.min(z, M.at(A, x, y, NONE)); return Math.max(cot.day, z, cot.day + cao1 - 2.1 * Math.max(0, Math.hypot(x, y) - rc1)); }); } else if (cot.dung) cot.m = cot.dung(null); }
    M.scan(ground, cot.m.pos, cot.m.idx, true); const floor = M.scan(NG.slice(), cot.m.pos, cot.m.idx, true); nap.forEach((A, r) => { if (!A) return; const K1 = nap[r] = A.slice(); for (let i = 0; i < K1.length; i++) if (floor[i] > -NONE / 2) { const k = floor[i] - .3, x = M.o + i % M.n * M.g, y = M.o + (i / M.n | 0) * M.g; if (K1[i] < k || x * x + y * y < rLong * rLong) K1[i] = k; } }); /* có vành thì phía trong vành không cho vòng ngoài ló ra */ const tamDay = { nhom: 'cot', mau: 'canh0' + (((d.vong[0].mau2 || {}).kieu === 'haimat') ? 'b' : ''), ten: 'day hoa', m: null, at: [0] }; if (dai) { tamDay.nhom = tamDay.mau = 'de'; } parts.push(tamDay, { nhom: 'cot', mau: 'cot', ten: 'cot dia', m: cot.m, at: [0] }); if (rj) parts.push({ nhom: 'cot', mau: 'cot', ten: 'loi day', m: loi(d, cot.day, { rj, r: rj + 4.5, dau: dd ? { r: dr, h: dh } : null }), at: [0] });
    // từng vòng cánh, từ ngoài vào trong
    const song = e.khac !== false && d.vong[0].van.mat === 'trong' ? { w: Math.max(.9, line * 2.2), d: .5 } : null, low = M.make(NONE), canh = []; rows.forEach((c, ri) => {
      const all = []; for (let i = 0; i < c.n; i++) all.push(vary(c, i)); const uniq = c.tn ? all : [c], nx = uniq.map((x, i) => ri === vao ? themNoi(x, i) : c.dai ? x : giap(x, Y.giapCanh(x, 0))), raw = nx.map(x => C.grid(x, 5, null)), I = C.coarse(33, 1), dir = i => { const a = angle(c, i) + (all[i].lech || 0); return [Math.cos(a), Math.sin(a), a]; }, pick = i => raw[c.tn ? i : 0], Tr = NG.slice();
      // chỗ tựa thấp nhất dưới gốc cánh: lòng cốt đĩa, vòng cánh dưới, hoặc bàn in
      let nen = null; if (ri > (dai ? 1 : 0)) { let z = NONE; for (let i = 0; i < c.n; i++) { const [u, v] = dir(i), G = pick(i); for (const s of [2, 16, 30]) { const o = s * 3, x = G.B[o], y = G.B[o + 1], g = M.at(ground, x * u - y * v, x * v + y * u, -NONE); z = Math.min(z, g < -NONE / 2 ? 0 : g); } } nen = { z, gap: .5 }; }
      const fan = ri === vao ? ngoai : nx.map(x => quat(x, nen)), big = Math.max(c.spine.L, 2 * c.half), k = q.k || clamp(Math.ceil(Math.log2(big / q.o)), 7, uniq.length > 6 ? 8 : 9); canh.push(all.map((_, i) => { const [u, v] = dir(i); return [u, v, fan[c.tn ? i : 0]]; }));
      const lungTho = uniq.map((x, u) => { const G = raw[u], B = G.B.slice(), f = fan[u]; for (let i = 0, o = 0; i < B.length; i += 3, o++) { let z = B[i + 2] - f.ha(G.FX[o], G.FY[o]); z = mui && ri === vao ? f.mui.uon(z, B[i], B[i + 1]) : f.ep(z); B[i + 2] = Math.max(0, z); } return B; }); for (let i = 0; i < c.n; i++) { const [u, v] = dir(i); M.scan(Tr, pick(i).T, I, true, u, v); M.scan(low, lungTho[c.tn ? i : 0], I, false, u, v); }
      uniq.forEach((x, u) => { // lưng từng cánh: hạ theo quạt dồn lực, phần chạm bàn in thì nhường cho tấm đáy
        const G = C.grid(nx[u], k, V.make(ri === rows.length - 1 && tuVan > x.van.tu ? Object.assign({}, x, { van: Object.assign({}, x.van, { tu: tuVan }) }) : x, line)), { B, T, D, D0, FX, FY, O: Ol, n } = G, w0 = dir(u)[2], f = fan[u]; for (let i = 0, o = 0; i < B.length; i += 3, o++) { const m = Math.max(0, G.M[i + 2]); if (T[i + 2] < 0) T[i + 2] = 0; let z = B[i + 2] - f.ha(FX[o], FY[o]); if (mui && ri === vao) z = f.mui.uon(z, B[i], B[i + 1]); else z = f.ep(z); if (song && ri === vao) { const u = 1 - Math.abs(FY[o]) / song.w; if (u > 0) z += song.d * Math.min(1, u * 1.5) * (1 - smooth(.5, .8, FX[o] / x.spine.L)); } if (z < tran + .1) z += .07 * (1 - smooth(tran - .15, tran + .1, z)); /* nép vào trong mép tấm đáy cho khỏi lộ hai mặt trùng nhau */ z = Math.min(Math.max(z, zb), m); if (Math.abs(z - B[i + 2]) > .02) B[i + 2] = z; if (B[i + 2] < 0) B[i + 2] = 0; if (Math.abs(T[i + 2] - B[i + 2]) < .02 && Math.abs(T[i] - B[i]) + Math.abs(T[i + 1] - B[i + 1]) < .02) { B[i] = T[i]; B[i + 1] = T[i + 1]; B[i + 2] = T[i + 2]; } }
        const K1 = nap[ri], rieng = K1 && !c.tn && rows.some((y, j) => j > ri && (y.n % c.n || y.tn)), deu = c.tn ? [w0] : all.map((_, i) => dir(i)[2]); // rieng: hai vòng lệch số cánh thì mỗi cánh bị cắt một kiểu
        const ra = (G, at) => { const { B, T } = G, m2 = x.mau2 || {}, key = c.dai ? 'de' : 'canh' + (dai ? ri - 1 : ri), put = (mau, ten, m) => parts.push({ nhom: c.dai ? 'de' : 'canh', vong: c.dai ? -1 : dai ? ri - 1 : ri, mau, ten, m, at }), nm = c.dai ? 'dai la' : 'canh vong ' + ((dai ? ri - 1 : ri) + 1);
        if (!m2.kieu || m2.kieu === 'khong') put(key, nm, C.solid(G, q.tol, null));
        else if (m2.kieu === 'haimat') { const mid = { n: G.n, k: G.k, T: G.M.slice(), B, M: G.M, N: G.N }; for (let i = 2; i < mid.T.length; i += 3) if (mid.T[i] < 0) mid.T[i] = 0; put(key, nm + ' mat trong', C.solid({ n: G.n, k: G.k, T, B: mid.T }, q.tol, null)); put(key + 'b', nm + ' mat ngoai', C.solid({ n: G.n, k: G.k, T: mid.T, B }, q.tol, null)); }
        else { const S = new Float32Array(n * n), L = x.spine.L, u0 = m2.muc / 100, wide = Math.max(line * 2.4, m2.muc / 100 * 16); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = j * n + i, w = Ol.W[j], s = w > 1e-6 ? FY[o] / w : 0; S[o] = m2.kieu === 'dau' ? FX[o] - L * (1 - u0 + .2 * (1 - s * s) - .1) : m2.kieu === 'goc' ? L * u0 * (1 - .35 * s * s) - FX[o] : D0 ? Math.min(wide - D0[o], D0[o] + .01, FX[o] - 3) : Math.min(wide - D[o], FX[o] - 3); if (Math.abs(S[o]) < 1e-4) S[o] = 1e-4; } const inv = S.map(v => -v); let on = 0; for (const v of S) if (v > 0) on++; if (on > n * 2) put(key + 'b', nm + ({ dau: ' dau canh', goc: ' goc canh', vien: ' vien canh' }[m2.kieu]), C.solid(G, q.tol, S)); if (on < n * n - n * 2) put(key, nm, C.solid(G, q.tol, inv)); } };
        if (rieng) for (const a of deu) { const G1 = Object.assign({}, G, { T: T.slice(), B: B.slice(), M: G.M.slice() }); epNap(M, K1, G1, a); ra(G1, [a]); } else { if (K1) epNap(M, K1, G, w0); ra(G, deu); }
      });
      if (nap[ri]) for (let i = 0; i < Tr.length; i++) if (Tr[i] > nap[ri][i]) Tr[i] = nap[ri][i];
      for (let i = 0; i < Tr.length; i++) { if (Tr[i] > ground[i]) ground[i] = Tr[i]; if (Tr[i] > floor[i]) floor[i] = Tr[i]; }
      const mong = Math.min(c.day0, c.day1); if (!c.dai) { net.push([`Mép cánh vòng ${(dai ? ri : ri + 1)}`, mong]); if (c.van.kieu !== 'khong' && c.van.cao) net.push([`Vân cánh vòng ${(dai ? ri : ri + 1)}`, c.van.rong]); }
    });
    for (const L of canh) for (const x of L) foot = Math.max(foot, x[2].xa);
    const khac = e.khac !== false && (!solidBase || roi) ? Y.net(canh[vao], { sau: Math.min(lp * 3, tran - lp) - .04, line, sen: d.loai !== 'mai' && d.loai !== 'dao', chua: dd && !solidBase ? dr : 0, cao: caoDay(canh[vao], mui, tan, cot.r0) }) : null;
    tamDay.m = Y.tam(mui ? canh.filter((_, i) => i !== vao) : canh, { R: foot + 2.5, k: q.kb, tran, tan, mui, r0: cot.r0, khac, hoc: dd && !solidBase ? { r: dr, h: dh } : null, trong: rj ? rj + 4 : 0 }, q.tol);
    M.scan(low, tamDay.m.pos, tamDay.m.idx, false); if (base && !roi) for (const p of base.parts) M.scan(low, p.m.pos, p.m.idx, false); // mặt dưới thấp nhất, để tô bóng khi nhìn từ dưới lên
    return { low, parts, note, net, goc: d.may.goc, lift: roi ? 0 : hb, bedRoi: -hb, foot: foot + .6, bed, roi, cot, rows, M, floor, flat, top: ground, base: base && base.info, dai: !!dai };
  }

  // Dấu dán trên cánh
  function petals(d, q, f, parts, note, net) {
    for (const [ti, t] of (d.trien || []).entries()) { if (t.bat === false || t.noi0 !== 'canh' || !(t.noi || '').trim() && !O.TRIEN[t.net] && !O.HINH[t.hinh]) continue; const line = d.may.line, c = f.rows[clamp(Math.round(t.vong || 1) - 1, 0, d.vong.length - 1) + (f.dai ? 1 : 0)], s = A.dau(t, line, q.kb - 1); if (s.loi) { note.push(`Dấu trên cánh: bộ chữ vẽ tay chưa có ký tự “${s.loi}”.`); continue; } if (s.thin < 9) net.push(['Dấu trên cánh', s.thin]);
      const at = []; for (let i = 0; i < c.n; i++) { const x = vary(c, i); at.push([x, angle(c, i) + (x.lech || 0)]); } const use = t.moi ? at : at.slice(0, 1), put = (x, L) => { const r = E.dan(x, s.F, x.spine.L * t.doc / 100, t.xoay * RAD, .5, d.may.lop, q.tol); if (r.out && !note.some(n => n.startsWith('Dấu trên cánh đang'))) note.push('Dấu trên cánh đang tràn ra ngoài mép cánh. Thu nhỏ dấu hoặc dời vị trí.'); parts.push({ nhom: 'trien', so: ti, mau: 'trien' + ti, ten: 'dau tren canh', m: r.m, at: L }); };
      if (c.tn) for (const [x, w] of use) put(x, [w]); else put(c, use.map(e => e[1])); }
  }

  // Dải viền nở ra tới đâu thì vẫn nằm trọn trên cánh: vòng cánh trong cùng phải kín quanh vòng tròn đó và còn đủ thoải (dưới 44°). Cánh dựng đứng thì chỉ nằm trong lòng.
  function vienToiDa(d) { const c = row(d, d.vong[d.vong.length - 1], { r: 1, z: 1 }), rf = d.long / 100 * d.D / 2; if (c.a0 > 30) return rf - .6; const place = C.placer(c), L = c.spine.L, al = Math.PI / c.n * (c.tn ? 1.06 : 1), A3 = [0, 0, 0]; let r = 0; for (let i = 0; i <= 80; i++) { const x = L * i / 80, w = c.half * C.halfWidth(c, i / 80); C.along(c.spine, x, A3); if (A3[2] > 44 * RAD) break; place(x, w, 1, A3); if (Math.atan2(A3[1], A3[0]) >= al) r = Math.max(r, Math.hypot(A3[0], A3[1])); else if (r) break; } return Math.max(rf - .6, r - 2); }

  const conThoai = S => { for (let i = 0; i <= S.M; i++) if (S.a[i] > 46 * RAD) return S.r[i]; return 1e9; }; // tua nhụy bò trên cánh tới chỗ cánh bắt đầu dựng đứng thì dừng
  const nho = new Map(), key = (d, q) => JSON.stringify([d.D, d.H, d.long, d.day, d.thanh, d.hat, d.may.line, d.may.lop, d.may.goc, d.may.dap, d.de, d.vong, (d.trien || []).filter(t => t.noi0 === 'day'), q], (k, v) => k === 'd' && v && v.length > 64 ? undefined : k === 'b64' ? undefined : k === 'mask' && v ? v.id : v);
  function build(d, q) {
    const K = key(d, q); let f = nho.get(K); if (f) nho.delete(K); else f = flower(d, q); nho.set(K, f); while (nho.size > 3) nho.delete(nho.keys().next().value);
    const parts = f.parts.slice(), note = f.note.slice(), net = f.net.slice(), line = d.may.line, lp = d.may.lop, { M, floor, flat, cot, rows } = f, R = d.D / 2; petals(d, q, f, parts, note, net);
    // mặt hoa phủ theo mặt đang có
    const near = f.near || (f.near = mapped(M, floor, 1)), rf = cot.rf, xa = flat ? Math.max(rf - .4, Math.min(rf + (R - rf) * .55, conThoai(rows[rows.length - 1].spine))) : rf - .4, inR = flat ? Math.max(2, Math.min(...rows.map(c => c.r0)) - 1.2) : rf - .2, face = A.build({ d, line, lop: lp, rf, day: cot.day, xa, rv: vienToiDa(d), tol: q.tol, kb: q.kb, base: (x, y) => Math.hypot(x, y) < inR ? cot.day : Math.max(.4, M.at(near.S, x, y, -NONE)) });
    for (const p of face.parts) parts.push({ nhom: p.mau.startsWith('chu') ? 'chu' : p.mau.startsWith('trien') && p.mau !== 'trienvien' ? 'trien' : p.mau === 'trienvien' ? 'vien' : 'mat', so: +(/\d+$/.exec(p.mau) || [0])[0], mau: p.mau, ten: p.ten, m: p.m, at: [0] }); note.push(...face.info.note); net.push(...face.info.net);
    return Object.assign({}, f, { parts, note, net, face: face.info });
  }
  return { build, row, hub, lop, angle, nho, vienToiDa };
})();
if (typeof module !== 'undefined') module.exports = Hoa;
