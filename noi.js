// Hình nổi trên mặt phẳng hoặc phủ lên mặt cong: vẽ nét vào một nền rồi dựng thành khối kín.
// Nền tính bằng mm, tâm ở (0, 0). S: khoảng cách có dấu tới mép nét (> 0 là trong nét), Z: độ cao so với mặt nền.
var Noi = (function () {
  'use strict';
  const node = typeof module !== 'undefined', H = node ? require('./hinh.js') : Hinh, N = node ? require('./net.js') : Net, { TAU, clamp, mix, smooth } = H;

  let nhap = { n: 0 }, lan = 0; const giay = n => { if (nhap.n !== n) nhap = { n, S: new Float32Array(n), Z: new Float32Array(n), M: new Uint32Array(n) }; lan++; return nhap; }; // giấy nháp dùng lại
  class Nen {
    constructor(E, k) { this.E = E; this.k = k; this.n = (1 << k) + 1; this.g = 2 * E / (this.n - 1); this.S = new Float32Array(this.n * this.n).fill(-9); this.Z = new Float32Array(this.n * this.n); this.used = false; }
    each(x0, y0, x1, y1, f) { const { n, g, E } = this, a = clamp(Math.floor((x0 + E) / g), 0, n - 1), b = clamp(Math.ceil((x1 + E) / g), 0, n - 1), c = clamp(Math.floor((y0 + E) / g), 0, n - 1), d = clamp(Math.ceil((y1 + E) / g), 0, n - 1); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) f(i * g - E, j * g - E, j * n + i); }
    put(i, s, z) { if (s > this.S[i]) this.S[i] = s; if (s > 0) { this.used = true; if (z > this.Z[i]) this.Z[i] = z; } }
    // nét bút qua các điểm [x, y, nửa bề rộng]; kiểu 'tron' lưng tròn, 'phang' lưng phẳng
    net(P, h, o) {
      o = o || {}; if (P.length > 3) { const Q = [P[0]]; for (let i = 1; i < P.length - 1; i++) { const l = Q[Q.length - 1], p = P[i]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > .22 * Math.min(p[2], l[2]) || Math.abs(p[2] - l[2]) > .12 * l[2]) Q.push(p); } Q.push(P[P.length - 1]); P = Q; } // điểm sát nhau quá thì bỏ bớt
      const m = 2.5 * this.g, lim = P.reduce((a, p) => Math.max(a, p[2]), 0), full = o.full || lim, { S, Z, M } = giay(this.S.length), id = lan, L0 = [];
      for (let i = 0; i + 1 < P.length; i++) { const ax = P[i][0], ay = P[i][1], ar = P[i][2], bx = P[i + 1][0], by = P[i + 1][1], br = P[i + 1][2], r = Math.max(ar, br) + m, dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1e-9;
        this.each(Math.min(ax, bx) - r, Math.min(ay, by) - r, Math.max(ax, bx) + r, Math.max(ay, by) + r, (x, y, q) => { const t = clamp(((x - ax) * dx + (y - ay) * dy) / L, 0, 1), w = ar + (br - ar) * t, d = Math.hypot(x - ax - dx * t, y - ay - dy * t), s = w - d; if (s < -m) return; let z = 0; if (s > 0) { const u = d / w; z = o.phang ? h * smooth(-.12, .22, s) : h * (o.deu ? 1 : .45 + .55 * Math.min(1, w / full)) * (.3 + .7 * Math.sqrt(Math.max(0, 1 - Math.pow(u, 2.4)))); } if (M[q] !== id) { M[q] = id; S[q] = s; Z[q] = z; L0.push(q); } else { if (s > S[q]) S[q] = s; if (z > Z[q]) Z[q] = z; } }); }
      for (const q of L0) this.put(q, S[q], Z[q] + (o.up || 0));
    }
    // hạt bầu dục phồng
    cau(x0, y0, a, b, rot, h, up) { const c = Math.cos(rot), s = Math.sin(rot), m = 2.5 * this.g, r = Math.max(a, b) + m; this.each(x0 - r, y0 - r, x0 + r, y0 + r, (x, y, q) => { const u = ((x - x0) * c + (y - y0) * s) / a, v = (-(x - x0) * s + (y - y0) * c) / b, d = Math.hypot(u, v), k = (1 - d) * Math.min(a, b); if (k > -m) this.put(q, k, (up || 0) + h * (.25 + .75 * Math.sqrt(Math.max(0, 1 - d * d)))); }); }
    // hình bất kỳ cho bởi khoảng cách có dấu f(x, y); h là số hoặc hàm (s, x, y)
    hinh(R, f, h, cx, cy) { cx = cx || 0; cy = cy || 0; const m = 3 * this.g; this.each(cx - R - m, cy - R - m, cx + R + m, cy + R + m, (x, y, q) => { const s = f(x - cx, y - cy); if (s > -m) this.put(q, s, s > 0 ? (typeof h === 'function' ? h(s, x - cx, y - cy) : h) : 0); }); }
    khoet(f) { const { n, g, E } = this; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = j * n + i; if (this.S[q] > -3) { const s = f(i * g - E, j * g - E, q); if (s < this.S[q]) this.S[q] = s; } } }
    at(A, x, y) { const { n, g, E } = this, u = clamp((x + E) / g, 0, n - 1.001), v = clamp((y + E) / g, 0, n - 1.001), i = u | 0, j = v | 0, p = u - i, r = v - j, o = j * n + i; return (A[o] * (1 - p) + A[o + 1] * p) * (1 - r) + (A[o + n] * (1 - p) + A[o + n + 1] * p) * r; }
    // chép từ nền chuẩn của bộ chữ (bán kính 1 ứng với R mm), có thể xoay và dời
    lay(F, R, o) { o = o || {}; const c = Math.cos(-(o.xoay || 0)), s = Math.sin(-(o.xoay || 0)), dx = o.dx || 0, dy = o.dy || 0, k = F.k, fn = F.n, ext = fn / 2 / k * R * 1.42; this.each(dx - ext, dy - ext, dx + ext, dy + ext, (x, y, q) => { const X = ((x - dx) * c - (y - dy) * s) / R, Y = ((x - dx) * s + (y - dy) * c) / R, u = fn / 2 + X * k, v = fn / 2 - Y * k; if (u < 1 || v < 1 || u > fn - 2 || v > fn - 2) return; const i = u | 0, j = v | 0, p = u - i, r = v - j, a = j * fn + i, S = F.S, Z = F.H, sd = ((Math.max(-.05, S[a]) * (1 - p) + Math.max(-.05, S[a + 1]) * p) * (1 - r) + (Math.max(-.05, S[a + fn]) * (1 - p) + Math.max(-.05, S[a + fn + 1]) * p) * r) * R; if (sd < -.045 * R) return; const z = (Z[a] * (1 - p) + Z[a + 1] * p) * (1 - r) + (Z[a + fn] * (1 - p) + Z[a + fn + 1] * p) * r; this.put(q, sd, z); }); }
  }

  // Dựng khối: mặt trên = nền(x, y) + Z, mặt dưới = nền - sâu. o: { xoay, dx, dy, thap: độ nổi tối thiểu, day(x, y): mặt dưới riêng, tran: mặt trên phẳng tuyệt đối }
  function khoi(F, base, sink, tol, o) {
    o = o || {}; const { n, k, g, E, S, Z } = F, N3 = n * n * 3, T = new Float32Array(N3), B = new Float32Array(N3), least = o.thap || .2, ha = o.ha || 0, cao = z => Math.max(least, (z || 0) - ha), canh = (q, i, j) => { for (let b = j ? -1 : 0; b <= (j < n - 1 ? 1 : 0); b++) for (let a = i ? -1 : 0; a <= (i < n - 1 ? 1 : 0); a++) if (S[q + b * n + a] > 0) return true; return false; }; // ha: gọt bớt chân nét; canh: ô sát mép nét, kể cả khi mép dốc đứng
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = j * n + i, x = i * g - E, y = j * g - E, p = q * 3, live = S[q] > -2.2 * g || canh(q, i, j), b = live ? base(x, y) : 0; T[p] = B[p] = x; T[p + 1] = B[p + 1] = y; T[p + 2] = o.tran !== undefined ? o.tran : b + cao(Z[q]); B[p + 2] = live && o.day ? o.day(x, y) : b - sink; }
    // nét lưng tròn: mép nét cao bằng một phần (o.mep) đỉnh nét quanh đó, đều đặn dọc theo nét
    let mep = null; if (o.mep) { const r = Math.max(2, Math.round((o.tam || 1) / g)), A = new Float32Array(n * n), C = new Float32Array(n * n), loc = (I, J, b) => { for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = j * n + i; if (S[q] < -(r + 2) * g) continue; let m = 0; for (let k = -r; k <= r; k++) { const u = (b ? j : i) + k; if (u < 0 || u >= n) continue; const v = I[b ? u * n + i : j * n + u]; if (v > m) m = v; } J[q] = m; } }, V = new Float32Array(n * n); for (let q = 0; q < V.length; q++) V[q] = S[q] > 0 ? Z[q] : 0; loc(V, A, 0); loc(A, C, 1); mep = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = j * n + i; if (S[q] <= -2.2 * g && !canh(q, i, j)) continue; mep[q] = T[q * 3 + 2] - cao(Z[q]) + cao(C[q] * o.mep); if (S[q] <= 0) T[q * 3 + 2] = mep[q]; } }
    // ô ngay ngoài mép lấy độ cao của ô trong gần nhất, để mép nét đứng thẳng chứ không tụt xuống
    else if (o.tran === undefined) for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const q = j * n + i; if (S[q] > 0 || S[q] < -1.6 * g) continue; let z = -1e9; for (const e of [-1, 1, -n, n, -n - 1, -n + 1, n - 1, n + 1]) if (S[q + e] > 0 && T[(q + e) * 3 + 2] > z) z = T[(q + e) * 3 + 2]; if (z > -1e8) T[q * 3 + 2] = z; }
    const tri = H.adapt(k, (a, b, m) => { const u = S[a] > 0, v = S[b] > 0, w = S[m] > 0; if (u !== v || v !== w) return 9; if (!w) return 0; return Math.max(Math.abs(T[m * 3 + 2] - (T[a * 3 + 2] + T[b * 3 + 2]) / 2), Math.abs(B[m * 3 + 2] - (B[a * 3 + 2] + B[b * 3 + 2]) / 2)); }, tol);
    return H.slab(tri, T, B, H.normals(T, n, 1), H.normals(B, n, -1), S, null, mep);
  }

  // ---------- Hình bao ----------
  const HINH = {
    tron: r => (x, y) => r - Math.hypot(x, y),
    vuong: r => { const a = r * .86, b = r * .2; return (x, y) => { const u = Math.abs(x) - a + b, v = Math.abs(y) - a + b; return b - Math.hypot(Math.max(u, 0), Math.max(v, 0)) - Math.min(Math.max(u, v), 0); }; },
    chunhat: r => { const a = r * .72, c = r * 1.08, b = r * .18; return (x, y) => { const u = Math.abs(x) - a + b, v = Math.abs(y) - c + b; return b - Math.hypot(Math.max(u, 0), Math.max(v, 0)) - Math.min(Math.max(u, v), 0); }; },
    bat: r => (x, y) => { const u = Math.abs(x), v = Math.abs(y); return r * .96 - Math.max(u, v, (u + v) * Math.SQRT1_2); },
    mai: r => (x, y) => { let s = -1e9; const pr = r * .43, pc = r * .57; for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + i * TAU / 5; s = Math.max(s, pr - Math.hypot(x - pc * Math.cos(a), y - pc * Math.sin(a))); } return Math.max(s, r * .5 - Math.hypot(x, y)); },
    sen: r => (x, y) => { const t = Math.atan2(x, y), n = 8, a = Math.abs(((t / TAU * n) % 1 + 1.5) % 1 - .5) * 2; return r * (.8 + .2 * Math.pow(1 - a, .62)) - Math.hypot(x, y); },
    la: r => (x, y) => { const R = r * 1.14, c = Math.sqrt(R * R - r * r); return R - Math.hypot(Math.abs(x) + c, y); },
    holo: r => (x, y) => { const a = r * .62 - Math.hypot(x, y + r * .38), b = r * .42 - Math.hypot(x, y - r * .5), k = r * .16, h = clamp(.5 + .5 * (a - b) / k, 0, 1), c = Math.min(r * .07 - Math.abs(x), y - r * .8, r * 1.04 - y); return Math.max(mix(b, a, h) + k * h * (1 - h), c); },
    daoqua: r => (x, y) => { const u = Math.abs(x) / r, v = y / r + .08, d = Math.hypot(u * .98, v * (v > 0 ? .86 : 1.02)); const tip = v > .3 ? (v - .3) * .34 * Math.max(0, 1 - u * 2.2) : 0; return (.93 + tip - d) * r; },
  };

  // ---------- Chữ triện vẽ nét, nằm gọn trong vòng tròn bán kính 1 ----------
  const doi = L => L.concat(L.map(P => P.map(([x, y]) => [-x, y]))), vong = (r, a, b, m) => Array.from({ length: m + 1 }, (_, i) => { const t = (a + (b - a) * i / m) * Math.PI / 180; return [r * Math.cos(t), r * Math.sin(t)]; }), hop = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]];
  const TRIEN = {
    tho: { ten: 'Chữ Thọ tròn', dam: .05, net: [[[0, .97], [0, -.97]], ...doi([[[.17, .79], [.5, .79], ...vong(.95, 56, -56, 18), [.5, -.79], [.17, -.79]], [[.17, .56], [.42, .56], ...vong(.72, 49, -49, 14), [.42, -.56], [.17, -.56]], [[0, .33], [.42, .33], [.42, .11], [.2, .11]], [[0, -.33], [.42, -.33], [.42, -.11], [.2, -.11]]])] },
    hy: { ten: 'Song hỷ', dam: .05, co: .85, net: [[[-.88, .7], [.88, .7]], [[-.9, -.13], [.9, -.13]], ...doi([[[.44, .9], [.44, .5]], [[.16, .5], [.72, .5]], hop(.2, .36, .68, .12), [[.31, .03], [.35, -.08]], [[.57, .03], [.53, -.08]], hop(.17, -.32, .71, -.78)])] },
    loc: { ten: 'Đồng tiền', dam: .055, net: [vong(.92, 0, 360, 60), hop(-.24, -.24, .24, .24), ...doi([vong(.92, 45, -45, 10).map(([x, y]) => [1.3 - x * .8, y * .72]).slice(1, -1)]), ...[1, -1].map(s => vong(.92, 45, 135, 10).map(([x, y]) => [x * .72, s * (1.3 - y * .8)]).slice(1, -1))] },
  };
  // vẽ một chữ triện lên nền, tâm (x0, y0), bán kính R
  function trien(F, ten, R, line, h, x0, y0) { const D = TRIEN[ten]; if (!D) return 9; R *= D.co || 1; const w = Math.max(line * 1.02, D.dam * R), z = R - w; for (const P of D.net) F.net(P.map(([x, y]) => [(x0 || 0) + x * z, (y0 || 0) + y * z, w]), h, { phang: true, deu: 1 }); return 2 * w; }

  // ---------- Dải hoa văn (triện viền): một ô lặp lại, u dọc dải 0..1, v ngang dải 0..1 ----------
  // Mỗi mục: dài/rộng của ô, danh sách nét [điểm, nửa bề rộng so với bề rộng dải], hạt [u, v, a, b, xoay]
  const cung = (u, v, r, a0, a1, m) => Array.from({ length: m + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / m) * Math.PI / 180; return [u + r * Math.cos(a), v + r * Math.sin(a)]; });
  const DAI = {
    'hoi-van': { ten: 'Hồi văn', dai: 1.02, vien: 1, net: [[[0, 0], [1, 0]], [[.14, 0], [.14, 1], [.84, 1], [.84, .34], [.48, .34], [.48, .67]]] },
    'hoi-van-doi': { ten: 'Hồi văn đối', dai: 2.3, vien: 1, net: [[[.04, 0], [.04, 1], [.44, 1], [.44, .02], [.17, .02], [.17, .66], [.31, .66], [.31, .36]], [[.96, 0], [.96, 1], [.56, 1], [.56, .02], [.83, .02], [.83, .66], [.69, .66], [.69, .36]]] },
    'chu-t': { ten: 'Triện chữ T', dai: 1.3, vien: 1, net: [[[0, .02], [.36, .02], [.36, .62], [.14, .62]], [[.36, .62], [.5, .62]], [[.5, 1], [.86, 1], [.86, .38], [.64, .38]], [[.86, .38], [1, .38]], [[.5, 1], [.5, .62]], [[1, .38], [1, .02]]] },
    'song': { ten: 'Sóng nước', dai: 1.5, vien: 1, net: [cung(.5, 0, .47 * 1.0, 0, 180, 12).map(([x, y]) => [.5 + (x - .5) * .98, y * 2.0]), cung(.5, 0, .3, 0, 180, 10).map(([x, y]) => [x, y * 1.9])], hat: [[.5, .1, .13, .1, 0]] },
    'canh-sen': { ten: 'Cánh sen', dai: .82, vien: 0, net: [[[.02, 0], [.05, .42], [.2, .76], [.5, 1], [.8, .76], [.95, .42], [.98, 0]], [[.32, .06], [.34, .38], [.5, .62], [.66, .38], [.68, .06]]] },
    'hat': { ten: 'Chuỗi hạt', dai: .62, vien: 0, net: [], hat: [[.5, .5, .24, .24, 0]] },
    'thung': { ten: 'Dây thừng', dai: .72, vien: 0, net: [[[.06, .1], [.3, .24], [.66, .76], [.94, .9]]], dam: .2 },
    'rang': { ten: 'Răng cưa', dai: .8, vien: 1, net: [[[0, 0], [.5, 1], [1, 0]]] },
    'vong': { ten: 'Vòng tròn chấm giữa', dai: 1.12, vien: 1, net: [cung(.5, .5, .42, 0, 360, 22).map(([x, y]) => [.5 + (x - .5) / 1.12, y])], hat: [[.5, .5, .13, .13, 0]] },
    'day-leo': { ten: 'Dây leo', dai: 2.1, vien: 0, net: [Array.from({ length: 17 }, (_, i) => [i / 16, .5 + .3 * Math.sin(i / 16 * TAU)])], hat: [[.13, .28, .19, .1, .9], [.4, .24, .19, .1, -.5], [.63, .74, .19, .1, -.9], [.9, .77, .19, .1, .5]] },
    'hoa-nho': { ten: 'Hoa nhỏ', dai: 1.7, vien: 0, net: [], hat: Array.from({ length: 5 }, (_, i) => { const a = Math.PI / 2 + i * TAU / 5; return [.5 + .27 * Math.cos(a) / 1.7, .5 + .27 * Math.sin(a), .21, .17, a]; }).concat([[.5, .5, .12, .12, 0], [0, .5, .12, .12, 0], [1, .5, .12, .12, 0]]) },
    'may': { ten: 'Mây cuộn', dai: 1.9, vien: 1, net: [[[0, .06], [.2, .1], [.36, .34], [.38, .66], [.52, .92], [.7, .84], [.76, .6], [.66, .44], [.56, .52], [.58, .64]], [[.38, .3], [.6, .1], [1, .06]]] },
  };
  // vẽ một dải lên nền phẳng theo vòng tròn: r0 mép trong, w bề rộng dải; map đổi (góc, khoảng cách từ mép trong) ra tọa độ
  function dai(F, kieu, r0, w, h, line, o) {
    o = o || {}; const D = DAI[kieu]; if (!D) return 0; const rm = r0 + w / 2, chu = o.chu || TAU * rm, n = Math.max(3, Math.round(chu / (D.dai * w) * (o.day || 1))), half = Math.max(line, w * (D.dam || .1) * (o.dam || 1)), inn = half, W = w - 2 * half, at = o.map || ((u, v) => { const a = u * TAU, r = r0 + v; return [r * Math.sin(a), r * Math.cos(a)]; }), ux = 1 / n;
    for (let i = 0; i < n; i++) {
      for (const P of D.net) { const Q = []; P.forEach(([u, v], j) => { const nx = P[j + 1], m = nx ? Math.max(1, Math.ceil(Math.hypot((nx[0] - u) * chu / n, (nx[1] - v) * W) / (o.map ? 1e9 : 1.6))) : 1; for (let s = 0; s < m; s++) { const t = nx ? s / m : 0, a = nx ? mix(u, nx[0], t) : u, b = nx ? mix(v, nx[1], t) : v, e = at((i + a) * ux, inn + b * W); Q.push([e[0], e[1], half]); } }); F.net(Q, h, { phang: o.phang !== false, deu: 1 }); }
      for (const [u, v, a, b, rot] of D.hat || []) { const e = at((i + u) * ux, inn + v * W), ang = o.map ? 0 : -(i + u) * ux * TAU; F.cau(e[0], e[1], Math.max(line * 1.1, a * w), Math.max(line * 1.1, b * w), ang + rot, h * 1.1); }
    }
    return n;
  }
  const vanh = (F, r, w, h, tron) => F.hinh(r + w, (x, y) => w / 2 - Math.abs(Math.hypot(x, y) - r), tron ? s => h * (.4 + .6 * Math.sqrt(Math.max(0, 1 - Math.pow(1 - 2 * s / w, 2)))) : h);
  return { Nen, khoi, HINH, DAI, dai, vanh, cung, TRIEN, trien };
})();
if (typeof module !== 'undefined') module.exports = Noi;
