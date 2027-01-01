// Lõi hình học: lưới thích nghi, cắt theo mặt nạ, khối kín, bản đồ độ cao, tự đắp đáy cho khỏi cần chống đỡ.
// Đơn vị mm, z hướng lên, mặt bàn in ở z = 0. Chạy được trong trang, trong luồng phụ và trong Node.
var Hinh = (function () {
  'use strict';
  const TAU = Math.PI * 2, RAD = Math.PI / 180;
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  // Số ngẫu nhiên lặp lại được theo hạt giống
  const rng = seed => { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };

  // ---------- Lưới tam giác vuông thích nghi (2^k + 1)², không có mối nối chữ T ----------
  const plans = new Map();
  function plan(k) {
    if (plans.has(k)) return plans.get(k);
    const tile = 1 << k, num = tile * tile * 2 - 2, C = new Uint16Array(num * 4);
    for (let i = 0; i < num; i++) {
      let id = i + 2, ax = 0, ay = 0, bx = 0, by = 0, cx = 0, cy = 0;
      if (id & 1) bx = by = cx = tile; else ax = ay = cy = tile;
      while ((id >>= 1) > 1) { const mx = (ax + bx) >> 1, my = (ay + by) >> 1; if (id & 1) { bx = ax; by = ay; ax = cx; ay = cy; } else { ax = bx; ay = by; bx = cx; by = cy; } cx = mx; cy = my; }
      const q = i * 4; C[q] = ax; C[q + 1] = ay; C[q + 2] = bx; C[q + 3] = by;
    }
    const p = { k, tile, n: tile + 1, num, parents: num - tile * tile, C }; plans.set(k, p); return p;
  }
  // miss(a, b, m): sai lệch (mm) nếu bỏ điểm m nằm giữa a và b. Trả về danh sách tam giác [a, b, c, ...] theo chỉ số ô lưới.
  function adapt(k, miss, tol) {
    const P = plan(k), { n, tile, num, parents, C } = P, E = new Float32Array(n * n);
    for (let i = num - 1; i >= 0; i--) {
      const q = i * 4, ax = C[q], ay = C[q + 1], bx = C[q + 2], by = C[q + 3], mx = (ax + bx) >> 1, my = (ay + by) >> 1, cx = mx + my - ay, cy = my + ax - mx, m = my * n + mx;
      let e = E[m]; const own = miss(ay * n + ax, by * n + bx, m); if (own > e) e = own;
      if (i < parents) { const l = E[((ay + cy) >> 1) * n + ((ax + cx) >> 1)], r = E[((by + cy) >> 1) * n + ((bx + cx) >> 1)]; if (l > e) e = l; if (r > e) e = r; }
      E[m] = e;
    }
    const out = [];
    (function walk(ax, ay, bx, by, cx, cy) {
      const mx = (ax + bx) >> 1, my = (ay + by) >> 1;
      if (Math.abs(ax - cx) + Math.abs(ay - cy) > 1 && E[my * n + mx] > tol) { walk(cx, cy, ax, ay, mx, my); walk(bx, by, cx, cy, mx, my); } else out.push(ay * n + ax, cy * n + cx, by * n + bx);
    })(0, 0, tile, tile, tile, 0);
    (function walk(ax, ay, bx, by, cx, cy) {
      const mx = (ax + bx) >> 1, my = (ay + by) >> 1;
      if (Math.abs(ax - cx) + Math.abs(ay - cy) > 1 && E[my * n + mx] > tol) { walk(cx, cy, ax, ay, mx, my); walk(bx, by, cx, cy, mx, my); } else out.push(ay * n + ax, cy * n + cx, by * n + bx);
    })(tile, tile, 0, 0, 0, tile);
    return out;
  }

  // ---------- Khối kẹp giữa hai mặt cùng tham số: mặt trên T, mặt dưới B (mảng xyz theo ô lưới) ----------
  // S: mặt nạ có dấu, > 0 là giữ lại (null: giữ hết). same(i): hai mặt trùng nhau tại i thì dùng chung đỉnh.
  // Trả về { pos, nor, idx }; chỗ gấp cạnh được tách pháp tuyến để tô bóng cho đúng, tọa độ vẫn trùng khít nên khối kín.
  function slab(tri, T, B, NT, NB, S, id, mep) { // mep: độ cao mặt trên ngay tại mép cắt (nếu có), để mép nét không bị răng cưa
    const pos = [], nor = [], idx = [], top = new Map(), bot = new Map(), cut = new Map();
    const key = id || (i => i), put = (p, q) => { pos.push(p[0], p[1], p[2]); nor.push(q[0], q[1], q[2]); return pos.length / 3 - 1; };
    // mỗi "điểm" là một ô lưới hoặc một giao điểm trên cạnh; giữ vị trí hai mặt của nó
    const pts = [], node = new Map();
    const at = i => { i = key(i); let v = node.get(i); if (v === undefined) { v = pts.length; node.set(i, v); const o = i * 3; pts.push([T[o], T[o + 1], T[o + 2], B[o], B[o + 1], B[o + 2], NT[o], NT[o + 1], NT[o + 2], NB[o], NB[o + 1], NB[o + 2]]); } return v; };
    const cross = (i, j) => { i = key(i); j = key(j); const a = Math.min(i, j), b = Math.max(i, j), K = a * 1048576 + b; let v = cut.get(K); if (v === undefined) { const t = clamp(S[a] / (S[a] - S[b]), .02, .98), p = [], u = a * 3, w = b * 3; for (const A of [T, B, NT, NB]) for (let q = 0; q < 3; q++) p.push(A[u + q] + (A[w + q] - A[u + q]) * t); if (mep) p[2] = mep[a] + (mep[b] - mep[a]) * t; v = pts.length; cut.set(K, v); pts.push(p); } return v; };
    const F = [], add = (a, b, c) => { if (a !== b && b !== c && c !== a) F.push(a, b, c); };
    for (let q = 0; q < tri.length; q += 3) {
      const a = tri[q], b = tri[q + 1], c = tri[q + 2]; if (!S) { add(at(a), at(b), at(c)); continue; }
      const V = [a, b, c], I = V.map(i => S[key(i)] > 0), m = I[0] + I[1] + I[2]; if (!m) continue; if (m === 3) { add(at(a), at(b), at(c)); continue; }
      const L = []; for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; if (I[i]) L.push(at(V[i])); if (I[i] !== I[j]) L.push(cross(V[i], V[j])); } for (let i = 1; i + 1 < L.length; i++) add(L[0], L[i], L[i + 1]);
    }
    const one = v => { const p = pts[v]; return Math.abs(p[0] - p[3]) + Math.abs(p[1] - p[4]) + Math.abs(p[2] - p[5]) < 1e-5; };
    const tv = v => { let i = top.get(v); if (i === undefined) { const p = pts[v]; i = put(p, [p[6], p[7], p[8]]); top.set(v, i); } return i; };
    const bv = v => { let i = bot.get(v); if (i === undefined) { const p = pts[v]; i = put(one(v) ? p : [p[3], p[4], p[5]], [p[9], p[10], p[11]]); bot.set(v, i); } return i; };
    const E = new Map(); const ek = (a, b) => a * 4194304 + b;
    for (let q = 0; q < F.length; q += 3) { const a = F[q], b = F[q + 1], c = F[q + 2]; if (one(a) && one(b) && one(c)) continue; /* hai mặt trùng khít: không có ruột thì bỏ */ idx.push(tv(a), tv(b), tv(c)); idx.push(bv(a), bv(c), bv(b)); E.set(ek(a, b), 1); E.set(ek(b, c), 1); E.set(ek(c, a), 1); }
    for (const e of E.keys()) { const b = e % 4194304, a = (e - b) / 4194304; if (E.has(ek(b, a))) continue; const p = pts[a], q = pts[b], oa = one(a), ob = one(b); if (oa && ob) continue; // vách nối hai mặt
      const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], d = oa ? [q[0] - q[3], q[1] - q[4], q[2] - q[5]] : [p[0] - p[3], p[1] - p[4], p[2] - p[5]], w = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], l = Math.hypot(w[0], w[1], w[2]) || 1, m = [-w[0] / l, -w[1] / l, -w[2] / l];
      const A = put(p, m), C = put(q, m), a2 = oa ? A : put([p[3], p[4], p[5]], m), b2 = ob ? C : put([q[3], q[4], q[5]], m); if (!oa) idx.push(A, a2, C); if (!ob) idx.push(C, a2, b2); }
    return { pos: Float32Array.from(pos), nor: Float32Array.from(nor), idx: Uint32Array.from(idx) };
  }

  // Pháp tuyến của một mặt lưới (n × n) bằng sai phân; flip = -1 cho mặt dưới
  function normals(P, n, flip) {
    const N = new Float32Array(P.length); let lx = 0, ly = 0, lz = 1;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const o = (j * n + i) * 3, a = (j * n + Math.max(0, i - 1)) * 3, b = (j * n + Math.min(n - 1, i + 1)) * 3, c = (Math.max(0, j - 1) * n + i) * 3, d = (Math.min(n - 1, j + 1) * n + i) * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[d] - P[c], vy = P[d + 1] - P[c + 1], vz = P[d + 2] - P[c + 2];
      let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z);
      if (l < 1e-9) { x = lx; y = ly; z = lz; } else { x *= flip / l; y *= flip / l; z *= flip / l; lx = x; ly = y; lz = z; }
      N[o] = x; N[o + 1] = y; N[o + 2] = z;
    }
    return N;
  }

  // ---------- Khối tròn xoay (hoặc uốn múi) từ biên dạng kín [r, z] đi ngược chiều kim đồng hồ trong mặt (r, z) ----------
  function revolve(P, seg, lobe) { // lobe(theta, r, z) -> r mới
    const pos = [], nor = [], idx = [], m = P.length, sharp = [];
    const dir = P.map((p, i) => { const q = P[(i + 1) % m], x = q[0] - p[0], z = q[1] - p[1], l = Math.hypot(x, z) || 1; return [z / l, -x / l]; }); // pháp tuyến ngoài của từng cạnh
    for (let i = 0; i < m; i++) { const a = dir[(i + m - 1) % m], b = dir[i]; sharp.push(a[0] * b[0] + a[1] * b[1] < .82); }
    const ring = (p, q) => { const o = pos.length / 3; for (let s = 0; s < seg; s++) { const t = s / seg * TAU, c = Math.cos(t), d = Math.sin(t), r = lobe && p[0] > 1e-6 ? lobe(t, p[0], p[1]) : p[0]; pos.push(r * c, r * d, p[1]); nor.push(q[0] * c, q[0] * d, q[1]); } return o; };
    const L = [], R = []; for (let i = 0; i < m; i++) { const a = dir[(i + m - 1) % m], b = dir[i]; if (sharp[i]) { L[i] = ring(P[i], a); R[i] = ring(P[i], b); } else { const x = a[0] + b[0], z = a[1] + b[1], l = Math.hypot(x, z) || 1; L[i] = R[i] = ring(P[i], [x / l, z / l]); } }
    for (let i = 0; i < m; i++) { const j = (i + 1) % m, a = R[i], b = L[j], za = P[i][0] < 1e-6, zb = P[j][0] < 1e-6; if (za && zb) continue; for (let s = 0; s < seg; s++) { const t = (s + 1) % seg; if (!za) idx.push(a + s, a + t, b + (zb ? 0 : t)); if (!zb) idx.push(a + (za ? 0 : s), b + t, b + s); } }
    return { pos: Float32Array.from(pos), nor: Float32Array.from(nor), idx: Uint32Array.from(idx) };
  }

  // ---------- Tiện ích khối ----------
  function turn(m, a, dz, dx, dy) { const c = Math.cos(a), s = Math.sin(a), p = new Float32Array(m.pos.length), q = m.nor ? new Float32Array(m.nor.length) : null; for (let i = 0; i < p.length; i += 3) { const x = m.pos[i], y = m.pos[i + 1]; p[i] = x * c - y * s + (dx || 0); p[i + 1] = x * s + y * c + (dy || 0); p[i + 2] = m.pos[i + 2] + (dz || 0); if (q) { const u = m.nor[i], v = m.nor[i + 1]; q[i] = u * c - v * s; q[i + 1] = u * s + v * c; q[i + 2] = m.nor[i + 2]; } } return { pos: p, nor: q, idx: m.idx }; }
  function join(ms) { let v = 0, f = 0; for (const m of ms) { v += m.pos.length; f += m.idx.length; } const pos = new Float32Array(v), nor = new Float32Array(v), idx = new Uint32Array(f); v = f = 0; for (const m of ms) { pos.set(m.pos, v); if (m.nor) nor.set(m.nor, v); const o = v / 3; for (let i = 0; i < m.idx.length; i++) idx[f + i] = m.idx[i] + o; v += m.pos.length; f += m.idx.length; } return { pos, nor, idx }; }
  function volume(m) { const p = m.pos, f = m.idx; let v = 0; for (let i = 0; i < f.length; i += 3) { const a = f[i] * 3, b = f[i + 1] * 3, c = f[i + 2] * 3; v += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) - p[a + 1] * (p[b] * p[c + 2] - p[b + 2] * p[c]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]); } return v / 6; }
  function bounds(ms) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const m of ms) for (let i = 0; i < m.pos.length; i++) { const k = i % 3, v = m.pos[i]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; } return { lo, hi }; }
  function weld(m) { // gộp đỉnh trùng tọa độ, bỏ tam giác suy biến
    const p = m.pos, n = p.length / 3, id = new Uint32Array(n), out = [], size = 1 << Math.ceil(Math.log2(n * 2 + 2)), tab = new Int32Array(size).fill(-1), b = new Int32Array(p.buffer, p.byteOffset, p.length);
    for (let i = 0; i < n; i++) { const x = b[i * 3] === -2147483648 ? 0 : b[i * 3], y = b[i * 3 + 1] === -2147483648 ? 0 : b[i * 3 + 1], z = b[i * 3 + 2] === -2147483648 ? 0 : b[i * 3 + 2]; let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) >>> 0; h = (h ^ (h >>> 15)) & (size - 1); for (;;) { const j = tab[h]; if (j < 0) { tab[h] = out.length / 3; id[i] = out.length / 3; out.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); break; } if (out[j * 3] === p[i * 3] && out[j * 3 + 1] === p[i * 3 + 1] && out[j * 3 + 2] === p[i * 3 + 2]) { id[i] = j; break; } h = (h + 1) & (size - 1); } }
    const f = []; for (let i = 0; i < m.idx.length; i += 3) { const a = id[m.idx[i]], c = id[m.idx[i + 1]], d = id[m.idx[i + 2]]; if (a !== c && c !== d && d !== a) f.push(a, c, d); } return { pos: Float32Array.from(out), idx: Uint32Array.from(f) };
  }
  function open(m) { // số cạnh hở sau khi gộp đỉnh (0 là kín)
    const w = weld(m), n = w.pos.length / 3, E = new Map(); for (let i = 0; i < w.idx.length; i += 3) for (let k = 0; k < 3; k++) { const a = w.idx[i + k], b = w.idx[i + (k + 1) % 3], s = a < b ? 1 : -1, K = Math.min(a, b) * n + Math.max(a, b); E.set(K, (E.get(K) || 0) + s); } let bad = 0; for (const v of E.values()) if (v) bad++; return bad; }

  // ---------- Bản đồ độ cao ----------
  class Map2 { // lưới vuông phủ [-R, R]²
    constructor(R, cell) { this.g = cell; this.n = Math.ceil(2 * R / cell) + 3; this.o = -(this.n - 1) / 2 * cell; this.R = R; }
    make(v) { return new Float32Array(this.n * this.n).fill(v); }
    // quét tam giác vào bản đồ: up = true lấy cao nhất, false lấy thấp nhất. c, s: xoay quanh trục đứng, dz: nâng
    scan(A, P, idx, up, c, s, dz) {
      const { n, o, g } = this; dz = dz || 0; if (c === undefined) { c = 1; s = 0; }
      for (let i = 0; i < idx.length; i += 3) {
        const a = idx[i] * 3, b = idx[i + 1] * 3, d = idx[i + 2] * 3, ax = (P[a] * c - P[a + 1] * s - o) / g, ay = (P[a] * s + P[a + 1] * c - o) / g, bx = (P[b] * c - P[b + 1] * s - o) / g, by = (P[b] * s + P[b + 1] * c - o) / g, cx = (P[d] * c - P[d + 1] * s - o) / g, cy = (P[d] * s + P[d + 1] * c - o) / g, D = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (Math.abs(D) < 1e-9) continue;
        const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 1e-4)), x1 = Math.min(n - 1, Math.floor(Math.max(ax, bx, cx) + 1e-4)), y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 1e-4)), y1 = Math.min(n - 1, Math.floor(Math.max(ay, by, cy) + 1e-4)), za = P[a + 2] + dz, zb = P[b + 2] + dz, zc = P[d + 2] + dz;
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const u = ((x - ax) * (cy - ay) - (y - ay) * (cx - ax)) / D, v = ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / D; if (u < -.001 || v < -.001 || u + v > 1.001) continue; const z = za + u * (zb - za) + v * (zc - za), q = y * n + x; if (up ? z > A[q] : z < A[q]) A[q] = z; }
      }
      return A;
    }
    at(A, x, y, skip) { // nội suy song tuyến, bỏ qua ô có giá trị skip
      const { n, o, g } = this, u = clamp((x - o) / g, 0, n - 1.001), v = clamp((y - o) / g, 0, n - 1.001), i = u | 0, j = v | 0, p = u - i, q = v - j; let s = 0, w = 0;
      for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) { const z = A[(j + b) * n + i + a]; if (z === skip) continue; const k = (a ? p : 1 - p) * (b ? q : 1 - q); s += z * k; w += k; } return w > 1e-6 ? s / w : skip; }
  }
  const NONE = 1e9;

  // Tự đắp đáy: B là mặt dưới đang có (NONE: không có gì), trả về mặt dưới mới, dốc ít nhất tan so với phương ngang, tính từ mép ngoài đi vào.
  function underfill(M, B, tan) {
    const { n, g } = M, N = n * n, F = new Float32Array(N).fill(-NONE), src = new Int32Array(N).fill(-1), done = new Uint8Array(N), heap = [], step = [1, -1, n, -n, n + 1, n - 1, -n + 1, -n - 1];
    const push = i => { heap.push(i); let c = heap.length - 1; while (c > 0) { const p = (c - 1) >> 1; if (F[heap[p]] >= F[heap[c]]) break; const t = heap[p]; heap[p] = heap[c]; heap[c] = t; c = p; } };
    const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let c = 0; for (;;) { let k = c * 2 + 1; if (k >= heap.length) break; if (k + 1 < heap.length && F[heap[k + 1]] > F[heap[k]]) k++; if (F[heap[c]] >= F[heap[k]]) break; const t = heap[c]; heap[c] = heap[k]; heap[k] = t; c = k; } } return r; };
    for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) { const i = y * n + x; if (B[i] >= NONE) continue; if (B[i - 1] >= NONE || B[i + 1] >= NONE || B[i - n] >= NONE || B[i + n] >= NONE) { F[i] = B[i]; src[i] = i; push(i); } }
    while (heap.length) { const i = pop(); if (done[i]) continue; done[i] = 1; const s = src[i], sx = s % n, sy = (s / n) | 0, fs = F[s];
      for (const d of step) { const j = i + d; if (j < 0 || j >= N || done[j] || B[j] >= NONE) continue; const c = fs - tan * g * Math.hypot(j % n - sx, ((j / n) | 0) - sy); if (c < B[j]) { if (c > F[j]) { F[j] = c; src[j] = s; push(j); } } else if (F[j] < B[j]) { F[j] = B[j]; src[j] = j; push(j); } } }
    for (let i = 0; i < N; i++) if (B[i] >= NONE) F[i] = NONE; else if (F[i] < -NONE / 2) F[i] = B[i]; return F;
  }

  // Tìm các mũi treo (cực tiểu cục bộ không chạm nền) của mặt úp F và xử lý theo thứ tự nhẹ tới nặng:
  // 1) phần đắp lố thì vát lên, tựa vào chỗ đã được đỡ gần nhất; 2) mũi nông thì là phẳng; 3) mũi sâu thì dựng một chân nhỏ loe từ nền lên.
  function legs(M, F, B, G, tan, o) { // B: mặt úp thật của cánh, G: nền bên dưới (đã gồm mặt bàn), o: { nong, chan }
    const { n, g } = M, N = n * n, near = [1, -1, n, -n, n + 1, n - 1, -n + 1, -n - 1], pits = () => {
      const idx = []; for (let i = 0; i < N; i++) if (F[i] < NONE) idx.push(i); idx.sort((a, b) => F[a] - F[b]);
      const up = new Int32Array(N).fill(-1), held = new Uint8Array(N), mem = new Map(), out = [], find = i => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; };
      for (const i of idx) { const c = []; for (const d of near) { const j = i + d; if (j < 0 || j >= N || up[j] < 0) continue; const r = find(j); if (c.indexOf(r) < 0) c.push(r); }
        const z = F[i], on = z <= G[i] + .12 || o.held && o.held[i]; if (!c.length) { up[i] = i; held[i] = on ? 1 : 0; mem.set(i, [i]); continue; }
        let k = c[0]; for (const r of c) if (held[r] > held[k] || (held[r] === held[k] && F[r] < F[k])) k = r;
        for (const r of c) { if (r === k) continue; if (!held[r] && z - F[r] > .02) out.push({ i: r, z: F[r], cao: z - F[r], yen: i, zy: z, mem: mem.get(r).slice() }); const a = mem.get(k), b = mem.get(r); if (a.length < b.length) { for (const m of a) b.push(m); mem.set(k, b); } else for (const m of b) a.push(m); mem.delete(r); up[r] = k; }
        up[i] = k; mem.get(k).push(i); if (on) held[k] = 1; }
      for (const k of mem.keys()) if (!held[k]) out.push({ i: k, z: F[k], cao: 99, mem: [] }); return out; };
    for (let pass = 0; pass < 4 && !o.chiChan; pass++) { const L = pits(); let did = 0; for (const p of L) { if (p.cao > 90) continue; const sx = p.yen % n, sy = (p.yen / n) | 0, seen = new Set(p.mem), st = p.mem.slice(); while (st.length) { const m = st.pop(), u = p.zy + tan * Math.max(0, Math.hypot(m % n - sx, ((m / n) | 0) - sy) - 1.5) * g; if (F[m] >= u || F[m] >= B[m] - .02) continue; const v = Math.min(B[m], u); if (v - F[m] > .02) did++; F[m] = v; for (const d of near) { const j = m + d; if (j >= 0 && j < N && F[j] < NONE && !seen.has(j) && F[j] >= p.zy - .001) { seen.add(j); st.push(j); } } } } if (!did) break; }
    const out = []; if (o.chiVat) return out; for (const l of pits()) { if (l.cao <= o.nong) { for (const m of l.mem) if (F[m] < l.zy) F[m] = l.zy; continue; } const x0 = l.i % n, y0 = (l.i / n) | 0, z0 = Math.max(G[l.i], -NONE / 2); if (o.cao && l.z - z0 > o.cao) continue; out.push(l); const r = Math.ceil((o.chan + (l.z - z0) / tan + 1) / g); for (let y = Math.max(0, y0 - r); y <= Math.min(n - 1, y0 + r); y++) for (let x = Math.max(0, x0 - r); x <= Math.min(n - 1, x0 + r); x++) { const j = y * n + x; if (F[j] >= NONE) continue; const d = Math.hypot(x - x0, y - y0) * g, z = z0 + Math.max(0, d - o.chan) * tan; if (z < F[j]) F[j] = z; } }
    return out;
  }

  // Tự đắp đáy theo đường dồn lực: đo khoảng cách đi trong lòng hình về chỗ đang được đỡ, rồi hạ mặt úp dần theo đường đó,
  // mỗi mm đi vào phải thấp hơn ít nhất tan mm. B: mặt úp đang có (NONE: trống), S: [{ lo, hi }] mặt dưới và mặt trên của từng khối đã dựng (NONE, -NONE: chưa có gì), bed: mặt bàn.
  // Trả về { F: mặt úp mới, G: nền bên dưới từng ô, held: chỗ đang tựa, fine: đắp tới nơi hay không }.
  function drain(M, B, S, bed, tan, most) {
    const { n, g } = M, N = n * n, K = S.length, F = new Float32Array(N), G = new Float32Array(N).fill(bed), U = B.slice(), D = new Float32Array(N), ok = new Uint8Array(N), kind = new Uint8Array(N), cut = new Uint8Array(N), hold = new Float32Array(N).fill(-NONE), near = [1, -1, n, -n, n + 1, n - 1, -n + 1, -n - 1], heap = new Int32Array(N * 5), val = new Float32Array(N * 5), order = new Int32Array(N); let L = 0, on = 0, D0 = null, fine = true;
    const push = (i, v) => { let c = L++; while (c > 0) { const p = (c - 1) >> 1; if (val[p] <= v) break; heap[c] = heap[p]; val[c] = val[p]; c = p; } heap[c] = i; val[c] = v; };
    const pop = () => { const r = heap[0]; L--; if (L) { const a = heap[L], v = val[L]; let c = 0; for (;;) { let k = c * 2 + 1; if (k >= L) break; if (k + 1 < L && val[k + 1] < val[k]) k++; if (val[k] >= v) break; heap[c] = heap[k]; val[c] = val[k]; c = k; } heap[c] = a; val[c] = v; } return r; };
    // đáy của khối đặc chứa độ cao z tại ô i (NONE: z nằm ngoài mọi khối); các khối chồng lên nhau thì tính liền
    const root = (i, z) => { let v = NONE; for (let k = 0; k < K; k++) if (S[k].lo[i] <= z && S[k].hi[i] >= z && S[k].lo[i] < v) v = S[k].lo[i]; if (v < NONE) for (let r = 0; r < K; r++) { let did = false; for (let k = 0; k < K; k++) if (S[k].lo[i] < v - .01 && S[k].hi[i] >= v - .06) { v = S[k].lo[i]; did = true; } if (!did) break; } return v; };
    const below = (i, z) => { let v = bed; for (let k = 0; k < K; k++) if (S[k].hi[i] <= z && S[k].hi[i] > v) v = S[k].hi[i]; return v; };
    // chỗ tựa: 1 chạm nền; 2 nằm trong hoặc áp sát khối đã dựng, chỉ tính khi không tụt xuống dưới đáy của khối đó (hold)
    for (let i = n; i < N - n; i++) { if (B[i] >= NONE) continue; const b = B[i], v = root(i, b + .04); G[i] = below(i, b + .05); if (b <= G[i] + .12) { kind[i] = 1; hold[i] = G[i] > bed + .01 ? root(i, G[i] - .02) : bed; if (hold[i] >= NONE) hold[i] = G[i]; } else if (v < NONE) { kind[i] = v <= bed + .12 ? 1 : 2; hold[i] = v; } else { let h = NONE; for (const d of near) { const w = root(i + d, b - .2); if (w < h) h = w; } if (h < NONE) { kind[i] = 2; hold[i] = h; } } }
    let pass = 0; for (; pass < (most || 16); pass++) {
      D.fill(1e9); ok.fill(0); L = 0; on = 0; for (let i = 0; i < N; i++) if (kind[i]) { D[i] = 0; push(i, 0); }
      while (L) { const i = pop(); if (ok[i]) continue; ok[i] = 1; order[on++] = i; for (let q = 0; q < 4; q++) { const j = i + near[q]; if (j < n || j >= N - n || ok[j] || U[j] >= NONE) continue; const a = Math.min(ok[j - 1] ? D[j - 1] : 1e9, ok[j + 1] ? D[j + 1] : 1e9), b = Math.min(ok[j - n] ? D[j - n] : 1e9, ok[j + n] ? D[j + n] : 1e9), u = Math.abs(a - b) >= 1 ? Math.min(a, b) + 1 : (a + b + Math.sqrt(2 - (a - b) * (a - b))) / 2; if (u < D[j]) { D[j] = u; push(j, u); } } }
      for (let i = 0; i < N; i++) F[i] = U[i] < NONE && U[i] < G[i] ? G[i] : U[i];
      for (let q = on - 1; q >= 0; q--) { const p = order[q], d = D[p]; if (!d) continue; const dl = ok[p - 1] ? D[p - 1] : 1e9, dr = ok[p + 1] ? D[p + 1] : 1e9, du = ok[p - n] ? D[p - n] : 1e9, dd = ok[p + n] ? D[p + n] : 1e9;
        let gx = dl < 1e8 && dr < 1e8 ? (dr - dl) / 2 : dr < 1e8 ? dr - d : dl < 1e8 ? d - dl : 0, gy = du < 1e8 && dd < 1e8 ? (dd - du) / 2 : dd < 1e8 ? dd - d : du < 1e8 ? d - du : 0; const l = Math.hypot(gx, gy); if (l < .05) continue; gx /= l; gy /= l;
        const X = p % n + gx * 1.2, Y = ((p / n) | 0) + gy * 1.2, i = Math.floor(X), j = Math.floor(Y), fx = X - i, fy = Y - j; let s = 0, w = 0; for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) { const c = (j + b) * n + i + a; if (c < 0 || c >= N || !ok[c] || D[c] <= d + .1) continue; const k = (a ? fx : 1 - fx) * (b ? fy : 1 - fy); s += k * (F[c] - tan * g * (D[c] - d)); w += k; }
        if (w > .2) { const v = Math.max(G[p], s / w); if (v < F[p]) F[p] = v; } }
      if (!D0) D0 = D.slice(); else { let miss = 0; for (let i = n; i < N - n; i++) if (B[i] < NONE && F[i] < -.6 && F[i] > G[i] + .12 && (!ok[i] || D[i] > D0[i] + 18 / g) && ++miss > 9) break; if (miss > 9) { fine = false; break; } } // tụt xuống dưới đáy hoa mà phải vòng quá xa mới gặp chỗ tựa: góc này không đắp nổi
      let gone = 0; for (let i = n; i < N - n; i++) { if (U[i] >= NONE) continue; const rest = !kind[i] && G[i] > bed + .01 && F[i] <= G[i] + .12; if (!kind[i] && !rest) continue; const h = rest ? root(i, G[i] - .02) : hold[i]; if (h <= bed + .12 || h >= NONE) continue; let bad = false; for (const d of near) { const j = i + d; if (ok[j] && !kind[j] && F[j] < h - .15 && F[j] > G[j] + .12) { bad = true; break; } }
        if (bad) { hold[i] = h; gone++; cut[i] = kind[i] === 2 ? 2 : 1; } }
      if (!gone) break; for (let i = n; i < N - n; i++) if (cut[i]) { const v = cut[i] === 2 ? root(i, Math.min(U[i], B[i]) + .04) : hold[i]; cut[i] = 0; kind[i] = 0; if (v < U[i]) { U[i] = v; G[i] = below(i, v - .02); if (v <= G[i] + .12) { kind[i] = 1; hold[i] = G[i] > bed + .01 ? root(i, G[i] - .02) : bed; } } } // chỗ tựa hụt: đi tiếp vào trong, dưới bụng khối đã dựng
    }
    // chỗ tựa sát phần đắp: cho phần đắp ăn hẳn vào trong khối đã dựng, khỏi hở khe
    for (let r = 0; r < 2; r++) { const E = F.slice(); for (let i = n; i < N - n; i++) { if (!kind[i] || hold[i] < -NONE / 2) continue; let v = F[i]; for (const d of near) { const j = i + d; if (F[j] < NONE && F[j] < v && (r || !kind[j])) v = F[j]; } if (v < F[i] - .05) E[i] = Math.max(hold[i], v); } F.set(E); }
    return { F, G, held: kind, fine, pass: pass + 1 };
  }

  // Tên bản vẽ đi theo chữ trên mẫu cho tới khi người dùng tự đặt tên. d.tenTheo: mã mẫu gốc, chuỗi rỗng là tên tự đặt.
  // chu(d): chữ chính trên mẫu; ghep(mẫu, chữ): tên khi chữ đã khác mẫu gốc
  function datTen(d, BO, chu, ghep) { const b = BO.find(x => x.id === d.tenTheo); if (!b) { d.tenTheo = ''; return d; } const c = chu(d); d.ten = (c === chu(b.d) ? b.d.ten : ghep(b, c)).slice(0, 60); return d; }
  const tenTheoCu = (d, o, BO) => typeof d.tenTheo === 'string' ? d.tenTheo : (BO.find(b => b.d.ten === o.ten) || { id: '' }).id; // bản lưu trước đây chưa có tenTheo

  return { datTen, tenTheoCu, TAU, RAD, clamp, mix, smooth, rng, plan, adapt, slab, normals, revolve, turn, join, volume, bounds, weld, open, Map2, NONE, underfill, legs, drain };
})();
if (typeof module !== 'undefined') module.exports = Hinh;
