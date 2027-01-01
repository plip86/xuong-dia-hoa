// Một cánh hoa: đường bao, độ cong dọc, độ khum ngang, bề dày, vân. Cánh số 0 nằm dọc trục +x, các cánh khác là bản xoay.
var Canh = (function () {
  'use strict';
  const H = typeof module === 'undefined' ? Hinh : require('./hinh.js'), { TAU, RAD, clamp, mix, smooth } = H;

  // Đường cong dọc sống cánh trong mặt đứng: từ gốc (r0, z0) tới đầu cánh (r1, z1), góc gốc a0, góc đầu a1, độ phình k, uốn đầu u (độ)
  function spine(o) {
    const M = 160, want = [o.r1, o.z1]; let r1 = o.r1, z1 = o.z1, out = null;
    for (let pass = 0; pass < (o.uon ? 5 : 1); pass++) {
      const d = Math.hypot(r1 - o.r0, z1 - o.z0), h = o.phinh * d, a = o.a0 * RAD, b = o.a1 * RAD, X = [o.r0, o.r0 + h * Math.cos(a), r1 - h * Math.cos(b), r1], Z = [o.z0, Math.max(o.z0, o.z0 + h * Math.sin(a)), Math.max(o.z0, z1 - h * Math.sin(b)), z1], P = []; /* sống cánh không bao giờ võng xuống thấp hơn gốc, không thì lún vào tấm đáy */
      for (let i = 0; i <= M * 2; i++) { const t = i / (M * 2), q = 1 - t, A = q * q * q, B = 3 * q * q * t, C = 3 * q * t * t, D = t * t * t; P.push([A * X[0] + B * X[1] + C * X[2] + D * X[3], A * Z[0] + B * Z[1] + C * Z[2] + D * Z[3]]); }
      const len = [0]; for (let i = 1; i < P.length; i++) len.push(len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const L = len[len.length - 1], th = [];
      let j = 0; const Q = []; for (let i = 0; i <= M; i++) { const s = L * i / M; while (j < len.length - 2 && len[j + 1] < s) j++; const t = clamp((s - len[j]) / (len[j + 1] - len[j] || 1), 0, 1); Q.push([mix(P[j][0], P[j + 1][0], t), mix(P[j][1], P[j + 1][1], t)]); }
      for (let i = 0; i < M; i++) th.push(Math.atan2(Q[i + 1][1] - Q[i][1], Q[i + 1][0] - Q[i][0]) + o.uon * RAD * Math.pow(smooth(.55, 1, (i + .5) / M), 1.4));
      const r = new Float64Array(M + 1), z = new Float64Array(M + 1), a2 = new Float64Array(M + 1); r[0] = o.r0; z[0] = o.z0; for (let i = 0; i < M; i++) { r[i + 1] = r[i] + Math.cos(th[i]) * L / M; z[i + 1] = z[i] + Math.sin(th[i]) * L / M; } for (let i = 0; i <= M; i++) a2[i] = i === 0 ? th[0] : i === M ? th[M - 1] : (th[i - 1] + th[i]) / 2;
      out = { M, L, r, z, a: a2 }; r1 += want[0] - r[M]; z1 += want[1] - z[M];
    }
    return out;
  }
  const along = (S, x, o) => { const u = clamp(x / S.L, 0, 1) * S.M, i = Math.min(S.M - 1, u | 0), t = u - i; o[0] = S.r[i] + (S.r[i + 1] - S.r[i]) * t; o[1] = S.z[i] + (S.z[i + 1] - S.z[i]) * t; o[2] = S.a[i] + (S.a[i + 1] - S.a[i]) * t; if (x > S.L) { o[0] += (x - S.L) * Math.cos(o[2]); o[1] += (x - S.L) * Math.sin(o[2]); } return o; };

  // Nửa bề rộng cánh theo t = 0 (gốc) .. 1 (đầu), lớn nhất bằng 1
  function halfWidth(o, t) {
    const pm = o.bung / 100, eo = o.eo / 100, that = o.that / 100;
    if (t <= pm) { const u = t / pm, a = Math.sin(Math.PI / 2 * u), b = u * u * (3 - 2 * u); return eo + (1 - eo) * mix(a, b, that); }
    const v = (t - pm) / (1 - pm), a = mix(1.6, 3.6, o.vai / 100), b = .5 + o.nhon / 100 * 1.05; return Math.pow(Math.max(0, 1 - Math.pow(v, a)), b);
  }
  // Đường bao chia đều theo chiều dài thật: X dọc cánh, W nửa bề rộng (mm), C = cos góc giữa mép và trục
  function outline(o, L, half, n, tip) {
    const pm = o.bung / 100, P = []; for (let i = 0; i <= 220; i++) { const t = pm * i / 220; P.push([t * L, half * halfWidth(o, t)]); }
    for (let i = 1; i <= 420; i++) { const q = i / 420, t = pm + (1 - pm) * (1 - (1 - q) * (1 - q)); P.push([t * L, half * halfWidth(o, t)]); }
    for (const p of P) { const x = p[0] - (L - tip); if (x > 0) p[1] = Math.max(p[1], Math.sqrt(Math.max(0, tip * tip - x * x))); } P[P.length - 1] = [L, 0]; // đầu cánh bo tròn vừa đủ cho đầu phun
    const len = [0]; for (let i = 1; i < P.length; i++) len.push(len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const T = len[len.length - 1], X = new Float32Array(n), W = new Float32Array(n), C = new Float32Array(n); let j = 0;
    for (let i = 0; i < n; i++) { const s = T * i / (n - 1); while (j < len.length - 2 && len[j + 1] < s) j++; const t = clamp((s - len[j]) / (len[j + 1] - len[j] || 1), 0, 1); X[i] = mix(P[j][0], P[j + 1][0], t); W[i] = mix(P[j][1], P[j + 1][1], t); }
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = X[b] - X[a], dy = W[b] - W[a]; C[i] = Math.abs(dx) / (Math.hypot(dx, dy) || 1); } W[n - 1] = 0; return { X, W, C };
  }

  // Mặt giữa của cánh tại điểm phẳng (x dọc, y ngang). s = y / nửa bề rộng tại đó
  function placer(c) {
    const S = c.spine, L = S.L, k0 = c.khum * RAD / c.half, tw = c.xoan * RAD, q = [0, 0, 0], wrap = c.om === undefined ? 1 : c.om;
    return (x, y, s, out) => {
      along(S, x, q); const t = x / L, tu = c.tu ? c.tu(x) : 1, th = q[2], sn = Math.sin(th), cs = Math.cos(th), as = Math.min(1, Math.abs(s)), k = k0 * smooth(-.25, .45, t) + wrap * Math.max(0, sn) / Math.max(8, q[0]);
      let lat, up; if (Math.abs(k) < 1e-6) { lat = y; up = 0; } else { lat = Math.sin(k * y) / k; up = (1 - Math.cos(k * y)) / k; }
      const a4 = as * as * as * as; if (c.mep) up -= c.mep / 100 * c.half * .42 * a4 * smooth(.08, .55, t);
      if (c.gon) up += c.gon * tu * Math.pow(as, 2.4) * Math.sin(TAU * c.gonSo * t + c.pha + (s < 0 ? 1.7 : 0)) * smooth(.12, .5, t);
      if (c.ranh) up -= c.ranh * Math.exp(-Math.pow(s / .2, 2)) * smooth(.04, .3, t) * (1 - smooth(.72, .98, t));
      if (tw) { const w = tw * tu * smooth(0, .45, t), cw = Math.cos(w), sw = Math.sin(w), l = lat; lat = l * cw - up * sw; up = l * sw + up * cw; }
      out[0] = q[0] - sn * up; out[1] = lat; out[2] = q[1] + cs * up; return out;
    };
  }

  // Dựng lưới (2^k + 1)² cho cánh số 0. rel(p) trả về [nổi mặt trong, nổi mặt ngoài] theo mm.
  function grid(c, k, rel) {
    const n = (1 << k) + 1, O = outline(c, c.spine.L, c.half, n, c.tip), M = new Float32Array(n * n * 3), D = new Float32Array(n * n), FX = new Float32Array(n * n), FY = new Float32Array(n * n), place = placer(c), out = [0, 0, 0];
    const sig = 2.2 * c.lomRong / 100 * c.half * .5 + .01;
    // c.noi(x), c.kin(x): đường giáp với cánh bên (xem Day.giapCanh). noi dương là nối rộng thêm, âm là cắt bớt; mép giáp thì để đứng, mép tự do thì bo tròn.
    // D0: khoảng cách tới mép nhìn thấy được, dùng cho hoa văn và viền; ra ngoài mép cũ thì âm.
    const D0 = c.noi ? new Float32Array(n * n) : null, W1 = O.W.slice(), C1 = O.C.slice(); if (c.noi) { for (let j = 0; j < n; j++) W1[j] = Math.max(0, W1[j] + (j === n - 1 ? 0 : c.noi(O.X[j]))); for (let j = 0; j < n; j++) { const a = Math.max(0, j - 1), b = Math.min(n - 1, j + 1), dx = O.X[b] - O.X[a]; C1[j] = Math.abs(dx) / (Math.hypot(dx, W1[b] - W1[a]) || 1); } }
    const cach = (w, cb, s) => { const q = s * s * cb * cb; return w * cb * (1 - s * s) / (1 + Math.sqrt(Math.max(0, 1 - cb * cb + q))); };
    for (let j = 0; j < n; j++) { const w = W1[j], w0 = O.W[j], x0 = O.X[j], kin = c.kin && j < n - 1 ? c.kin(x0) * 9 : 0, fade = c.lom ? smooth(.45, 1, x0 / c.spine.L) : 0;
      for (let i = 0; i < n; i++) { const g = 1 - 2 * i / (n - 1), s = .55 * g + .45 * Math.sin(g * Math.PI / 2), y = s * w, x = c.lom ? x0 - c.lom * fade * Math.exp(-(y * y) / (sig * sig)) : x0, o = j * n + i, s0 = c.noi ? clamp(w0 > 1e-6 ? y / w0 : 0, -1, 1) : s, d1 = i === 0 || i === n - 1 ? 0 : cach(w, C1[j], s); place(x, y, s0, out); M[o * 3] = out[0]; M[o * 3 + 1] = out[1]; M[o * 3 + 2] = out[2]; D[o] = d1 + kin; if (D0) D0[o] = Math.abs(y) >= w0 ? w0 - Math.abs(y) : w < w0 ? d1 : cach(w0, O.C[j], s0); FX[o] = x; FY[o] = y; } }
    const N = H.normals(M, n, 1), T = new Float32Array(M.length), B = new Float32Array(M.length), L = c.spine.L, p = { x: 0, y: 0, s: 0, t: 0, d: 0, w: 0 };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = j * n + i, q = o * 3, t = FX[o] / L, th = mix(c.day0, c.day1, smooth(0, .8, t)), d = D[o], e = d >= th / 2 ? 1 : Math.sqrt(Math.max(0, 1 - Math.pow(1 - d / (th / 2), 2))); let a = 0, b = 0;
      if (rel && d > 0 && (!D0 || D0[o] > 0)) { p.x = FX[o]; p.y = FY[o]; p.t = t; p.d = D0 ? D0[o] : d; p.w = O.W[j]; p.s = p.w > 1e-6 ? p.y / p.w : 0; const r = rel(p); a = r[0]; b = r[1]; }
      const u = th / 2 * e + a, v = th / 2 * e + b; for (let z = 0; z < 3; z++) { T[q + z] = M[q + z] + N[q + z] * u; B[q + z] = M[q + z] - N[q + z] * v; } }
    return { n, k, M, N, T, B, D, D0, FX, FY, O };
  }
  // Lớp nằm trong thân cánh, để cắt những gì chọc lên từ bên dưới. Lưới n × n cùng kiểu với grid, nới mỗi bên e mm, kéo dài lui mm về phía trong gốc.
  // ke: dùng cho cốt đĩa. Ở gốc thì lớp này nằm ngay dưới mặt trên và chạy ngang vào trong, để lòng đĩa nối liền với gốc cánh, không lòi mặt cắt của gốc.
  function ruot(c, n, e, lui, ke) {
    const L = c.spine.L, place = placer(c), P = new Float32Array(n * n * 3), A = [0, 0, 0], sn = ke ? 0 : Math.sin(c.spine.a[0]), cs = ke ? 1 : Math.cos(c.spine.a[0]), xa = [], nua = t => mix(c.day0, c.day1, smooth(0, .8, t)) / 2;
    const m = Math.max(2, Math.round((n - 1) * .22)); for (let j = 0; j < n; j++) xa.push(j < m ? -lui * (1 - j / m) : L * (ke ? Math.pow((j - m) / (n - 1 - m), 1.5) : (j - m) / (n - 1 - m))); // hàng m nằm đúng ngay gốc cánh
    for (let j = 0; j < n; j++) { const x = xa[j], x0 = Math.max(0, x), w = Math.max(0, c.half * halfWidth(c, x0 / L) + (c.noi ? c.noi(x0) : 0)); for (let i = 0; i < n; i++) { const y = (w + e) * (1 - 2 * i / (n - 1)), o = (j * n + i) * 3; place(x0, y, w > .05 ? clamp(y / w, -1, 1) : Math.sign(y), A); P[o] = A[0]; P[o + 1] = A[1]; P[o + 2] = A[2]; } }
    const N = H.normals(P, n, 1); for (let i = 0; i < n; i++) for (let z = 0; z < 3; z++) { const q = ((m + 1) * n + i) * 3 + z; for (let j = 0; j <= m; j++) N[(j * n + i) * 3 + z] = N[q]; } // trước gốc chưa có mặt: mượn pháp tuyến của hàng đầu
    // giữa cánh thì lớp này nằm sát mặt giữa cho cách đều hai mặt, ra tới mép thì hạ xuống để mép cánh nổi rõ trên cái nằm dưới
    for (let j = 0; j < n; j++) { const x = xa[j], t = Math.max(0, x) / L, trong = .08 + (c.van.chim ? Math.min(.4, c.van.cao * .6) : 0), w = Math.max(0, c.half * halfWidth(c, t) + (c.noi ? c.noi(Math.max(0, x)) : 0)), lx = Math.min(0, x); for (let i = 0; i < n; i++) { const y = Math.abs((w + e) * (1 - 2 * i / (n - 1))), sau = mix(trong, Math.min(.5, nua(t) * .76), smooth(w - 2, w, y)), ha = ke ? mix(-(nua(t) - .2), sau, smooth(0, 6, x)) : sau, o = (j * n + i) * 3; for (let z = 0; z < 3; z++) P[o + z] -= N[o + z] * ha; P[o] += lx * cs; P[o + 2] += lx * sn; } }
    return P;
  }
  // Chỉ số tam giác thưa (bước st) để quét bản đồ độ cao
  function coarse(n, st) { const I = []; for (let j = 0; j + st < n; j += st) for (let i = 0; i + st < n; i += st) { const a = j * n + i, b = a + st, c = a + st * n, d = c + st; I.push(a, b, d, a, d, c); } return I; }

  // Lưới xong → khối kín. S: mặt nạ chia màu (null: cả cánh)
  function solid(G, tol, S) {
    const { n, k, T, B } = G, NT = H.normals(T, n, 1), NB = H.normals(B, n, -1), last = (n - 1) * n, tilt = (P, N, a, b, m) => { const x = P[m] - (P[a] + P[b]) / 2, y = P[m + 1] - (P[a + 1] + P[b + 1]) / 2, z = P[m + 2] - (P[a + 2] + P[b + 2]) / 2; return Math.abs(x * N[m] + y * N[m + 1] + z * N[m + 2]); };
    const chord = (P, a, b, m) => { const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[m] - P[a], vy = P[m + 1] - P[a + 1], vz = P[m + 2] - P[a + 2], l = ux * ux + uy * uy + uz * uz; const t = l > 1e-12 ? clamp((vx * ux + vy * uy + vz * uz) / l, 0, 1) : 0; return Math.hypot(vx - ux * t, vy - uy * t, vz - uz * t); };
    const tri = H.adapt(k, (a, b, m) => { const A = a * 3, C = b * 3, Q = m * 3, i = m % n; if (S && ((S[a] > 0) !== (S[b] > 0) || (S[m] > 0) !== (S[a] > 0))) return 9; let e = Math.max(tilt(T, NT, A, C, Q), tilt(B, NB, A, C, Q)); if (i === 0 || i === n - 1 || m < n) e = Math.max(e, chord(T, A, C, Q)); return e; }, tol);
    return H.slab(tri, T, B, NT, NB, S, i => i >= last ? last : i); // hàng cuối dồn về một điểm: đầu cánh
  }
  return { spine, along, halfWidth, outline, placer, grid, ruot, coarse, solid };
})();
if (typeof module !== 'undefined') module.exports = Canh;
