// Đế hoa và hình dán trên cánh. Đế có mặt trên ở z = 0 (đáy hoa), chân đế ở z = -cao.
var De = (function () {
  'use strict';
  const node = typeof module !== 'undefined', H = node ? require('./hinh.js') : Hinh, C = node ? require('./canh.js') : Canh, O = node ? require('./noi.js') : Noi, { TAU, RAD, clamp, mix, smooth } = H;

  // Biên dạng nửa mặt cắt [r, z] từ chân lên, z tính từ 0 tới cao
  function dang(o, rt) {
    const h = o.cao, rd = rt * o.chan / 100, P = [], lim = Math.tan((90 - (o.gocDo || 45)) * RAD); // độ loe tối đa để tự đỡ
    if (o.kieu === 'cao') { const k = clamp(o.eo, 10, 100) / 100, need = Math.max(0, rt - Math.min(rt, rd) * k), w = Math.max(rt - h * .62 * lim, Math.min(rt, rd) * k, 8); for (let i = 0; i <= 40; i++) { const t = i / 40, a = .38; let r; if (t < a) { const u = t / a; r = mix(rd, w, 1 - Math.pow(1 - u, 2.6)); } else { const u = (t - a) / (1 - a); r = mix(w, rt, u * u * (.35 + .65 * u)); } P.push([r, h * t]); } for (let i = 39; i >= 0; i--) { const dz = P[i + 1][1] - P[i][1]; P[i][0] = Math.max(P[i][0], P[i + 1][0] - dz * lim); } P[0][0] = Math.max(P[0][0], rd); const f = Math.min(1.2, h * .1); return [[P[0][0], 0], [P[0][0], f], ...P.filter(p => p[1] > f + .3)]; }
    for (let i = 0; i <= 14; i++) { const t = i / 14, c = o.cong / 100, r = mix(rd, rt, t) + Math.sin(Math.PI * t) * c * Math.min(h * .45, 6); P.push([r, h * t]); } for (let i = 13; i >= 0; i--) { const dz = P[i + 1][1] - P[i][1]; P[i][0] = Math.max(P[i][0], P[i + 1][0] - dz * lim); } return P;
  }
  const taiZ = (P, z) => { for (let i = 1; i < P.length; i++) if (z <= P[i][1]) { const t = (z - P[i - 1][1]) / (P[i][1] - P[i - 1][1] || 1); return mix(P[i - 1][0], P[i][0], clamp(t, 0, 1)); } return P[P.length - 1][0]; };

  // khac: { goc, rj, day: { r, h } hốc dấu dưới đáy, net: { sau, tran, rong } chừa hốc cho tấm khắc nét (lá sen thì khắc gân luôn) }
  // o: { kieu, cao, rong (% đáy hoa), chan (% so với mặt đế), cong, eo, mui, muiSau, vien, vienCao, roi }, rb: bán kính đáy hoa
  function build(o, rb, n, line, lop, tol, khac) {
    const out = [], rt = rb * o.rong / 100, h = o.cao, info = { rt, rd: rt };
    if (o.kieu === 'la-sen') { // lá sen: mặt dưới phẳng trên bàn in, mặt trên có gân tỏa tròn và mép lượn
      const k = 9, N = (1 << k) + 1, R = rt, E = R * 1.02, g = 2 * E / (N - 1), T = new Float32Array(N * N * 3), B = new Float32Array(N * N * 3), S = new Float32Array(N * N), so = Math.max(5, o.mui || 9), A = o.muiSau / 100 * .16, gn = Math.max(2 * line, 1.1), hv = Math.max(lop * 2, .5);
      const vienR = a => R * (1 - A + A * Math.cos(a * so) * .55 + A * .45 * Math.cos(a * (so * 2 + 1) + 1.3)) * (1 - .1 * Math.exp(-Math.pow(((a - Math.PI / 2 + Math.PI * 3) % TAU - Math.PI) / .09, 2)));
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = j * N + i, x = i * g - E, y = j * g - E, r = Math.hypot(x, y), a = Math.atan2(y, x), Rv = vienR(a), s = Rv - r; S[q] = s; const u = r / Rv; let z = h - .0; const m = so * 2, da = Math.abs(((a / TAU * m) % 1 + 1.5) % 1 - .5) * TAU / m * r, w = mix(1.25, .8, u) * gn; let v = Math.max(0, 1 - Math.pow(da / w, 2)) * smooth(.12, .22, u); const f = smooth(.45, .62, u), a2 = a + .0, d2 = Math.abs(((a2 / TAU * m * 2 + (u > .5 ? 0 : 0)) % 1 + 1.5) % 1 - .5) * TAU / m / 2 * r; v = Math.max(v, f * Math.max(0, 1 - Math.pow(d2 / (w * .9), 2)));
        z = h + hv * v * smooth(0, 1.2, s) - Math.max(0, Math.min(h * .45, h * .45 * (1 - smooth(0, 1.6, s)))) + .5 * Math.sin(a * so + 1) * smooth(Math.max(.6 * Rv, rb + .8), Math.max(Rv, rb + 4), r) * smooth(0, 3, s); T[q * 3] = B[q * 3] = x; T[q * 3 + 1] = B[q * 3 + 1] = y; T[q * 3 + 2] = Math.max(lop * 2, z) - h; let kd = 0; if (khac.net) { const D1 = khac.net.sau, vv = (e, w1, D2) => { const t = 1 - Math.abs(e) / w1; return t <= 0 ? 0 : Math.min(D2, D2 * 1.4 * t); }, bn = khac.net.rong, rt0 = khac.day ? khac.day.r + 1.6 : 8; kd = vv(r - rt0, bn, D1); if (r > rt0 && s > 3) kd = Math.max(kd, (r > so * 2 * bn * 2.4 / TAU ? vv(da, bn, D1) : 0) * smooth(rt0 + 1, rt0 + 3, r) * smooth(3, 5, s), f > .5 ? vv(d2, bn * .8, D1 * .75) * smooth(.5, 1, f) * smooth(3, 5, s) : 0); } if (khac.day && r < khac.day.r) kd = khac.day.h; B[q * 3 + 2] = -h + kd; }
      const tri = H.adapt(k, (a, b, m) => { const u = S[a] > 0, v = S[b] > 0, w = S[m] > 0; if (u !== v || v !== w) return 9; return w ? Math.max(Math.abs(T[m * 3 + 2] - (T[a * 3 + 2] + T[b * 3 + 2]) / 2), Math.abs(B[m * 3 + 2] - (B[a * 3 + 2] + B[b * 3 + 2]) / 2)) : 0; }, tol * 1.4); out.push({ mau: 'de', ten: 'la sen', m: H.slab(tri, T, B, H.normals(T, N, 1), H.normals(B, N, -1), S) }); info.rd = R * .9; info.la = true; return { parts: out, info };
    }
    const P = dang(Object.assign({ gocDo: khac.goc }, o), rt), mui = o.kieu === 'mui' ? Math.max(3, o.mui || n) : 0, sau = o.muiSau / 100 * .22, lobe = mui ? (a, r) => r * (1 - sau * (1 - Math.pow(Math.abs(Math.cos((a - Math.PI / 2) * mui / 2)), .8))) : null;
    const top = P[P.length - 1][0], Q = P.map(p => [p[0], p[1] - h]), dau = khac.day ? khac.day.h : 0, rc = khac.day ? khac.day.r : 0, rn = khac.net ? Q[0][0] - 1.6 : 0, pro = khac.net ? [[0, khac.net.tran - h], [rn, khac.net.tran - h], [rn, -h], ...Q] : dau ? [[0, dau - h], [rc, dau - h], [rc, -h], ...Q] : [[0, -h], ...Q]; if (khac.net) info.net = { bien: a => (lobe ? lobe(a, rn) : rn) + .35, R: rn + 1, rong: rn };
    if (o.roi) { const rj = khac.rj, w = 3; pro.push([rj + w / 2, 0], [rj + w / 2 - .25, 1.1], [rj - w / 2 + .25, 1.1], [rj - w / 2, 0], [0, 0]); } else pro.push([Math.max(0, top - line * 2), lop * 1.5], [0, lop * 1.5]);
    out.push({ mau: 'de', ten: 'de hoa', m: H.revolve(pro, mui ? 360 : 240, lobe) }); info.rd = P[0][0]; info.rt = top; info.P = P; info.lobe = lobe;
    // hoa văn quanh thành đế
    if (o.vien && o.vien !== 'khong' && h > line * 9) { const vh = Math.min(o.vienRong || 6, h - line * 3), z0 = (h - vh) / 2, k = 8, D = O.DAI[o.vien], rm = taiZ(P, h / 2), chu = TAU * rm, m = Math.max(4, Math.round(chu / (D.dai * vh))), half = Math.max(line, vh * (D.dam || .1)), Lu = chu / m;
      // một ô hoa văn dựng một lần rồi xoay quanh đế
      const F = new O.Nen(Math.max(Lu, vh) * .62 + 1, k), W = vh - 2 * half; for (const L of D.net) { const Q = L.map(([u, v]) => [(u - .5) * Lu, (v - .5) * W, half]); F.net(Q, o.vienNoi, { phang: true, deu: 1 }); } for (const [u, v, a, b, rot] of D.hat || []) F.cau((u - .5) * Lu, (v - .5) * W, Math.max(line * 1.1, a * vh), Math.max(line * 1.1, b * vh), rot, o.vienNoi);
      if (D.net.some(L => L[0][0] <= .001) || D.vien) { for (const s of [-1, 1]) F.net([[-Lu * .56, s * (vh / 2 - half), half], [Lu * .56, s * (vh / 2 - half), half]], o.vienNoi, { phang: true, deu: 1 }); }
      const len = Lu * .5 + .12; F.khoet(x => len - Math.abs(x)); const n2 = F.n, N3 = n2 * n2 * 3, T = new Float32Array(N3), B2 = new Float32Array(N3), S = F.S;
      for (let j = 0; j < n2; j++) for (let i = 0; i < n2; i++) { const q = j * n2 + i, x = i * F.g - F.E, y = j * F.g - F.E, z = clamp(z0 + vh / 2 + y, .02, h - .02), e = .3, r0 = taiZ(P, z), sl = (taiZ(P, Math.min(h, z + e)) - taiZ(P, Math.max(0, z - e))) / (Math.min(h, z + e) - Math.max(0, z - e)), l = Math.hypot(1, sl), a = x / rm; const f = (out3, d) => { const r = r0 + d / l, zz = z - d * sl / l; out3[q * 3] = r * Math.cos(a); out3[q * 3 + 1] = r * Math.sin(a); out3[q * 3 + 2] = zz - h; }; let Z = F.Z[q]; if (S[q] <= 0) { Z = 0; for (const e2 of [-1, 1, -n2, n2]) if (S[q + e2] > 0) Z = Math.max(Z, F.Z[q + e2]); } f(T, Math.max(lop, Z)); f(B2, -.35); }
      const tri = H.adapt(k, (a, b, c) => { const u = S[a] > 0, v = S[b] > 0, w = S[c] > 0; if (u !== v || v !== w) return 9; if (!w) return 0; let e = 0; for (let z = 0; z < 3; z++) e += Math.abs(T[c * 3 + z] - (T[a * 3 + z] + T[b * 3 + z]) / 2); return e; }, tol);
      const one = H.slab(tri, T, B2, H.normals(T, n2, 1), H.normals(B2, n2, -1), S), all = []; for (let i = 0; i < m; i++) all.push(H.turn(one, i / m * TAU)); out.push({ mau: 'devien', ten: 'hoa van de', m: H.join(all) }); }
    return { parts: out, info };
  }

  // Dán một nền hình nổi lên mặt trong của cánh c, tâm cách gốc x0 (mm). Trả về khối cho cánh số 0.
  function dan(c, F, x0, xoay, sink, lop, tol) {
    const { n, k, g, E, S, Z } = F, N3 = n * n * 3, T = new Float32Array(N3), B = new Float32Array(N3), place = c.dat || C.placer(c), L = c.dat ? c.L : c.spine.L, a = [0, 0, 0], u = [0, 0, 0], v = [0, 0, 0], cs = Math.cos(xoay), sn = Math.sin(xoay), e = .25;
    const half = t => Math.max(1, c.dat ? c.be(t) : c.half * C.halfWidth(c, clamp(t, 0, .999))); let out = false;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = j * n + i, x = i * g - E, y = j * g - E, X = x0 + (x * sn + y * cs), Y = -(x * cs - y * sn), w = half(X / L); if (S[q] > 0 && (Math.abs(Y) > w - .5 || X > L - 1 || X < 1)) out = true; const s = clamp(Y / w, -1, 1); place(X, Y, s, a); place(X + e, Y, clamp(Y / half((X + e) / L), -1, 1), u); place(X, Y - e, clamp((Y - e) / w, -1, 1), v);
      const ax = v[0] - a[0], ay = v[1] - a[1], az = v[2] - a[2], bx = u[0] - a[0], by = u[1] - a[1], bz = u[2] - a[2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const th = c.dat ? 0 : mix(c.day0, c.day1, smooth(0, .8, X / L)) / 2; let z = Z[q]; if (S[q] <= 0 && i && j && i < n - 1 && j < n - 1) for (const m of [-1, 1, -n, n]) if (S[q + m] > 0) z = Math.max(z, Z[q + m]); const h = th + Math.max(lop, z), d = th - sink; T[q * 3] = a[0] + nx * h; T[q * 3 + 1] = a[1] + ny * h; T[q * 3 + 2] = a[2] + nz * h; B[q * 3] = a[0] + nx * d; B[q * 3 + 1] = a[1] + ny * d; B[q * 3 + 2] = a[2] + nz * d; }
    const tri = H.adapt(k, (p, q, m) => { const x = S[p] > 0, y = S[q] > 0, w = S[m] > 0; if (x !== y || y !== w) return 9; if (!w) return 0; let r = 0; for (let z = 0; z < 3; z++) r += Math.abs(T[m * 3 + z] - (T[p * 3 + z] + T[q * 3 + z]) / 2); return r; }, tol);
    return { m: H.slab(tri, T, B, H.normals(T, n, 1), H.normals(B, n, -1), S), out };
  }
  return { build, dang, taiZ, dan };
})();
if (typeof module !== 'undefined') module.exports = De;
