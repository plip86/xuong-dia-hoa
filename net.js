// Bộ chữ vẽ tay, chữ theo phông và hoa văn mai, mây, đồng tiền.
// Tọa độ chuẩn: bán kính mặt = 1, x sang phải, y lên trên. S > 0 là nằm trong nét, H là độ cao.
var Net = (() => {
  const TAU = Math.PI * 2, clamp = (x, a, b) => x < a ? a : x > b ? b : x, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  class Field {
    constructor(n) { this.n = n; this.k = n / 2.36; this.S = new Float32Array(n * n).fill(-1); this.H = new Float32Array(n * n); } // S > 0: nằm trong hình (đơn vị chuẩn)
    each(x0, y0, x1, y1, f) { const { n, k } = this, a = Math.max(0, Math.floor(n / 2 + x0 * k) - 1), b = Math.min(n - 1, Math.ceil(n / 2 + x1 * k) + 1), c = Math.max(0, Math.floor(n / 2 - y1 * k) - 1), d = Math.min(n - 1, Math.ceil(n / 2 - y0 * k) + 1); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) f((i - n / 2) / k, (n / 2 - j) / k, j * n + i); }
    put(i, s, h) { if (s > this.S[i]) this.S[i] = s; if (s > 0 && h > this.H[i]) this.H[i] = h; }
    at(x, y) { const { n, k } = this, u = clamp(n / 2 + x * k, 0, n - 1.001), v = clamp(n / 2 - y * k, 0, n - 1.001), i = u | 0, j = v | 0, p = u - i, q = v - j, H = this.H, o = j * n + i; return (H[o] * (1 - p) + H[o + 1] * p) * (1 - q) + (H[o + n] * (1 - p) + H[o + n + 1] * p) * q; }
  }
  // đường cong mượt qua các điểm [x, y, nửa bề rộng]
  const curve = (P, m = 14) => { const out = []; for (let i = 0; i + 1 < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let j = 0; j < m; j++) { const t = j / m, t2 = t * t, t3 = t2 * t; out.push(b.map((_, q) => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3))); } } out.push(P[P.length - 1]); return out.map(p => [p[0], p[1], Math.max(.002, p[2])]); };
  // bớt điểm sát nhau hơn mức nét bút phân biệt được: hình không đổi, vẽ nhanh hơn nhiều
  const thua = P => { if (P.length < 4) return P; const Q = [P[0]]; for (let i = 1; i < P.length - 1; i++) { const l = Q[Q.length - 1], p = P[i]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > .2 * Math.min(p[2], l[2]) || Math.abs(p[2] - l[2]) > .12 * l[2]) Q.push(p); } Q.push(P[P.length - 1]); return Q; };
  let nhap = { n: 0 }, lan = 0; const giay = n => { if (nhap.n !== n) nhap = { n, S: new Float32Array(n), Z: new Float32Array(n), M: new Uint32Array(n) }; lan++; return nhap; };
  function tube(F, P, h, o = {}) { // nét tròn đậm nhạt: cao theo bề rộng, lưng tròn; lift: nâng dần theo chiều dài
    P = thua(P); const lim = P.reduce((m, p) => Math.max(m, p[2]), 0), full = o.full || lim, { S, Z, M } = giay(F.S.length), id = lan, L0 = [];
    for (let i = 0; i + 1 < P.length; i++) { const [ax, ay, ar] = P[i], [bx, by, br] = P[i + 1], r = Math.max(ar, br) + .02, dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1e-9;
      F.each(Math.min(ax, bx) - r, Math.min(ay, by) - r, Math.max(ax, bx) + r, Math.max(ay, by) + r, (x, y, q) => { const t = clamp(((x - ax) * dx + (y - ay) * dy) / L, 0, 1), w = ar + (br - ar) * t, d = Math.hypot(x - ax - dx * t, y - ay - dy * t), s = w - d; if (s < -.02) return; const u = clamp(d / w, 0, 1), top = h * (o.flat ? 1 : .42 + .58 * Math.min(1, w / full)), z = s > 0 ? top * (o.box ? smooth(0, .3, 1 - u) * .35 + .65 : .3 + .7 * Math.pow(Math.max(0, 1 - Math.pow(u, 2.4)), .5)) : 0; if (M[q] !== id) { M[q] = id; S[q] = s; Z[q] = z; L0.push(q); } else { if (s > S[q]) S[q] = s; if (z > Z[q]) Z[q] = z; } }); }
    for (const q of L0) F.put(q, S[q], Z[q] + (o.up || 0));
  }
  const ball = (F, x0, y0, a, b, rot, h) => { const c = Math.cos(rot), s = Math.sin(rot), r = Math.max(a, b); F.each(x0 - r, y0 - r, x0 + r, y0 + r, (x, y, q) => { const u = ((x - x0) * c + (y - y0) * s) / a, v = (-(x - x0) * s + (y - y0) * c) / b, d = Math.hypot(u, v); F.put(q, (1 - d) * Math.min(a, b), h * (.3 + .7 * Math.sqrt(Math.max(0, 1 - d * d)))); }); };
  function flower(F, x0, y0, R, rot, h, n = 5) { // cánh lõm, viền nổi, gân, nhị
    const pr = R * (n === 5 ? .395 : .27), pc = R - pr;
    F.each(x0 - R * 1.05, y0 - R * 1.05, x0 + R * 1.05, y0 + R * 1.05, (x, y, q) => {
      const dx = x - x0, dy = y - y0, d = Math.hypot(dx, dy); if (d > R * 1.06) return; const a = Math.atan2(dy, dx) - rot, k = Math.round(a / TAU * n), b = a - k * TAU / n, u = d * Math.cos(b), v = d * Math.sin(b); // u dọc cánh, v ngang cánh
      const wide = pr * (n === 5 ? 1.0 : .92), e = Math.hypot((u - pc) / pr, v / wide), root = Math.hypot(u - pc, v) , notch = .10 * Math.exp(-Math.pow(v / (pr * .22), 2)) * smooth(.8, 1, u / R), seam = u < pc ? (u * Math.tan(Math.PI / n) * .8 - Math.abs(v)) : (1 - e) * pr, s = Math.max(Math.min((1 - e - notch) * pr, u > 0 ? u * Math.tan(Math.PI / n) - Math.abs(v) - R * .006 : -1), Math.min(seam, pc - u + pr * .3)); let z = 0;
      if (s > 0) { const t = clamp(s / (pr * .95), 0, 1), rim = Math.exp(-Math.pow((t - .17) / .15, 2)), bowl = .5 + .16 * u / R, vein = .05 * Math.cos(v / pr * 11) * smooth(.25, .55, t) * smooth(R * .28, R * .5, u) + .07 * Math.exp(-Math.pow(v / (pr * .07), 2)) * smooth(R * .2, R * .4, u) * (1 - smooth(R * .75, R * .95, u)); z = h * (smooth(0, .1, t) * (.35 + .3 * bowl + vein) + .42 * rim); }
      const c = d / (R * .17); if (c < 1.35) z = Math.max(z, h * (.62 + .5 * Math.sqrt(Math.max(0, 1 - c * c / 1.82)))); // nhụy
      F.put(q, Math.max(s, R * .17 - d), z);
    });
    if (R > .06) for (let i = 0; i < n * 2; i++) { const a = rot + (i + .5) / (n * 2) * TAU, r0 = R * .16, r1 = R * (i % 2 ? .36 : .42); tube(F, [[x0 + r0 * Math.cos(a), y0 + r0 * Math.sin(a), R * .014], [x0 + r1 * Math.cos(a), y0 + r1 * Math.sin(a), R * .014]], h * .92, { flat: 1 }); ball(F, x0 + r1 * Math.cos(a), y0 + r1 * Math.sin(a), R * .042, R * .042, 0, h * 1.04); }
  }
  function twig(F, P, buds, h) { tube(F, curve(P.map(([x, y], i) => [x, y, .0115 - .003 * i / P.length])), h * .62, { flat: 1 }); for (const [x, y, fx, fy, r = .027] of buds) { const a = Math.atan2(y - fy, x - fx); tube(F, curve([[fx, fy, .008], [(x + fx) / 2 + (y - fy) * .12, (y + fy) / 2 - (x - fx) * .12, .0075], [x, y, .008]]), h * .55, { flat: 1 }); ball(F, x + Math.cos(a) * r * .5, y + Math.sin(a) * r * .5, r * 1.12, r * .82, a, h * .95); for (const s of [-1, 1]) ball(F, x + Math.cos(a + s * 1.1) * r * .3, y + Math.sin(a + s * 1.1) * r * .3, r * .62, r * .3, a + s * .5, h * .72); } }
  function coin(F, x0, y0, R, h) { F.each(x0 - R, y0 - R, x0 + R, y0 + R, (x, y, q) => { const u = x - x0, v = y - y0, d = Math.hypot(u, v), sq = Math.max(Math.abs(u), Math.abs(v)), hole = sq - R * .2, s = Math.min(R - d, hole); if (s < -.02) return; const g = (c, w) => Math.exp(-Math.pow(c / w, 2)); F.put(q, s, h * (.5 + .5 * g(d - R * .84, R * .12) + .5 * g(sq - R * .3, R * .085))); }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; ball(F, x0 + R * .56 * Math.cos(a), y0 + R * .56 * Math.sin(a), R * .1, R * .1, 0, h * .85); } }
  function cloud(F, x0, y0, w, rot, h, flip = 1) { // mây: các múi tròn phồng có xoáy, hai đuôi nhọn
    const c = Math.cos(rot), s = Math.sin(rot), T = (u, v) => [x0 + (u * c * flip - v * s) * w, y0 + (u * s * flip + v * c) * w];
    const part = (P, hh, o) => tube(F, curve(P.map(([u, v, r]) => [...T(u, v), r * w])), hh, o);
    part([[-.5, -.02, .006], [-.38, -.07, .03], [-.22, -.09, .06], [0, -.1, .075], [.22, -.08, .055], [.38, -.03, .028], [.5, .05, .005]], h * .62, { flat: 1 });
    for (const [u, v, r] of [[-.27, .0, .125], [.26, .01, .12], [-.13, -.11, .115], [.12, -.12, .115], [0, .09, .175], [-.13, .07, .11], [.13, .07, .11]]) { const [x, y] = T(u, v); ball(F, x, y, r * w, r * w, 0, h * .74); }
    const swirl = (u, v, r, d, a0) => part(Array.from({ length: 15 }, (_, i) => { const t = i / 14, a = a0 + d * t * 1.55 * TAU, q = r * (1 - .86 * t); return [u + q * Math.cos(a), v + q * Math.sin(a), .0175 * (1 - .25 * t)]; }), h * 1.02, { flat: 1 });
    swirl(0, .095, .135, -1, Math.PI * 1.15); swirl(-.27, .0, .088, 1, 0); swirl(.26, .01, .084, -1, Math.PI); swirl(-.12, -.12, .068, -1, 2.6); swirl(.12, -.125, .068, 1, .5);
  }
  function rims(F, h) { F.each(-1, -1, 1, 1, (x, y, q) => { const d = Math.hypot(x, y); for (const [c, w, k] of [[.957, .0215, 1.12], [.786, .0165, 1]]) { const s = w - Math.abs(d - c); if (s > -.02) F.put(q, s, s > 0 ? h * k * (.35 + .65 * Math.sqrt(Math.max(0, 1 - Math.pow((d - c) / w, 2)))) : 0); } }); }
  function keys(F, h) { // hồi văn uốn vòng: 8 cung, giữa các cung là bông hoa nhỏ
    const r0 = .824, r1 = .916, w = .0088, line = (a0, da, P) => { const Q = []; P.forEach(([u, v], i) => { const nx = P[i + 1]; const m = nx ? Math.max(1, Math.ceil(Math.abs(nx[0] - u) * 8)) : 1; for (let j = 0; j < m; j++) { const t = j / m, uu = nx ? u + (nx[0] - u) * t : u, vv = nx ? v + (nx[1] - v) * t : v, a = a0 + da * uu, r = r0 + (r1 - r0) * vv; Q.push([r * Math.sin(a), r * Math.cos(a), w]); } }); tube(F, Q, h, { flat: 1, box: 1 }); };
    const big = [[.02, 0], [.02, 1], [.98, 1], [.98, 0], [.25, 0], [.25, .7], [.75, .7], [.75, .32], [.48, .32]], hook = [[0, 1], [.95, 1], [.95, 0], [.36, 0], [.36, .55], [.62, .55]], D = Math.PI / 180;
    for (let k = 0; k < 8; k++) { const c = k * 45 * D, m = (P, s) => P.map(([u, v]) => [s * u, v]); line(c + .55 * D, 8.7 * D, big); line(c - .55 * D, 8.7 * D, m(big, -1)); line(c + 10.3 * D, 7.4 * D, hook.map(([u, v]) => [.95 - u, v])); line(c - 10.3 * D, 7.4 * D, m(hook.map(([u, v]) => [.95 - u, v]), -1)); }
    for (let k = 0; k < 8; k++) { const a = (k + .5) * 45 * D; flower(F, .87 * Math.sin(a), .87 * Math.cos(a), .062, a, h * 1.35, 7); }
  }
  // ---------- Chữ viết tay, số đo lấy theo ảnh mẫu (điểm ảnh) ----------
  const px = P => P.map(([x, y, r]) => [(x - 645) / 607, (643 - y) / 607, r / 607]);
  const HAND = { 'phúc': [
    [[386, 628, 13], [364, 637, 19], [340, 622, 24], [331, 588, 27], [347, 545, 27], [386, 502, 27], [444, 462, 26], [512, 435, 25], [580, 425, 25], [642, 436, 26], [686, 470, 27], [702, 520, 27], [688, 572, 25], [648, 622, 21], [596, 662, 17], [540, 690, 14], [486, 703, 12], [440, 698, 10], [416, 672, 7]],
    [[508, 534, 27], [490, 588, 28], [473, 650, 28], [461, 716, 28], [456, 780, 28], [463, 832, 27], [480, 868, 22], [490, 852, 11], [495, 820, 4]],
    [[548, 706, 9], [582, 676, 11], [618, 636, 13], [641, 594, 14], [640, 558, 15], [620, 546, 18], [598, 572, 21], [579, 622, 23], [567, 682, 23], [562, 742, 22], [568, 794, 19]],
    [[572, 796, 13], [590, 752, 14], [614, 716, 16], [638, 703, 18], [650, 722, 19], [645, 766, 19], [652, 806, 18], [674, 822, 13], [698, 820, 6]],
    [[702, 668, 19], [697, 712, 20], [699, 756, 20], [720, 784, 18], [748, 776, 15], [768, 738, 15], [778, 692, 18]],
    [[780, 664, 19], [771, 712, 20], [768, 756, 19], [786, 782, 14], [812, 780, 8]],
    [[828, 527, 19], [804, 556, 14], [774, 588, 9], [746, 614, 4]],
    [[908, 692, 15], [926, 676, 17], [920, 654, 18], [890, 650, 20], [856, 672, 23], [834, 714, 25], [834, 760, 25], [860, 790, 23], [904, 790, 18], [946, 760, 12], [972, 724, 8], [986, 694, 3]]] };
  const hand = (F, word, h, k, dx, dy) => { for (const S of HAND[word]) tube(F, curve(px(S).map(([x, y, r]) => [x * k + dx, y * k + dy, r * k])), h, { full: 27 / 607 * k }); };
  // Biến đổi khoảng cách bình phương, chính xác, chạy theo từng cột rồi từng hàng
  function edt(w, H, zero) { const out = new Float32Array(w * H), f = new Float32Array(Math.max(w, H)), v = new Int32Array(f.length), z = new Float32Array(f.length + 1); for (let i = 0; i < out.length; i++) out[i] = zero(i) ? 0 : 1e9;
    const run = (n, get, set) => { for (let i = 0; i < n; i++) f[i] = get(i); let p = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20; for (let q = 1; q < n; q++) { let s; do { s = ((f[q] + q * q) - (f[v[p]] + v[p] * v[p])) / (2 * q - 2 * v[p]); } while (s <= z[p] && --p >= 0); p++; v[p] = q; z[p] = s; z[p + 1] = 1e20; } p = 0; for (let q = 0; q < n; q++) { while (z[p + 1] < q) p++; set(q, (q - v[p]) ** 2 + f[v[p]]); } };
    for (let x = 0; x < w; x++) run(H, i => out[i * w + x], (i, s) => { out[i * w + x] = s; }); for (let y = 0; y < H; y++) run(w, i => out[y * w + i], (i, s) => { out[y * w + i] = s; }); return out; }
  const inks = ({ w, h: H, a, k }) => { const step = Math.max(1, Math.round(.016 / k)), P = []; for (let y = 0; y < H; y += step) for (let x = 0; x < w; x += step) if (a[y * w + x] > 127) P.push((x - w / 2) * k, (H / 2 - y) * k); return P; };
  function settle(F, P, most = 1.7, least = .3) { // tìm cỡ to nhất và chỗ đặt để chữ không đè lên hoa, mây, viền
    const { n, S } = F, u = F.k, spots = []; for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) spots.push([i * .02, j * .02]); spots.sort((p, q) => Math.hypot(...p) - Math.hypot(...q));
    for (let z = most; z > least; z -= .03) for (const [x, y] of spots) { let ok = true; for (let i = 0; i < P.length && ok; i += 2) { const X = P[i] * z + x, Y = P[i + 1] * z + y; ok = Math.hypot(X, Y) < .72; if (ok) for (const [p, q] of [[.018, 0], [-.018, 0], [0, .018], [0, -.018]]) { if (S[Math.round(n / 2 - (Y + q) * u) * n + Math.round(n / 2 + (X + p) * u)] > 0) { ok = false; break; } } } if (ok) return { z, x, y }; }
    return { z: .3, x: 0, y: 0 };
  }
  // ---------- Bộ chữ vẽ tay theo nét chữ Phúc ----------
  // Mỗi chữ là vài nhát bút [x, y, nửa bề rộng], y xuống dưới, chân chữ ở y = 0, thân chữ thường cao 122. w: chỗ chữ sau bắt đầu (chữ hoa), c: tâm đặt dấu.
  const bowl = [[74, -104, 14], [48, -124, 18], [14, -108, 22], [-6, -66, 24], [-2, -22, 23], [24, -3, 19], [50, -22, 14], [70, -62, 13], [80, -98, 15]], loop = [[-2, -92, 6], [30, -128, 11], [62, -178, 13], [75, -220, 14], [69, -243, 16], [51, -243, 18], [31, -218, 21], [13, -168, 23], [1, -108, 23], [-4, -48, 22], [1, -2, 19]], arch = [[-4, -4, 11], [14, -56, 13], [38, -102, 16], [58, -115, 18], [70, -92, 19], [66, -42, 19], [74, -9, 17], [92, 2, 13], [116, -8, 6]], cup = [[0, -122, 19], [-5, -78, 20], [-3, -34, 20], [18, -6, 18], [46, -14, 15], [66, -52, 15], [76, -98, 18]], hook = [[78, -126, 19], [69, -78, 20], [66, -34, 19], [84, -8, 14], [112, -12, 7]], ring = [[62, -114, 16], [36, -125, 20], [6, -104, 23], [-8, -62, 25], [0, -20, 24], [30, -2, 20], [62, -20, 20], [80, -62, 20], [72, -102, 18], [44, -124, 14], [24, -112, 9]];
  const rise = [[-50, -34, 9], [-58, -6, 16], [-32, 4, 19], [2, -40, 20], [30, -140, 21], [54, -250, 20], [74, -330, 19]], post = [[-24, -244, 9], [2, -292, 16], [42, -318, 24], [60, -288, 28], [52, -210, 29], [38, -120, 29], [30, -40, 27], [36, 14, 20], [47, 4, 9]];
  const GLYPH = {
    a: { c: 42, s: [bowl, [[84, -124, 19], [75, -78, 20], [71, -32, 19], [89, -8, 14], [116, -12, 7]]] },
    b: { c: 40, s: [[...loop.slice(0, -1), [8, -10, 20], [34, 0, 19], [64, -18, 19], [80, -58, 19], [70, -98, 17], [44, -108, 13], [18, -88, 9]]] },
    c: { c: 42, s: [[[68, -90, 14], [84, -106, 17], [76, -126, 18], [48, -129, 20], [18, -106, 23], [0, -66, 25], [3, -22, 24], [28, 0, 21], [62, -5, 15], [94, -28, 7]]], end: [[[70, -92, 15], [88, -108, 17], [82, -130, 18], [52, -134, 20], [20, -112, 23], [0, -72, 25], [0, -28, 25], [26, 0, 23], [70, 0, 18], [112, -30, 12], [138, -66, 8], [152, -96, 3]]] },
    d: { c: 42, s: [bowl, [[118, -256, 17], [102, -190, 21], [86, -104, 21], [75, -34, 19], [92, -8, 14], [118, -12, 7]]] },
    e: { c: 42, s: [[[8, -54, 9], [44, -62, 12], [74, -84, 15], [74, -114, 16], [46, -128, 19], [16, -106, 23], [0, -64, 25], [6, -20, 24], [34, 0, 20], [70, -8, 14], [102, -36, 6]]] },
    f: { c: 40, s: [[[86, -210, 12], [86, -240, 16], [58, -246, 19], [32, -204, 22], [16, -120, 23], [4, -20, 23], [-8, 60, 20], [-30, 96, 14], [-48, 84, 7]], [[-30, -122, 7], [16, -130, 12], [70, -140, 6]]] },
    g: { c: 42, s: [bowl, [[84, -124, 19], [75, -66, 20], [68, -6, 20], [56, 50, 20], [28, 90, 18], [-8, 94, 14], [-20, 70, 11], [6, 42, 9], [56, 12, 8], [108, -20, 5]]] },
    h: { c: 40, s: [loop, arch] },
    i: { c: 4, s: [[[0, -122, 19], [-7, -76, 20], [-9, -32, 19], [8, -6, 15], [36, -12, 7]]], dot: [[[22, -196, 16], [12, -178, 15], [6, -168, 8]]] },
    j: { c: 4, s: [[[6, -122, 19], [0, -60, 20], [-6, 0, 20], [-18, 54, 19], [-46, 88, 15], [-74, 78, 8]]], dot: [[[22, -196, 16], [12, -178, 15], [6, -168, 8]]] },
    k: { c: 40, s: [loop, [[2, -36, 11], [22, -88, 14], [50, -116, 17], [74, -104, 17], [68, -74, 15], [30, -56, 11]], [[28, -58, 12], [52, -46, 18], [66, -16, 18], [88, 0, 14], [116, -10, 6]]] },
    l: { c: 40, s: [[...loop.slice(0, 9), [-2, -36, 21], [16, -6, 16], [46, -12, 7]]] },
    m: { c: 70, s: [[[0, -122, 18], [-4, -70, 20], [-6, -2, 19]], [[-4, -4, 11], [14, -56, 13], [38, -102, 16], [58, -115, 18], [70, -92, 19], [66, -44, 19], [64, -2, 18]], arch.map(([x, y, r]) => [x + 68, y, r])] },
    n: { c: 36, s: [[[0, -122, 18], [-4, -70, 20], [-6, -2, 19]], arch] },
    o: { c: 38, s: [ring] },
    p: { c: 40, s: [[[4, -126, 17], [-2, -60, 21], [-9, 14, 22], [-14, 70, 20], [-10, 102, 12]], [[-4, -56, 11], [14, -98, 14], [42, -122, 18], [72, -112, 21], [86, -72, 23], [74, -26, 21], [44, -4, 18], [14, -14, 11]]] },
    q: { c: 42, s: [bowl, [[84, -124, 19], [75, -60, 20], [68, 10, 21], [62, 68, 20], [66, 98, 14], [86, 84, 8], [104, 58, 4]]] },
    r: { c: 30, s: [[[0, -120, 18], [-4, -70, 20], [-4, -2, 19]], [[-2, -30, 10], [12, -76, 13], [36, -110, 16], [60, -119, 18], [72, -106, 13]]] },
    s: { c: 34, s: [[[78, -100, 13], [66, -122, 16], [34, -124, 20], [14, -100, 21], [28, -72, 22], [56, -50, 22], [64, -22, 21], [42, 0, 19], [10, -2, 16], [-12, -24, 9]]] },
    t: { c: 20, s: [[[26, -206, 13], [12, -146, 20], [2, -82, 21], [0, -32, 20], [18, -5, 16], [50, -14, 7]], [[-36, -118, 7], [10, -130, 13], [68, -144, 6]]] },
    u: { c: 38, s: [cup, hook] },
    v: { c: 38, s: [[[-8, -106, 11], [8, -118, 18], [18, -84, 20], [20, -38, 20], [34, -4, 18], [60, -30, 16], [82, -78, 16], [84, -112, 17], [68, -122, 11]]] },
    w: { c: 74, s: [[[-8, -106, 11], [8, -118, 18], [18, -84, 20], [20, -38, 20], [34, -4, 18], [58, -36, 15], [76, -104, 17]], [[78, -112, 17], [80, -42, 20], [96, -4, 18], [122, -30, 16], [144, -78, 16], [146, -112, 17], [130, -122, 11]]] },
    x: { c: 42, s: [[[-10, -100, 9], [10, -119, 17], [34, -92, 20], [50, -36, 20], [74, -4, 16], [106, -18, 6]], [[92, -104, 13], [78, -118, 15], [58, -92, 14], [22, -30, 14], [0, -2, 15], [-18, -12, 8]]] },
    y: { c: 38, s: [cup, [[80, -126, 19], [72, -70, 20], [64, -8, 20], [52, 48, 20], [26, 88, 18], [-10, 92, 14], [-22, 68, 11], [4, 40, 9], [54, 10, 8], [106, -22, 5]]] },
    z: { c: 36, s: [[[-6, -100, 9], [16, -118, 17], [46, -112, 17], [76, -112, 15], [48, -66, 14], [6, -8, 15], [36, -10, 18], [68, -2, 17], [102, -24, 6]]] },
    A: { c: 160, w: 232, s: [[[-20, -58, 9], [-42, -28, 17], [-22, 0, 20], [18, -20, 21], [60, -92, 21], [100, -182, 20], [136, -270, 18], [160, -332, 16]], [[160, -336, 18], [170, -280, 26], [172, -190, 29], [170, -100, 29], [178, -34, 26], [204, -2, 18], [240, -14, 7]], [[14, -86, 7], [58, -120, 13], [120, -132, 15], [180, -130, 12], [220, -152, 5]]] },
    B: { c: 80, w: 232, s: [[[96, -306, 20], [78, -230, 28], [60, -140, 29], [46, -50, 26], [22, -8, 16]], [[-16, -204, 9], [-34, -240, 19], [-8, -294, 25], [62, -328, 26], [136, -324, 26], [176, -284, 26], [158, -226, 23], [106, -190, 16], [84, -180, 11]], [[88, -182, 11], [146, -186, 20], [194, -150, 26], [196, -82, 28], [148, -20, 25], [78, 2, 21], [8, -10, 17], [-24, -38, 8]]] },
    C: { c: 110, w: 214, s: [[[168, -244, 13], [196, -270, 19], [194, -314, 22], [150, -334, 24], [92, -304, 27], [40, -236, 29], [14, -150, 30], [22, -66, 29], [66, -14, 26], [126, -6, 21], [186, -40, 13], [226, -94, 5]]] },
    D: { c: 110, w: 262, s: [[[96, -300, 20], [78, -230, 28], [62, -140, 29], [48, -50, 26], [26, -6, 16]], [[-24, -196, 9], [-46, -230, 19], [-22, -286, 26], [52, -326, 27], [140, -322, 27], [206, -270, 28], [228, -186, 29], [204, -90, 28], [140, -22, 25], [64, 2, 21], [0, -10, 18], [-34, -38, 8]]] },
    E: { c: 110, w: 200, s: [[[160, -262, 12], [184, -292, 18], [166, -330, 21], [112, -331, 24], [66, -292, 26], [62, -234, 24], [96, -196, 17], [134, -188, 9]], [[126, -192, 9], [68, -176, 19], [22, -120, 27], [20, -54, 28], [62, -6, 26], [122, -2, 21], [176, -34, 13], [212, -84, 5]]] },
    G: { c: 110, w: 226, s: [[[168, -244, 13], [196, -270, 19], [194, -314, 22], [150, -334, 24], [92, -304, 27], [40, -236, 29], [14, -150, 30], [22, -66, 29], [66, -14, 25], [116, -16, 21], [160, -56, 17], [184, -112, 15]], [[116, -120, 7], [156, -142, 15], [202, -146, 20], [194, -90, 23], [178, -10, 23], [156, 54, 21], [114, 90, 17], [72, 78, 10], [68, 50, 4]]] },
    H: { c: 120, w: 232, s: [post, [[238, -356, 9], [208, -318, 22], [190, -250, 27], [176, -160, 28], [168, -70, 27], [180, -14, 22], [210, -2, 14], [242, -22, 5]], [[-18, -124, 7], [30, -156, 14], [96, -168, 15], [156, -162, 14], [218, -180, 9], [254, -210, 4]]] },
    I: { c: 60, w: 116, s: [[[-18, -258, 9], [8, -300, 16], [50, -328, 23], [82, -308, 27], [74, -240, 29], [60, -150, 29], [48, -66, 26], [22, -10, 20], [-18, 0, 15], [-46, -26, 6]]] },
    K: { c: 120, w: 240, s: [post, [[232, -298, 12], [230, -328, 19], [192, -316, 22], [144, -254, 20], [94, -194, 16], [60, -170, 10]], [[82, -188, 13], [118, -168, 22], [140, -110, 26], [160, -44, 26], [194, -6, 21], [236, -14, 11], [260, -42, 4]]] },
    L: { c: 90, w: 188, s: [[[60, -196, 9], [104, -218, 14], [156, -268, 18], [174, -322, 20], [146, -360, 22], [100, -344, 26], [72, -284, 28], [59, -204, 29], [47, -124, 28], [25, -54, 23], [-10, -15, 19], [-50, -8, 17], [-74, -36, 15], [-50, -66, 13], [0, -57, 16], [58, -22, 22], [114, 2, 24], [168, -10, 18], [206, -44, 7]]] },
    M: { c: 150, w: 286, s: [rise, [[74, -334, 19], [90, -260, 26], [104, -160, 27], [120, -60, 22], [126, -18, 14]], [[126, -18, 13], [150, -110, 16], [184, -220, 18], [220, -334, 18]], [[222, -338, 20], [222, -260, 27], [216, -160, 29], [214, -70, 28], [232, -10, 21], [268, -6, 11], [290, -28, 4]]] },
    N: { c: 140, w: 244, s: [rise, [[74, -334, 19], [94, -260, 26], [122, -150, 28], [150, -50, 24], [164, 0, 16]], [[164, 0, 15], [176, -90, 19], [196, -200, 22], [222, -300, 24], [256, -346, 18], [294, -344, 7]]] },
    O: { c: 120, w: 256, s: [[[150, -328, 18], [90, -316, 25], [36, -250, 29], [10, -160, 30], [26, -64, 28], [82, -8, 25], [150, -26, 25], [204, -104, 26], [218, -204, 26], [190, -292, 23], [136, -332, 18], [84, -304, 12], [92, -262, 6]]] },
    P: { c: 150, w: 236, s: [[[0, -162, 13], [-22, -153, 19], [-46, -168, 24], [-55, -202, 27], [-39, -245, 27], [0, -288, 27], [58, -328, 26], [126, -355, 25], [194, -365, 25], [256, -354, 26], [300, -320, 27], [316, -270, 27], [302, -218, 25], [262, -168, 21], [210, -128, 17], [154, -100, 14], [100, -87, 12], [54, -92, 10], [30, -118, 7]], [[122, -256, 27], [104, -202, 28], [87, -140, 28], [75, -74, 28], [70, -10, 28], [77, 42, 27], [94, 78, 22], [104, 62, 11], [109, 30, 4]]] },
    Q: { c: 120, w: 270, s: [[[150, -328, 18], [90, -316, 25], [36, -250, 29], [10, -160, 30], [26, -64, 28], [82, -8, 25], [150, -26, 25], [204, -104, 26], [218, -204, 26], [190, -292, 23], [136, -332, 18], [84, -304, 12], [92, -262, 6]], [[96, -84, 7], [132, -62, 17], [174, -16, 23], [222, 20, 18], [272, 10, 6]]] },
    R: { c: 100, w: 240, s: [[[112, -296, 24], [94, -220, 28], [78, -130, 29], [68, -50, 28], [73, 4, 19], [85, -6, 7]], [[-8, -186, 9], [-32, -206, 19], [-30, -258, 26], [18, -306, 27], [92, -332, 26], [166, -322, 27], [204, -276, 27], [190, -214, 24], [140, -172, 17], [88, -160, 10]], [[108, -166, 12], [144, -144, 22], [162, -90, 26], [178, -34, 25], [208, -4, 18], [246, -22, 7]]] },
    S: { c: 120, w: 222, s: [[[184, -252, 12], [206, -288, 18], [184, -328, 21], [126, -333, 24], [76, -298, 26], [76, -242, 27], [120, -196, 28], [164, -146, 29], [168, -78, 28], [122, -18, 25], [54, -4, 21], [0, -28, 18], [-18, -70, 12], [2, -100, 5]]] },
    T: { c: 130, w: 158, s: [[[10, -186, 9], [-14, -192, 18], [-32, -222, 24], [-18, -268, 27], [26, -304, 27], [86, -318, 26], [150, -313, 26], [214, -320, 24], [264, -348, 15], [288, -378, 4]], [[134, -300, 24], [120, -240, 28], [104, -160, 29], [92, -80, 28], [87, -10, 26], [93, 34, 20], [107, 24, 9], [113, -4, 3]]] },
    U: { c: 130, w: 252, s: [[[-46, -240, 8], [-22, -296, 17], [18, -324, 23], [36, -290, 27], [22, -200, 28], [10, -110, 28], [26, -34, 26], [80, -4, 23], [140, -44, 19], [184, -140, 19], [212, -250, 20], [228, -326, 18]], [[230, -334, 20], [212, -240, 26], [196, -140, 27], [191, -50, 25], [216, -6, 17], [254, -20, 6]]] },
    V: { c: 110, w: 196, s: [[[-46, -240, 8], [-24, -296, 17], [18, -324, 23], [42, -286, 27], [54, -180, 28], [72, -70, 26], [94, 0, 20], [130, -70, 19], [170, -180, 21], [206, -290, 23], [244, -344, 18], [288, -336, 7]]] },
    X: { c: 110, w: 226, s: [[[-24, -262, 9], [4, -312, 19], [44, -314, 25], [84, -240, 28], [122, -130, 28], [160, -40, 25], [204, -6, 17], [248, -34, 6]], [[236, -290, 11], [228, -326, 19], [188, -306, 20], [122, -200, 18], [56, -80, 19], [10, -12, 19], [-28, -6, 13], [-44, -34, 5]]] },
    Y: { c: 100, w: 212, s: [[[-46, -260, 8], [-20, -308, 18], [18, -314, 24], [32, -260, 26], [42, -194, 24], [78, -164, 20], [132, -198, 18], [180, -270, 19], [204, -322, 20]], [[208, -332, 21], [190, -240, 26], [166, -130, 28], [142, -20, 27], [106, 62, 24], [56, 92, 18], [16, 70, 10], [26, 38, 4]]] }
  };
  Object.assign(GLYPH, {
    J: { c: 60, w: 116, s: [[[-18, -258, 9], [8, -300, 16], [50, -328, 23], [82, -306, 27], [76, -220, 29], [62, -110, 29], [44, 0, 27], [10, 64, 21], [-36, 80, 15], [-66, 48, 6]]] },
    F: { c: 130, w: 196, s: [...GLYPH.T.s, [[34, -150, 6], [92, -172, 14], [160, -178, 13], [208, -204, 5]]] },
    W: { c: 170, w: 306, s: [[[-46, -240, 8], [-24, -296, 17], [18, -324, 23], [38, -286, 27], [46, -180, 28], [60, -70, 26], [80, 0, 20], [112, -70, 18], [144, -170, 18], [172, -256, 16]], [[174, -262, 19], [178, -160, 27], [194, -60, 26], [214, 0, 20], [250, -70, 19], [288, -180, 21], [322, -290, 22], [358, -344, 17], [400, -336, 6]]] },
    0: { c: 60, w: 160, s: [[[96, -244, 17], [54, -256, 22], [14, -206, 26], [0, -126, 28], [14, -42, 26], [58, -4, 22], [104, -44, 24], [122, -130, 25], [106, -216, 22], [70, -254, 15], [44, -238, 7]]] },
    1: { c: 40, w: 100, s: [[[-10, -188, 7], [26, -220, 14], [60, -258, 20], [52, -180, 27], [42, -90, 28], [36, 0, 22]]] },
    2: { c: 60, w: 160, s: [[[0, -194, 11], [18, -238, 19], [62, -258, 23], [102, -226, 26], [90, -160, 25], [44, -80, 21], [0, -12, 18], [50, -18, 22], [96, -2, 20], [138, -36, 6]]] },
    3: { c: 50, w: 150, s: [[[2, -210, 10], [34, -250, 19], [78, -252, 23], [98, -214, 25], [76, -162, 19], [40, -142, 9]], [[42, -146, 10], [86, -136, 20], [108, -88, 27], [88, -26, 25], [38, -2, 20], [-8, -32, 9]]] },
    4: { c: 60, w: 160, s: [[[64, -256, 20], [36, -180, 21], [2, -92, 19], [30, -78, 16], [80, -88, 16], [138, -106, 6]], [[104, -160, 20], [92, -80, 26], [84, 8, 20]]] },
    5: { c: 60, w: 150, s: [[[124, -268, 7], [80, -246, 17], [34, -250, 18], [22, -190, 19], [16, -140, 16], [60, -156, 19], [100, -122, 26], [96, -50, 27], [48, -4, 22], [-6, -30, 9]]] },
    6: { c: 50, w: 150, s: [[[104, -266, 7], [54, -218, 20], [14, -138, 27], [10, -54, 27], [48, -4, 22], [94, -38, 23], [92, -100, 20], [52, -124, 15], [16, -90, 8]]] },
    7: { c: 60, w: 140, s: [[[-6, -208, 8], [16, -246, 19], [66, -240, 20], [124, -252, 18], [96, -170, 22], [62, -80, 26], [46, 6, 21]]] },
    8: { c: 50, w: 150, s: [[[98, -214, 13], [66, -256, 19], [22, -228, 23], [30, -172, 23], [80, -118, 24], [94, -50, 25], [50, -2, 22], [4, -46, 23], [26, -110, 20], [80, -168, 17], [98, -216, 13]]] },
    9: { c: 50, w: 150, s: [[[92, -196, 13], [56, -248, 19], [14, -212, 24], [14, -146, 24], [52, -118, 19], [88, -156, 16], [102, -220, 18], [96, -120, 26], [76, -30, 25], [38, 32, 13]]] },
    '-': { c: 40, w: 90, s: [[[0, -72, 7], [40, -80, 14], [84, -92, 5]]] }, '.': { c: 0, w: 40, s: [[[4, -8, 18], [-2, 2, 15]]] }, ',': { c: 0, w: 40, s: [[[6, -6, 18], [0, 20, 13], [-14, 44, 4]]] }, '!': { c: 0, w: 60, s: [[[24, -290, 20], [16, -200, 24], [6, -100, 12], [4, -76, 5]], [[2, -14, 18], [-4, 0, 14]]] },
    Z: { c: 100, w: 220, s: [[[-20, -270, 9], [10, -318, 20], [80, -312, 24], [178, -320, 21], [120, -210, 19], [30, -50, 20], [4, -6, 20], [70, -14, 25], [150, 2, 23], [220, -44, 6]]] } });
  // dấu, tính từ tâm chữ
  const MARK = {
    '\u0301': [[[78, -266, 19], [56, -237, 15], [28, -206, 9], [2, -180, 4]]], '\u0300': [[[-36, -262, 18], [-18, -236, 15], [8, -207, 9], [34, -184, 4]]],
    '\u0309': [[[-22, -240, 7], [-8, -262, 13], [18, -262, 16], [28, -238, 15], [10, -216, 11], [4, -190, 6]]], '\u0303': [[[-56, -196, 5], [-36, -228, 14], [-6, -228, 17], [20, -208, 16], [46, -220, 12], [66, -252, 4]]],
    '\u0323': [[[16, 50, 13], [6, 62, 20], [-6, 76, 12]]], '\u0302': [[[-50, -164, 6], [-22, -190, 14], [8, -216, 18], [28, -192, 15], [54, -164, 6]]], '\u0306': [[[-46, -216, 7], [-30, -186, 15], [2, -174, 18], [34, -188, 15], [52, -218, 7]]]
  };
  const HORN = { o: [[68, -108, 9], [96, -114, 13], [114, -134, 15], [110, -162, 7]], u: [[76, -118, 9], [104, -120, 13], [122, -140, 15], [118, -168, 7]], O: [[186, -290, 12], [226, -296, 17], [254, -324, 19], [250, -362, 8]], U: [[226, -316, 12], [262, -318, 17], [288, -346, 19], [282, -384, 8]] };
  const slide = (S, x, y = 0, k = 1) => S.map(P => P.map(p => [p[0] * k + x, p[1] * k + y, p[2] * k]));
  function letter(ch, last) { // một ký tự đủ dấu, đủ râu, đủ gạch
    const bar = ch === 'đ' || ch === 'Đ', D = (bar ? (ch === 'đ' ? 'd' : 'D') : ch).normalize('NFD'), G = GLYPH[D[0]]; if (!G) return null; const M = [...D].slice(1), up = D[0] !== D[0].toLowerCase(), body = (last && G.end || G.s).slice(), marks = [];
    if (bar) marks.push(up ? [[-6, -150, 7], [60, -168, 14], [124, -178, 11], [152, -196, 4]] : [[52, -192, 7], [100, -206, 13], [152, -222, 5]]);
    if (M.includes('\u031b')) marks.push(HORN[D[0]]); const lid = M.find(m => m === '\u0302' || m === '\u0306'), rise = up ? -196 : 0, k = up ? 1.12 : 1, x = G.c + (M.includes('\u031b') ? -6 : 0); if (G.dot && !M.some(m => MARK[m] && m !== '\u0323')) marks.push(...G.dot);
    if (lid) marks.push(...slide(MARK[lid], x, rise, k)); for (const m of M) { if (m === lid || !MARK[m]) continue; if (m === '\u0323') { marks.push(...slide(MARK[m], G.c + (up ? 0 : 0), 0, k)); continue; } const [dx, dy] = !lid ? [0, 0] : lid === '\u0306' ? [0, -38] : m === '\u0301' ? [24, -42] : m === '\u0300' ? [-40, -44] : [6, -62]; marks.push(...slide(MARK[m], x + dx, rise + dy, k)); }
    return { body, marks, w: G.w, up };
  }
  function edge(S, side) { const e = new Map(); for (const P of S) for (const [x, y, r] of curve(P, 8)) for (let v = Math.ceil((y - r) / 8); v * 8 <= y + r; v++) { const q = x + side * Math.sqrt(Math.max(0, r * r - (v * 8 - y) ** 2)); if (!e.has(v) || side * (q - e.get(v)) > 0) e.set(v, q); } return e; }
  function write(text, oneRow) { // chữ bất kỳ thành các nhát bút; trả về null nếu có ký tự chưa có nét
    const words = text.trim().split(/\s+/), half = Math.ceil(words.length / 2), rows = (oneRow ? [words] : text.includes('\n') ? text.split('\n').map(l => l.trim().split(/\s+/)) : words.length < 2 ? [words] : [words.slice(0, half), words.slice(half)]).filter(r => r[0]);
    const lines = rows.map(r => { const S = []; let from = 0; for (let w of r) { w = w.normalize('NFC'); if (w.length > 1 && w === w.toUpperCase() && w !== w.toLowerCase()) w = w[0] + w.slice(1).toLowerCase(); let prev = null, right = 0; const L = [...w];
      for (let i = 0; i < L.length; i++) { const g = letter(L[i], i === L.length - 1); if (!g) return { bad: L[i] }; let x = from; const l = edge(g.body, -1);
        if (prev) { if (prev.up && !g.up) { x = prev.x + prev.w - Math.min(...[...l].filter(([v]) => v > -16 && v <= 0).map(e => e[1])) - 20; if (prev.ch === 'P' && L[i] === 'h') x = prev.x + 185; } else { x = -1e9; for (const [v, q] of l) for (let d = -1; d <= 1; d++) if (prev.r.has(v + d)) x = Math.max(x, prev.r.get(v + d) - q + (prev.tail ? -9 : 9)); if (x < -1e8) x = right; } }
        const B = slide(g.body, x), old = S.flatMap(P => curve(P, 5)); S.push(...B);
        for (const P of g.marks) { let best = slide([P], x)[0]; const pts = curve(P, 4), hit = (dx, dy) => { let m = 0; for (const [px, py, r] of pts) for (const [qx, qy, q] of old) m = Math.max(m, r + q + 12 - Math.hypot(px + x + dx - qx, py + dy - qy)); return m; }; if (hit(0, 0) > 0) { let low = 1e9; for (let dx = -10; dx <= 60; dx += 5) for (let dy = -50; dy <= 24; dy += 6) { const m = hit(dx, dy) * 6 + Math.abs(dx) + 1.2 * Math.abs(dy); if (m < low) { low = m; best = slide([P], x + dx, dy)[0]; } } } S.push(best); old.push(...curve(best, 5)); } const e = edge(B, 1); prev = { x, r: e, up: g.up, w: g.w, ch: L[i], tail: g.body.some(P => { const t = P[P.length - 1]; return t[2] < 9 && t[1] > -60 && t[1] < 20 && t[0] > 30; }) }; right = Math.max(...e.values()); }
      from = right + 70; } return S; });
    const bad = lines.find(l => l.bad); if (bad) return { bad: bad.bad }; return { options: (lines.length < 2 ? [0] : [0, 60, 120, 180, 240]).map(lean => { const all = [];
    let floor = null; for (const S of lines) { const lo = Math.min(...S.flat().map(p => p[0] - p[2])), hi = Math.max(...S.flat().map(p => p[0] + p[2])), C = slide(S, -(lo + hi) / 2 + (floor ? lean : 0)); let y = 0; if (floor) { y = -1e9; for (const P of C) for (const [px, py, r] of curve(P, 5)) for (const [qx, qy, q] of floor) { const dx = Math.abs(px - qx), R = r + q + 26; if (dx < R) y = Math.max(y, qy - py + Math.sqrt(R * R - dx * dx)); } } const T = slide(C, 0, y); all.push(...T); floor = (floor || []).concat(T.flatMap(P => curve(P, 5))); } return all; }) };
  }
  function brush(F, options, h, k, least = 0, G = F) { least = Math.min(least, .1); // nét to hơn mức này thì chữ bít hết, để nguyên cho bảng kiểm tra báo nét quá mảnh
    // đặt các nhát bút lên mặt, chọn cách xếp cho cỡ to nhất mà không đè hoa văn
    let best = null; for (const W of options) {
      const c = [0, 1].map(i => { const l = Math.min(...W.flat().map(p => p[i] - p[2])), u = Math.max(...W.flat().map(p => p[i] + p[2])); return (l + u) / 2; }), U = W.map(P => curve(P.map(([x, y, r]) => [(x - c[0]) / 607, (c[1] - y) / 607, r / 607]), 40)), pts = [];
      for (const P of U) for (let i = 0; i < P.length; i += 12) { const [x, y, r] = P[i]; for (let a = 0; a < 6; a++) pts.push(x + r * Math.cos(a * TAU / 6), y + r * Math.sin(a * TAU / 6)); }
      const at = settle(F, pts, 1.15, best ? best.at.z : .3); if (!best || at.z > best.at.z) best = { U, at }; }
    const { U, at } = best, z = at.z * k; F.thin = 2 * Math.max(least, U.reduce((m, P) => Math.min(m, P.slice(8, -8).reduce((q, p) => Math.min(q, p[2]), 9)), 9) * z); G.thin = F.thin; for (const P of U) tube(G, P.map(([x, y, r]) => [x * z + at.x, y * z + at.y, Math.max(least, r * z)]), h, { full: 27 / 607 * z });
  }
  // nửa bề rộng của nét mảnh (điểm ảnh): lấy ở sống nét, bỏ phần nhỏ nhất vì là đầu nét nhọn
  function slim({ w, h, a }, inn) { const R = []; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, v = inn[i]; if (a[i] < 128 || v < 1) continue; if (v >= inn[i - 1] && v >= inn[i + 1] && v >= inn[i - w] && v >= inn[i + w]) R.push(v); } if (!R.length) return 1; R.sort((p, q) => p - q); return Math.sqrt(R[Math.floor(R.length * .15)]); }
  function puff(F, mask, h, G0 = F) { // thổi phồng chữ như màng căng (giải phương trình màng), nên lưng chữ tròn đều, không gãy sống
    const { w, h: H, a } = mask, at = mask.fit ? settle(F, inks(mask)) : { z: 1, x: 0, y: 0 }, k = mask.k * at.z * (mask.scale || 1), inn = edt(w, H, i => a[i] < 128), out = edt(w, H, i => a[i] >= 128), d = new Float32Array(w * H); let area = 0, rim = 0; for (let i = 0; i < d.length; i++) { const on = a[i] >= 128; d[i] = (on ? Math.sqrt(inn[i]) - .5 : .5 - Math.sqrt(out[i])) * k; if (on) { area++; if (inn[i] <= 1) rim++; } } if (!area) return;
    const thick = 2 * area / rim * k * .92, grow = clamp((.056 - thick) / 2, 0, Math.min(.012, thick * .16)) + (mask.fat || 0) + Math.max(0, Math.min(.03, ((mask.least || 0) - 2 * (mask.rp || (mask.rp = slim(mask, inn))) * k) / 2)); F.thin = 2 * mask.rp * k + 2 * grow; // nét mảnh thì tự làm mập cho in được
    const W = w * k / 2, V = H * k / 2, S = (x, y) => { const u = clamp((x + W) / k, 0, w - 1.001), v = clamp((V - y) / k, 0, H - 1.001), i = u | 0, j = v | 0, p = u - i, q = v - j, o = j * w + i; return (d[o] * (1 - p) + d[o + 1] * p) * (1 - q) + (d[o + w] * (1 - p) + d[o + w + 1] * p) * q + grow; };
    const c = 1 / 440, m = grow + 3 * c, nx = Math.ceil((2 * W + 2 * m) / c), ny = Math.ceil((2 * V + 2 * m) / c), u = new Float32Array(nx * ny), on = []; for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) if (S(-W - m + i * c, V + m - j * c) > 0) on.push(j * nx + i);
    for (let t = 0; t < 420; t++) for (const o of on) if (((o + (o / nx | 0)) & 1) === (t & 1)) u[o] += 1.9 * ((u[o - 1] + u[o + 1] + u[o - nx] + u[o + nx] + 4) / 4 - u[o]);
    let top = 0; const g = new Float32Array(nx * ny); for (const o of on) { g[o] = Math.sqrt(Math.max(0, u[o])); } for (let r = 0; r < 2; r++) { const t = g.slice(); for (const o of on) g[o] = (4 * t[o] + 2 * (t[o - 1] + t[o + 1] + t[o - nx] + t[o + nx]) + t[o - nx - 1] + t[o - nx + 1] + t[o + nx - 1] + t[o + nx + 1]) / 16; } for (const o of on) if (g[o] > top) top = g[o];
    const G = (x, y) => { const U = clamp((x + W + m) / c, 0, nx - 1.001), T = clamp((V + m - y) / c, 0, ny - 1.001), i = U | 0, j = T | 0, p = U - i, r = T - j, o = j * nx + i; return ((g[o] * (1 - p) + g[o + 1] * p) * (1 - r) + (g[o + nx] * (1 - p) + g[o + nx + 1] * p) * r) / top; };
    G0.thin = F.thin; G0.each(at.x - W - m, at.y - V - m, at.x + W + m, at.y + V + m, (x, y, q) => { x -= at.x; y -= at.y; const s = S(x, y); if (s < -.02) return; let z = 0; if (s > 0) { const e = 3 * c; if (s >= e) z = G(x, y); else { let p = S(x + c, y) - S(x - c, y), r = S(x, y + c) - S(x, y - c); const l = Math.hypot(p, r) || 1; z = G(x + p / l * (e - s), y + r / l * (e - s)) * Math.sqrt(s / e); } } G0.put(q, s, s > 0 ? h * (.26 + .74 * Math.pow(z, .72)) : 0); });
  }
  // Chỉ chạy trong trang: viết chữ bằng phông lên canvas, cắt sát, trả về khuôn chữ vừa khung cho trước
  async function textMask(text, font, o = {}) {
    const f = `${o.bold ? 700 : 400} 100px "${font}"`; try { await Promise.race([document.fonts.load(f, text), new Promise(r => setTimeout(r, 5000))]); } catch (e) {}
    const words = text.trim().split(/\s+/), half = Math.ceil(words.length / 2), lines = (o.mot ? words.join(' ') : text.includes('\n') || words.length < 2 ? text : words.slice(0, half).join(' ') + '\n' + words.slice(half).join(' ')).split('\n'), each = lines.filter(l => l.trim()).map(l => {
      const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); x.font = f; const wide = x.measureText(l).width, z = Math.min(4, 1500 / (wide + 160)); c.width = Math.ceil((wide + 160) * z); c.height = Math.ceil((300 + wide * .2) * z);
      x.translate(c.width / 2, c.height / 2); x.rotate(-(o.tilt || 0) * Math.PI / 180); x.scale(z, z); x.font = f; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(l, 0, 0); return { c, x, z };
    }); if (!each.length) return null;
    const low = Math.min(...each.map(e => e.z)), ink = each.map(({ c, z }) => { const q = low / z, t = document.createElement('canvas'); t.width = Math.ceil(c.width * q); t.height = Math.ceil(c.height * q); const y = t.getContext('2d', { willReadFrequently: true }); y.drawImage(c, 0, 0, t.width, t.height); const d = y.getImageData(0, 0, t.width, t.height).data; let l = t.width, r = 0; for (let p = 3; p < d.length; p += 4) if (d[p] > 127) { const u = (p >> 2) % t.width; if (u < l) l = u; if (u > r) r = u; } const n = Math.max(1, r - l + 1), up = new Float32Array(n).fill(1e9), dn = new Float32Array(n).fill(-1e9); for (let v = 0; v < t.height; v++) for (let u = l; u <= r; u++) if (d[(v * t.width + u) * 4 + 3] > 127) { if (v < up[u - l]) up[u - l] = v; if (v > dn[u - l]) dn[u - l] = v; } return { t, l, n, up, dn }; });
    // xếp các dòng lồng khít: dòng dưới dâng lên tới khi nét gần chạm dòng trên
    const gap = Math.round(9 * low), wide = Math.max(...ink.map(e => e.n)), at = []; let floor = new Float32Array(wide + gap * 2).fill(-1e9); for (const e of ink) { const x = Math.round((wide - e.n) / 2) + gap; let y = -1e9; for (let u = 0; u < e.n; u++) for (let g = -gap; g <= gap; g += 2) { const v = floor[x + u + g]; if (v > -1e8) y = Math.max(y, v + Math.sqrt(gap * gap - g * g) - e.up[u]); } if (y < -1e8) y = 0; y = Math.round(y); at.push([x, y]); for (let u = 0; u < e.n; u++) floor[x + u] = Math.max(floor[x + u], e.dn[u] + y); }
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), over = Math.max(0, -Math.min(...at.map(p => p[1]))); c.width = wide + gap * 2; c.height = Math.ceil(over + Math.max(...ink.map((e, i) => at[i][1] + e.t.height))); ink.forEach((e, i) => x.drawImage(e.t, at[i][0] - e.l, at[i][1] + over));
    const d = x.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, x1 = 0, y0 = c.height, y1 = 0; for (let i = 0, p = 3; p < d.length; i++, p += 4) if (d[p] > 127) { const u = i % c.width, v = i / c.width | 0; if (u < x0) x0 = u; if (u > x1) x1 = u; if (v < y0) y0 = v; if (v > y1) y1 = v; } if (x1 <= x0) return null;
    const pad = 12, w = x1 - x0 + 1 + pad * 2, h = y1 - y0 + 1 + pad * 2, a = new Uint8Array(w * h); for (let v = y0; v <= y1; v++) for (let u = x0; u <= x1; u++) a[(v - y0 + pad) * w + u - x0 + pad] = d[(v * c.width + u) * 4 + 3];
    return { w, h, a, k: Math.min(1.12 / (x1 - x0), .7 / (y1 - y0)), fit: true, scale: o.scale || 1, fat: o.fat || 0 };
  }
  const P1 = (x, y) => [(x - 645) / 607, (643 - y) / 607], tw = (l, b, F, h) => twig(F, l.map(p => P1(...p)), b.map(([x, y, fx, fy, r]) => [...P1(x, y), ...P1(fx, fy), r]), h);
  function medal(o) { // trả về trường phù điêu của mặt Phúc
    const F = new Field(o.n || 820), h = o.depth, g = h * .66, fl = (x, y, r, a, n) => flower(F, ...P1(x, y), r / 607, a, g, n);
    if (o.vien !== false) { rims(F, h * .52); keys(F, h * .4); }
    if (o.floral) {
      tw([[318, 418], [282, 462], [250, 512], [242, 570]], [[242, 578, 246, 545, .028], [213, 540, 258, 500, .026], [284, 508, 262, 492, .028], [246, 444, 296, 440, .026]], F, g); fl(358, 375, 84, 1.62);
      cloud(F, ...P1(492, 266), .36, .02, g);
      tw([[850, 300], [800, 268], [752, 258], [712, 246]], [[700, 243, 740, 254, .029], [746, 222, 776, 258, .023], [738, 281, 778, 266, .024]], F, g); tw([[872, 352], [826, 350], [786, 356]], [[768, 358, 800, 353, .032], [800, 398, 822, 354, .025]], F, g); tw([[985, 395], [1022, 392], [1052, 408]], [], F, g); fl(825, 275, 49, .4); fl(1012, 462, 51, 1.1); fl(922, 360, 85, 1.35);
      coin(F, ...P1(1050, 567), .072, g); coin(F, ...P1(243, 709), .072, g); coin(F, ...P1(764, 1045), .063, g);
      tw([[1000, 845], [1032, 800], [1046, 750]], [[1049, 722, 1046, 752, .026], [1020, 770, 1036, 795, .025], [1074, 758, 1042, 784, .025], [1054, 818, 1018, 822, .025]], F, g); tw([[850, 1030], [832, 1062]], [], F, g); fl(876, 998, 66, 1.0); fl(968, 884, 77, 1.75);
      tw([[372, 965], [334, 950], [304, 948]], [[312, 924, 338, 951, .026]], F, g); cloud(F, ...P1(562, 1040), .35, -.06, g); fl(420, 970, 78, 1.5);
    }
    if (o.word && HAND[o.word]) hand(F, o.word, h, o.fill, 0, 0); else if (o.strokes) brush(F, o.strokes, h, o.fill); else if (o.mask) puff(F, o.mask, h);
    return F;
  }
  function word(F, o, h, k) { // chỉ có chữ, to nhỏ theo k
    if (o.word && HAND[o.word]) hand(F, o.word, h, k * 1.16, 0, 0); else if (o.strokes) brush(F, o.strokes, h, k); else if (o.mask) puff(F, { ...o.mask, scale: (o.mask.scale || 1) * k }, h);
  }
  return { tube, flower, cloud, coin, ball, medal, word, brush, puff, hand, settle, inks, edt, textMask, write, curve, HAND, Field };
})();
if (typeof module !== 'undefined') module.exports = Net;
