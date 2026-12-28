// Kiểm tra in: dựng "cột" qua mọi khối (đã gộp chồng lấn), rồi soi từng mặt úp xem có gì đỡ bên dưới không.
var Kiem = (function () {
  'use strict';
  const H = typeof module === 'undefined' ? Hinh : require('./hinh.js'), { clamp } = H;

  // list: [{ m, at: [góc], dz }] → các đoạn đặc theo cột. c: cạnh ô (mm)
  function cot(list, c, step) {
    const b = { lo: [1e9, 1e9], hi: [-1e9, -1e9] }; for (const p of list) for (const a of p.at) { const u = Math.cos(a), v = Math.sin(a), P = p.m.pos; for (let i = 0; i < P.length; i += 3) { const x = P[i] * u - P[i + 1] * v, y = P[i] * v + P[i + 1] * u; if (x < b.lo[0]) b.lo[0] = x; if (x > b.hi[0]) b.hi[0] = x; if (y < b.lo[1]) b.lo[1] = y; if (y > b.hi[1]) b.hi[1] = y; } }
    const ox = b.lo[0] - c * 2.0371, oy = b.lo[1] - c * 2.0119, w = Math.ceil((b.hi[0] - ox) / c) + 3, h = Math.ceil((b.hi[1] - oy) / c) + 3, N = w * h, cnt = new Uint32Array(N + 1); let Z = null, G = null;
    const run = put => { for (const p of list) for (const a of p.at) { const u = Math.cos(a), v = Math.sin(a), P = p.m.pos, F = p.m.idx, dz = p.dz || 0, n = P.length / 3, X = new Float64Array(n), Y = new Float64Array(n); for (let i = 0; i < n; i++) { X[i] = (P[i * 3] * u - P[i * 3 + 1] * v - ox) / c; Y[i] = (P[i * 3] * v + P[i * 3 + 1] * u - oy) / c; }
      for (let i = 0; i < F.length; i += 3) { const A = F[i], B = F[i + 1], C = F[i + 2], ax = X[A], ay = Y[A], bx = X[B], by = Y[B], cx = X[C], cy = Y[C], x0 = Math.ceil(Math.min(ax, bx, cx)), x1 = Math.floor(Math.max(ax, bx, cx)); if (x1 < x0) continue; const y0 = Math.ceil(Math.min(ay, by, cy)), y1 = Math.floor(Math.max(ay, by, cy)); if (y1 < y0) continue; const D = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (Math.abs(D) < 1e-12) continue; const s = D > 0 ? -1 : 1;
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { // nửa kín nửa hở trên cạnh chung để không đếm trùng
          const e = (p, q, r, t) => { const flip = p > r || (p === r && q > t); const k = flip ? -((p - r) * (y - t) - (q - t) * (x - r)) : (r - p) * (y - q) - (t - q) * (x - p); return D > 0 ? k > 0 || (k === 0 && !flip) : k < 0 || (k === 0 && !flip); };
          if (!e(ax, ay, bx, by) || !e(bx, by, cx, cy) || !e(cx, cy, ax, ay)) continue; const f = ((x - ax) * (cy - ay) - (y - ay) * (cx - ax)) / D, g = ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / D; put(y * w + x, P[A * 3 + 2] + dz + f * (P[B * 3 + 2] - P[A * 3 + 2]) + g * (P[C * 3 + 2] - P[A * 3 + 2]), s); } } } };
    run(i => { cnt[i + 1]++; }); for (let i = 0; i < N; i++) cnt[i + 1] += cnt[i]; Z = new Float32Array(cnt[N]); G = new Int8Array(cnt[N]); const at = cnt.slice(0, N); run((i, z, s) => { const k = at[i]++; Z[k] = z; G[k] = s; });
    // gộp thành đoạn đặc [đáy, đỉnh]
    const off = new Uint32Array(N + 1), seg = []; let bad = 0; for (let i = 0; i < N; i++) { off[i] = seg.length / 2; const a = cnt[i], b2 = cnt[i + 1]; if (b2 > a) { const O = []; for (let k = a; k < b2; k++) O.push(k); O.sort((p, q) => Z[p] - Z[q] || G[q] - G[p]); let wn = 0, z0 = 0; const S = []; for (const k of O) { const o = wn; wn += G[k]; if (o <= 0 && wn > 0) z0 = Z[k]; else if (o > 0 && wn <= 0) { const l = S.length; if (l && z0 - S[l - 1] < .06) S[l - 1] = Z[k]; else if (Z[k] - z0 > .02) S.push(z0, Z[k]); } } if (wn) bad++; for (const z of S) seg.push(z); } } off[N] = seg.length / 2;
    return { w, h, ox, oy, c, off, seg: Float32Array.from(seg), bad, lo: b.lo, hi: b.hi };
  }

  // o: { lop, line, goc: dốc an toàn, nap: % ruột, vach: số vách, dac: tỉ trọng, bed }
  function soi(K, o) {
    const { w, h, c, off, seg } = K, N = w * h, lp = o.lop, area = c * c, D = 1.2, R = 6, rc = Math.ceil(R / c), ring = []; for (let y = -rc; y <= rc; y++) for (let x = -rc; x <= rc; x++) { const d = Math.hypot(x, y) * c; if (d <= R) ring.push([y * w + x, d]); } ring.sort((p, q) => p[1] - q[1]);
    let vol = 0, foot = 0, top = 0; const has = (i, z) => { for (let k = off[i]; k < off[i + 1]; k++) if (seg[k * 2] <= z && seg[k * 2 + 1] >= z) return true; return false; };
    const flag = [], deg = new Float32Array(N).fill(99), zat = new Float32Array(N);
    for (let i = 0; i < N; i++) for (let k = off[i]; k < off[i + 1]; k++) { const a = seg[k * 2], b = seg[k * 2 + 1]; vol += b - a; if (b > top) top = b; if (a < lp * .7) { foot++; continue; } const y = (i / w) | 0, x = i % w; if (x < rc || y < rc || x >= w - rc || y >= h - rc) continue; if (a < lp * 2.6) continue; // mấy lớp đầu sát bàn in: không đáng kể
      const dz = Math.min(D, a - lp * .5), z = a - dz; let near = 99; for (const [s, d] of ring) if (has(i + s, z)) { near = d; break; } const g = near > 98 ? 0 : Math.atan2(dz, Math.max(0, near - c * .75)) * 180 / Math.PI; if (g < deg[i]) { deg[i] = g; zat[i] = a; } if (g < 38) flag.push(i, a, g); }
    // gom ô xấu thành mảng, bỏ hạt bụi
    const seen = new Uint8Array(N), spots = []; const isBad = i => deg[i] < 30; for (let i = 0; i < N; i++) { if (!isBad(i) || seen[i]) continue; const st = [i], C = []; seen[i] = 1; while (st.length) { const j = st.pop(); C.push(j); for (const s of [1, -1, w, -w, w + 1, w - 1, 1 - w, -w - 1]) { const q = j + s; if (q >= 0 && q < N && !seen[q] && isBad(q)) { seen[q] = 1; st.push(q); } } } if (C.length * area < 2.2) continue; let float = 0, z = 0, x = 0, y = 0; for (const j of C) { if (deg[j] < 1) float++; z += zat[j]; x += j % w; y += (j / w) | 0; } spots.push({ mm2: C.length * area, lo: float * area, z: z / C.length, x: K.ox + x / C.length * c, y: K.oy + y / C.length * c, cells: C }); }
    spots.sort((p, q) => q.mm2 - p.mm2); let mild = 0; for (let i = 0; i < N; i++) if (deg[i] >= 30 && deg[i] < 38) mild++;
    // cân nặng: vách và mặt đặc in đặc, trong ruột chỉ có phần trăm ruột
    let used = 0; const zs = Math.max(lp * 4, top / 26), wall = o.vach * o.line; const f = new Float32Array(Math.max(w, h)), v = new Int32Array(f.length), zz = new Float32Array(f.length + 1); for (let z = zs / 2; z < top; z += zs) { const g = new Float32Array(N); let any = false; for (let i = 0; i < N; i++) { g[i] = has(i, z) ? 1e9 : 0; if (g[i]) any = true; } if (!any) continue; const pass = (n, get, set) => { for (let i = 0; i < n; i++) f[i] = get(i); let p = 0; v[0] = 0; zz[0] = -1e20; zz[1] = 1e20; for (let q = 1; q < n; q++) { let s; do { s = ((f[q] + q * q) - (f[v[p]] + v[p] * v[p])) / (2 * q - 2 * v[p]); } while (s <= zz[p] && --p >= 0); p++; v[p] = q; zz[p] = s; zz[p + 1] = 1e20; } p = 0; for (let q = 0; q < n; q++) { while (zz[p + 1] < q) p++; set(q, (q - v[p]) * (q - v[p]) + f[v[p]]); } }; for (let x = 0; x < w; x++) pass(h, i => g[i * w + x], (i, s) => { g[i * w + x] = s; }); for (let y = 0; y < h; y++) pass(w, i => g[y * w + i], (i, s) => { g[y * w + i] = s; });
      for (let i = 0; i < N; i++) { if (g[i] <= 0) continue; const d = (Math.sqrt(g[i]) - .5) * c; let full = d < wall; if (!full) for (let k = off[i]; k < off[i + 1]; k++) if (seg[k * 2] <= z && seg[k * 2 + 1] >= z) full = z - seg[k * 2] < lp * 4 || seg[k * 2 + 1] - z < lp * 5; used += (full ? 1 : o.nap / 100) * zs; } }
    return { vol: vol * area / 1000, used: used * area / 1000, gram: used * area / 1000 * o.dac, foot: foot * area / 100, top, spots, mild: mild * area / 100, bad: K.bad };
  }
  // các ô xấu thành mảng tam giác để tô đỏ trên hình
  function patch(K, spots, deg) { const P = []; const { w, c, ox, oy } = K; for (const s of spots) for (const j of s.cells) { const x = ox + (j % w) * c, y = oy + ((j / w) | 0) * c, h = c * .56; let z = 1e9; for (let k = K.off[j]; k < K.off[j + 1]; k++) { const a = K.seg[k * 2]; if (Math.abs(a - s.z) < Math.abs(z - s.z)) z = a; } z -= .12; P.push(x - h, y - h, z, x + h, y + h, z, x + h, y - h, z, x - h, y - h, z, x - h, y + h, z, x + h, y + h, z); } return Float32Array.from(P); }
  return { cot, soi, patch };
})();
if (typeof module !== 'undefined') module.exports = Kiem;
