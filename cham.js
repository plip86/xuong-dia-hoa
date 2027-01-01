// Cánh chạm: cả vòng cánh là một cái bát dày, cánh dính liền nhau ở dưới rồi mới tách ra, lưng bầu, mép bo gờ, vân là rãnh chụm về mũi.
// Mỗi cánh dựng trên lưới (t dọc cánh 0..1, v ngang cánh -1..1): mặt trong F chạy theo một đường sườn, mặt lưng K cách F một bề dày.
var Cham = (function () {
  'use strict';
  const node = typeof module !== 'undefined', H = node ? require('./hinh.js') : Hinh, C = node ? require('./canh.js') : Canh, { TAU, RAD, clamp, mix, smooth } = H;
  // bảng trơn qua các mốc [x, y] (Hermite đơn điệu)
  function bang(P) { const n = P.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0])); for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i])); return x => { let i = 0; while (i < n - 2 && x > P[i + 1][0]) i++; const h = P[i + 1][0] - P[i][0], t = clamp((x - P[i][0]) / h, 0, 1), a = t * t, b = a * t; return (2 * b - 3 * a + 1) * P[i][1] + (b - 2 * a + t) * h * m[i] + (3 * a - 2 * b) * P[i + 1][1] + (b - a) * h * m[i + 1]; }; }
  const M = 160; // số đốt của đường sườn
  // đường sườn đi từ A tới B, góc dốc theo bảng goc (độ), co giãn bảng cho trúng đích
  function suon(A, B, goc) { const dr = B[0] - A[0], dz = B[1] - A[1], want = Math.atan2(dz, dr), di = k => { const r = [0], z = [0], a = []; for (let i = 0; i <= M; i++) { const g = Math.min(88, goc(i / M) * k) * RAD; a.push(g); if (i) { const e = (a[i - 1] + g) / 2; r.push(r[i - 1] + Math.cos(e) / M); z.push(z[i - 1] + Math.sin(e) / M); } } return { r, z, a }; }; let lo = .1, hi = 3, S; for (let i = 0; i < 40; i++) { const k = (lo + hi) / 2; S = di(k); if (Math.atan2(S.z[M], S.r[M]) < want) lo = k; else hi = k; } const L = Math.hypot(dr, dz) / Math.hypot(S.r[M], S.z[M]); return { L, r: S.r.map(x => A[0] + x * L), z: S.z.map(x => A[1] + x * L), a: S.a }; }
  const tai = (A, t) => { const u = clamp(t, 0, 1) * M, i = Math.min(M - 1, u | 0); return mix(A[i], A[i + 1], u - i); };
  const phan = x => clamp(x, 0, 100) / 100;

  // cánh khum lấn vào lòng đĩa bao nhiêu ở chân khe giữa hai cánh
  const khumCua = (Rt, c) => Rt * mix(.05, .135, phan(c.bau)), lanLong = (Rt, c) => khumCua(Rt, c) * .5;
  // Số đo của vòng thứ j (0 ngoài cùng) từ các thanh chỉnh. fit: { r, z } bù cho đường kính và chiều cao cuối cùng đúng số đặt
  function vong(d, j, fit) {
    const c = d.cham, k0 = fit || { r: 1, z: 1 }, R = d.D / 2 * k0.r, H1 = d.H * k0.z, T = c.tang, rf = d.long / 100 * d.D / 2, day = d.day, trong = j === T - 1, e = T < 2 ? 1 : j / (T - 1), xoe = phan(c.xoe), hat = phan(c.hat), lim = Math.max(38, d.may.goc), dv = Math.sqrt(d.D / 240); // dv: đĩa to nhỏ thì cánh dày mỏng theo
    const Rt = R * mix(1, mix(.78, .95, xoe), T < 2 ? 0 : e), zt = H1 * (T < 2 ? 1 : mix(mix(.72, .5, xoe), 1, e)), lip = mix(1.9, 3.4, phan(c.day)) * clamp(dv, .75, 1.25), than = mix(3.2, 7.5, phan(c.day)) * dv, lan = lanLong(Rt, c);
    // che(z): vòng ngoài phải lùi sau mặt trong của vòng kế bên trong, mép khum mới không đâm thủng cánh trước nó
    let che = null, r1 = 0; if (!trong) { const Q = vong(d, j + 1, fit).F; r1 = Q.r[0]; che = z => { if (z <= Q.z[0] || z >= Q.z[M]) return 0; let a = 0, b = M; while (b - a > 1) { const m = (a + b) >> 1; if (Q.z[m] <= z) a = m; else b = m; } return mix(Q.r[a], Q.r[b], (z - Q.z[a]) / (Q.z[b] - Q.z[a] || 1)) + 1.7; }; }
    // mặt trong: nhú khỏi lòng đĩa thật thoải, dựng dần, tới mũi thì hất ra
    const A = trong ? [Math.min(rf + lan + 1, Rt - 14), day - .7] : [Math.min(rf + (Rt - rf) * .16, r1 + 2.5), Math.min(day, 1.2)], goc = bang([[0, 10], [.12, 30], [.4, 46], [.64, 60], [.76, mix(62, 58, hat)], [.86, mix(62, 36, hat)], [.94, mix(61, 12, hat)], [1, mix(60, 4, hat)]]), F = suon(A, [Rt, zt], goc);
    // mặt lưng: từ mũi đi xuống, không chỗ nào thoải hơn độ dốc máy in tự đỡ được
    const gK = trong ? [[0, lim + 4], [.35, 60], [.72, 68], [.9, lim + 8], [1, lim - 4]] : [[0, lim + .5], [.4, lim + 2], [.75, lim + 9], [.9, lim + 2], [1, lim - 6]], bK = bang(gK), N = 200, kr = [], kz = []; { let r = 0, z = 0; const q = [[0, 0]]; for (let i = 1; i <= N; i++) { const g = bK((i - .5) / N) * RAD; r += Math.cos(g); z += Math.sin(g); q.push([r, z]); } const z1 = zt - lip * .55, s = z1 / z; for (const p of q) { kr.push(Rt - (r - p[0]) * s); kz.push(p[1] * s); } }
    const zK = r => { if (r <= kr[0]) return 0; if (r >= kr[N]) return 1e3; let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; if (kr[m] <= r) a = m; else b = m; } return mix(kz[a], kz[b], (r - kr[a]) / (kr[b] - kr[a])); };
    const day1 = []; for (let i = 0; i <= M; i++) { const t = i / M, nx = Math.sin(F.a[i]), nz = -Math.cos(F.a[i]), min = mix(than, lip, smooth(.35, .95, t)); let s = 0; while (s < 60) { const r = F.r[i] + nx * s, z = F.z[i] + nz * s; if (z <= 0 || z < zK(r)) break; s += .5; } let a = Math.max(0, s - .5); for (let q = 0; q < 12; q++) { const m = (a + s) / 2, r = F.r[i] + nx * m, z = F.z[i] + nz * m; if (z <= 0 || z < zK(r)) s = m; else a = m; } day1.push(Math.max(min, s)); }
    for (let k = 0; k < 12; k++) for (let i = 1; i < M; i++) day1[i] = (day1[i - 1] + day1[i] * 2 + day1[i + 1]) / 4;
    const n = c.n, al = Math.PI / n, off = -Math.PI / 2 + ((T - 1 - j) % 2 ? al : 0); // vòng trong cùng luôn có một cánh nằm chính giữa phía trước
    return { che, j, n, al, off, F, day: day1, lip, than, Rt, zt, foot: kr[0], c, trong, goc: d.may.goc };
  }

  // Bề ngang: nửa góc cánh tại t. Dưới chỗ tách thì chiếm trọn phần của mình.
  function beNgang(v) {
    const { F, al, c } = v, ts = mix(.62, .34, phan(c.tach)) - (v.trong ? 0 : .07), nh = phan(c.nhon), W0 = al * tai(F.r, ts) * 1.0, f = bang([[0, 1], [.15, mix(.985, .975, nh)], [.32, mix(.94, .895, nh)], [.48, mix(.865, .73, nh)], [.62, mix(.765, .5, nh)], [.73, mix(.655, .285, nh)], [.82, mix(.54, .145, nh)], [.91, mix(.4, .085, nh)], [1, mix(.28, .07, nh)]]);
    const w = t => { const tron = al * tai(F.r, t); if (t <= ts) return tron; const u = (t - ts) / (1 - ts); return Math.min(tron, W0 * mix(1, tai(F.r, t) / tai(F.r, ts), Math.max(0, 1 - u * 2.2)) * f(u)) * (d => d >= 1 ? 1 : Math.sqrt(Math.max(0, 1 - (1 - d) * (1 - d))))((1 - t) * F.L / Math.max(1.6, W0 * mix(.34, .12, nh))); }; // chót mũi khép tròn
    return { w, ts };
  }

  function rai(seed) { return H.rng(seed * 7919 + 13); }
  // Vân: từng rãnh chạy từ gốc lên mũi, sâu cạn, dài ngắn mỗi rãnh một khác như khắc tay. Trả về độ lõm (mm) tại (t, x mm ngang, nửa bề ngang w)
  function gan(v, mat) {
    const c = v.c, a = phan(c.gan) * (mat ? 1.5 : 1.15), K = Math.max(3, Math.round(c.ganSo)), r = rai(v.j * 31 + (mat ? 7 : 3)), L = []; if (a < .02) return () => 0;
    for (let i = 0; i < K; i++) { const u = (i + .5) / K * 2 - 1, dai = r(); L.push({ v: clamp(u + (r() - .5) * .9 / K, -.95, .95), s: mix(.55, 1, r()) * (i % 2 ? .78 : 1), a: mix(.02, mat ? .3 : .22, dai * dai), b: mix(.78, .99, r()), w: mix(.85, 1.35, r()), p: r() * 6.28 }); }
    // các rãnh ở cùng một hàng ngang chỉ tính một lần
    let t0 = -1, m = 0; const Y = new Float64Array(K), R1 = new Float64Array(K), S1 = new Float64Array(K);
    return (t, x, w) => { if (t !== t0) { t0 = t; m = 0; const bo0 = .16 * Math.sin(Math.PI * Math.min(1, t * 1.15)), lac = .5 * Math.min(1, w / 12), hep = mix(.55, 1, Math.min(1, w / 16)); for (const q of L) { const k = q.s * smooth(q.a, q.a + .22, t) * (1 - smooth(q.b - .12, q.b + .02, t)); if (k < .004) continue; Y[m] = q.v * (1 + bo0 * (1 - q.v * q.v)) * w * .97 + lac * Math.sin(t * 7 + q.p); R1[m] = q.w * hep; S1[m++] = k; } }
      let h = 0; for (let i = 0; i < m; i++) { const e = Math.abs(x - Y[i]) / R1[i]; if (e > 2.6) continue; const g = Math.exp(-e * Math.sqrt(e)) * S1[i]; if (g > h) h = g; } return a * h * Math.min(1, w / 9); };
  }

  // Lưới một cánh. k: bậc lưới. Trả về { n, k, T, B } cho Canh.solid, cánh nằm dọc trục x
  function luoi(v, k, nang) { // nang: { z, bien(góc) }: trong đường bien thì mặt dưới nhấc lên z, nhường chỗ cho tấm đáy khắc nét
    const n = (1 << k) + 1, T = new Float32Array(n * n * 3), B = new Float32Array(n * n * 3), { F, al, lip, c } = v, { w, ts } = beNgang(v), gT = gan(v, 0), gB = gan(v, 1), bead = phan(c.mep), hatMep = phan(c.hat), cm = khumCua(v.Rt, c), chia = bang([[0, 0], [.45, .45], [.8, .83], [1, 1]]);
    const wm = w(ts);
    for (let j = 0; j < n; j++) {
      const t = chia(j / (n - 1)), r = tai(F.r, t), z = tai(F.z, t), g = tai(F.a, t), nr = -Math.sin(g), nz = Math.cos(g), gd = mix(86 * RAD, g, smooth(0, .4, t)), dr = -Math.sin(gd), dz = Math.cos(gd) /* sát lòng đĩa thì mép cánh lấn ngang vào chứ không nhấc lên */, W = w(t), ho = al * r - W, free = smooth(.02, 1.1, ho), T0 = tai(v.day, t), cup = cm * (v.trong ? mix(.5, 1, smooth(0, .45, t)) : .82 * smooth(.12, .6, t)) * Math.pow(Math.min(1, W / wm), 1.35) * mix(1, .9, t), p = mix(2.3, 1.55, smooth(.72, 1, t)), L = F.L, roT = Math.max(.6, lip * .8);
      for (let i = 0; i < n; i++) {
        const o = (j * n + i) * 3; let s = 1 - 2 * i / (n - 1), them = 0; if (i === 0 || i === n - 1) { s = Math.sign(s); them = (1 - smooth(.0, .5, ho)) * .22; } else s = clamp(s * (n - 1) / (n - 3), -1, 1); // hai cột ngoài cùng lấn sang cánh bên một chút cho hai cánh dính liền
        const q = Math.abs(s), x = s * W, e = (1 - q) * W + (1 - t) * 0, mui = (1 - t) * L * .9, mep = Math.min(e, mui), bo = Math.pow(q, p) - .42 * hatMep * smooth(.7, 1, q) * smooth(ts + .06, ts + .3, t) * (1 - smooth(.88, 1, t));
        // mặt trong: mép cánh cong vào, có gờ bo chạy dọc mép; chỗ hai cánh giáp nhau thì hai gờ kẹp một rãnh
        const day = smooth(.05, .22, t), fg = mix(.55, 1, free) * day, gT1 = gT(t, x, W) * smooth(lip * .9, lip * 2.3, e) * smooth(lip * .9, lip * 2.6, mui), go = bead * 3 * Math.exp(-Math.pow(Math.abs(mep - lip * .8) / (lip * .95), 2.2)) * fg * smooth(0, .5, Math.min(1, W / 5) + .1), ranh = (1 - free) * (1 + bead * 2) * Math.exp(-Math.pow(e / 1.5, 1.7)) * day;
        const dF = cup * bo + go - gT1 - ranh; let Fr = r + dr * dF, Fz = z + dz * dF; const can = v.che ? v.che(Fz) : 0; if (Fr < can) Fr = can;
        // mặt lưng: bầu ra, hai mép thụt vào thành nếp giữa hai cánh
        const gB1 = gB(t, x, W) * smooth(.3, 3.5, e) * smooth(.06, .2, t) * smooth(1, 7, z - nz * T0), lui = cup * 1.12 + v.Rt * .05 * (1 - smooth(.0, .5, t)), Kr0 = r - nr * T0 - lui * bo, Kz0 = z - nz * T0; const mong = Math.pow(q, 2.4) * smooth(ts - .3, ts + .22, t), f2r = Fr - nr * (lip + go * .3), f2z = Fz - nz * (lip + go * .3); let Kr = mix(Kr0, f2r, mong) + nr * gB1, Kz = mix(Kz0, f2z, mong) + nz * gB1; if (Kr < can + .6) Kr = can + .6;
        // mép rời và mũi cánh khép tròn lại
        const kh = Math.min(mix(1, clamp(e / roT, 0, 1), free), clamp(mui / roT, 0, 1)), co = Math.sqrt(Math.max(0, 1 - (1 - kh) * (1 - kh))), mr = (Fr + Kr) / 2, mz = (Fz + Kz) / 2; Fr = mix(mr, Fr, co); Fz = mix(mz, Fz, co); Kr = mix(mr, Kr, co); Kz = mix(mz, Kz, co); if (Kz < 0) Kz = 0; if (Fz < Kz) Fz = Kz;
        const a1 = x / r, goc = a1 + Math.sign(s) * them / r; T[o] = Fr * Math.cos(goc); T[o + 1] = Fr * Math.sin(goc); T[o + 2] = Fz; B[o] = Kr * Math.cos(goc); B[o + 1] = Kr * Math.sin(goc); B[o + 2] = Kz; } }
    // từ chỗ tách đi xuống gốc: lưng cánh thoải quá thì đắp dày thêm cho máy in tự đỡ được
    const rB = q => Math.hypot(B[q], B[q + 1]), lim = Math.max(38, v.goc); for (let i = 0; i < n; i++) for (let j = n - 2; j >= 0; j--) { if (chia((j + 1) / (n - 1)) > ts && B[((j + 1) * n + i) * 3 + 2] > 6) continue; const q = (j * n + i) * 3, q1 = q + n * 3, dr = rB(q1) - rB(q); if (dr <= 0) continue; const z = B[q1 + 2] - dr * Math.tan((lim + 2) * RAD); if (B[q + 2] > z) B[q + 2] = Math.max(0, z); }
    if (nang) for (let q = 0; q < B.length; q += 3) if (B[q + 2] < nang.z && rB(q) < nang.bien(Math.atan2(B[q + 1], B[q]) + v.off)) { B[q + 2] = nang.z; if (T[q + 2] < nang.z) T[q + 2] = nang.z; }
    return { n, k, T, B };
  }
  const goc = (v, i) => v.off + i * TAU / v.n;
  function canh(v, k, tol, nang) { return C.solid(luoi(v, k, nang), tol, null); }
  // Bù để mũi xa nhất và chỗ cao nhất đúng bằng đường kính, chiều cao người dùng đặt
  function vua(d) { const fit = { r: 1, z: 1 }; for (let p = 0; p < 3; p++) { let r = 0, z = 0; for (let j = 0; j < d.cham.tang; j++) { const { T } = luoi(vong(d, j, fit), 5); for (let i = 0; i < T.length; i += 3) { r = Math.max(r, Math.hypot(T[i], T[i + 1])); z = Math.max(z, T[i + 2]); } } fit.r *= clamp(d.D / 2 / r, .8, 1.25); fit.z *= clamp(d.H / z, .7, 1.4); } return fit; }
  // Đường chân của vòng ngoài trên bàn in, theo góc
  function chan(v) { const G = luoi(v, 6), { n, B } = G, P = []; for (let i = 0; i < n; i++) { let r = 0, a = 0; for (let j = 0; j < n; j++) { const o = (j * n + i) * 3; if (B[o + 2] < .05) { r = Math.hypot(B[o], B[o + 1]); a = Math.atan2(B[o + 1], B[o]); } } P.push([a, r]); } P.sort((a, b) => a[0] - b[0]); return g => { let u = (g - v.off) % (2 * v.al); if (u > v.al) u -= 2 * v.al; if (u < -v.al) u += 2 * v.al; let i = 1; while (i < P.length - 1 && P[i][0] < u) i++; const A = P[i - 1], B1 = P[i]; return mix(A[1], B1[1], clamp((u - A[0]) / (B1[0] - A[0] || 1), 0, 1)); }; }
  // Mặt trong của cánh, bỏ vân và gờ: chỗ dán dấu nổi. x dọc cánh, y ngang (mm)
  function mat(v) { const { F, c } = v, { w, ts } = beNgang(v), cm = khumCua(v.Rt, c), wm = w(ts), hatMep = phan(c.hat); return { L: F.L, be: t => w(clamp(t, 0, .999)), dat: (X, Y, s, out) => { const t = clamp(X / F.L, 0, 1), r = tai(F.r, t), g = tai(F.a, t), gd = mix(86 * RAD, g, smooth(0, .4, t)), W = w(t), q = Math.abs(s), cup = cm * (v.trong ? mix(.5, 1, smooth(0, .45, t)) : .82 * smooth(.12, .6, t)) * Math.pow(Math.min(1, W / wm), 1.35) * mix(1, .9, t), bo = Math.pow(q, mix(2.3, 1.55, smooth(.72, 1, t))) - .42 * hatMep * smooth(.7, 1, q) * smooth(ts + .06, ts + .3, t) * (1 - smooth(.88, 1, t)), Fr = r - Math.sin(gd) * cup * bo; out[0] = Fr * Math.cos(Y / r); out[1] = Fr * Math.sin(Y / r); out[2] = tai(F.z, t) + Math.cos(gd) * cup * bo; } }; }
  return { vong, luoi, canh, goc, beNgang, bang, suon, vua, chan, mat, lanLong };
})();
if (typeof module !== 'undefined') module.exports = Cham;
