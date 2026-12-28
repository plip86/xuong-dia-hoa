// Thú ôm chữ: phù điêu ba lớp màu chồng lên nhau. Lớp thân in trước, rồi lớp sáng (chữ, mặt), rồi lớp tối (mắt, mũi).
// Mỗi màu nằm trọn trong một khoảng độ cao riêng nên cả bàn chỉ đổi nhựa 2 lần. mm, y lên trên, z ra phía người xem.
var Con = (function () {
  'use strict';
  const node = typeof module !== 'undefined', H = node ? require('./hinh.js') : Hinh, N = node ? require('./net.js') : Net, O = node ? require('./noi.js') : Noi, T0 = node ? require('./treo.js') : Treo;
  const { clamp, mix, smooth, RAD, TAU } = H, hyp = Math.hypot;
  // độ cao: Z0 mép thân, Z1 mặt phẳng để lớp sáng nằm lên, Z2 mặt phẳng để lớp tối nằm lên
  const Z0 = 1.6, Z1 = 3.4, Z2 = 4.6, Z3 = 5.4;

  // ---------- Khoảng cách có dấu, dương là trong. Mỗi hình mang theo khung bao .b để chỉ quét chỗ cần ----------
  const kh = (f, x0, y0, x1, y1) => { f.b = [x0, y0, x1, y1]; return f; }, bao = L => [0, 1, 2, 3].map(k => Math[k < 2 ? 'min' : 'max'](...L.map(f => f.b[k])));
  const tron = (cx, cy, r) => kh((x, y) => r - hyp(x - cx, y - cy), cx - r, cy - r, cx + r, cy + r);
  const bau = (cx, cy, a, b, rot) => { const c = Math.cos((rot || 0) * RAD), s = Math.sin((rot || 0) * RAD), ex = hyp(a * c, b * s), ey = hyp(a * s, b * c); return kh((x, y) => { const u = (x - cx) * c + (y - cy) * s, v = -(x - cx) * s + (y - cy) * c, k0 = hyp(u / a, v / b), k1 = hyp(u / (a * a), v / (b * b)); return k1 < 1e-9 ? Math.min(a, b) : k0 * (1 - k0) / k1; }, cx - ex, cy - ey, cx + ex, cy + ey); };
  const cong = P => N.curve(P.map(p => [p[0], p[1], p[2]]), 8);
  const ong = P0 => { const P = P0.length > 2 ? cong(P0) : P0; return kh((x, y) => { let m = -99; for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1e-9, t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / L, 0, 1), s = a[2] + (b[2] - a[2]) * t - hyp(x - a[0] - dx * t, y - a[1] - dy * t); if (s > m) m = s; } return m; }, Math.min(...P.map(p => p[0] - p[2])), Math.min(...P.map(p => p[1] - p[2])), Math.max(...P.map(p => p[0] + p[2])), Math.max(...P.map(p => p[1] + p[2]))); };
  const gay = P => { const L = []; for (let i = 0; i + 1 < P.length; i++) L.push(ong([P[i], P[i + 1]])); return gop(...L); }; // nét gãy góc, không bo cong
  const dagiac = (P, r) => { r = r || 0; const n = P.length; return kh((x, y) => { let d = 1e9, c = false; for (let i = 0, j = n - 1; i < n; j = i++) { const a = P[j], b = P[i], dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1e-9), 0, 1); d = Math.min(d, hyp(x - a[0] - dx * t, y - a[1] - dy * t)); if ((b[1] > y) !== (a[1] > y) && x < (a[0] - b[0]) * (y - b[1]) / (a[1] - b[1]) + b[0]) c = !c; } return (c ? d : -d) + r; }, Math.min(...P.map(p => p[0])) - r, Math.min(...P.map(p => p[1])) - r, Math.max(...P.map(p => p[0])) + r, Math.max(...P.map(p => p[1])) + r); };
  function gop(...L) { return kh((x, y) => { let m = -99; for (const f of L) { const s = f(x, y); if (s > m) m = s; } return m; }, ...bao(L)); }
  const hoa = (k, ...L) => { const b = bao(L); return kh((x, y) => { let a = L[0](x, y); for (let i = 1; i < L.length; i++) { const e = L[i](x, y), h = clamp(.5 + .5 * (a - e) / k, 0, 1); a = mix(e, a, h) + k * h * (1 - h); } return a; }, b[0] - k / 2, b[1] - k / 2, b[2] + k / 2, b[3] + k / 2); };
  const tru = (a, ...L) => kh((x, y) => { let m = a(x, y); for (const f of L) m = Math.min(m, -f(x, y)); return m; }, ...a.b), giao = (a, b) => kh((x, y) => Math.min(a(x, y), b(x, y)), ...a.b);
  const soi = f => kh((x, y) => f(-x, y), -f.b[2], f.b[1], -f.b[0], f.b[3]), hai = f => gop(f, soi(f)), nay = (f, d) => kh((x, y) => f(x, y) + d, f.b[0] - d, f.b[1] - d, f.b[2] + d, f.b[3] + d), lat = (f, cx, cy) => kh((x, y) => f(2 * cx - x, 2 * cy - y), 2 * cx - f.b[2], 2 * cy - f.b[3], 2 * cx - f.b[0], 2 * cy - f.b[1]);

  // ---------- Tấm phù điêu ----------
  const nhoChu = new Map(); // khuôn chữ đã vẽ
  class Tam {
    constructor(E, k) { this.E = E; this.kb = k; this.n = (1 << k) + 1; this.g = 2 * E / (this.n - 1); this.net = []; const m = this.n * this.n; this.than = new Float32Array(m).fill(-9); this.cao = new Float32Array(m); this.sang = new Float32Array(m).fill(-9); this.zs = new Float32Array(m); this.toi = new Float32Array(m).fill(-9); this.zt = new Float32Array(m); }
    quet(f, b) { const { n, g, E } = this, m = 1.3, d = v => clamp(v, 0, n - 1), i0 = b ? d(Math.floor((b[0] - m + E) / g)) : 0, i1 = b ? d(Math.ceil((b[2] + m + E) / g)) : n - 1, j0 = b ? d(Math.floor((b[1] - m + E) / g)) : 0, j1 = b ? d(Math.ceil((b[3] + m + E) / g)) : n - 1; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(i * g - E, j * g - E, j * n + i); }
    // phần thân: đỉnh cao tới top, mép bo tròn bán kính r, kẻ rãnh ranh quanh mép để tách khỏi phần nằm sau
    phan(f, top, o) { o = o || {}; const r = o.r || 1.8, lo = o.lo === undefined ? Z0 : o.lo, ranh = o.ranh === undefined ? .62 : o.ranh, sau = o.sau || 1.1, vong = o.vong || 0; this.quet((x, y, q) => { const s = f(x, y); if (!o.gop) { const e = -s - .32; if (e < this.sang[q]) { this.sang[q] = e; if (e <= 0) this.zs[q] = 0; } if (e < this.toi[q]) { this.toi[q] = e; if (e <= 0) this.zt[q] = 0; } } if (s > 0) { const t = clamp(s / r, 0, 1), k = Math.sqrt(1 - (1 - t) * (1 - t)); let z = lo + (top - lo) * k; if (vong) z -= vong * (1 - smooth(0, r * 3, s)); if (o.gop && this.than[q] > 0) z = Math.max(z, this.cao[q]); this.cao[q] = Math.min(z, Z1); } else if (ranh && s > -ranh && this.than[q] > 0) this.cao[q] = Math.max(Math.min(this.cao[q], Z0), this.cao[q] - sau * smooth(-ranh, -ranh * .45, s)); if (s > this.than[q]) this.than[q] = s; }, f.b); return this; }
    khac(f, sau, r) { this.quet((x, y, q) => { const s = f(x, y); if (s > 0 && this.than[q] > 0) this.cao[q] = Math.max(1, this.cao[q] - sau * Math.min(1, s / (r || .3))); }, f.b); return this; } // rạch chìm trên thân
    lo(f) { this.quet((x, y, q) => { const s = -f(x, y); if (s < this.than[q]) this.than[q] = s; }, f.b); return this; }
    // lớp sáng nằm trên Z1. phang: mặt trên phẳng để lớp tối nằm lên được
    sangLen(f, o) { o = o || {}; const r = o.r || .7, h = o.h || Z2 - Z1; this.quet((x, y, q) => { const s = f(x, y); if (s <= -1) return; if (s > this.sang[q]) this.sang[q] = s; if (s > 0) { const t = clamp(s / r, 0, 1), z = h * (.45 + .55 * Math.sqrt(1 - (1 - t) * (1 - t))); if (z > this.zs[q]) this.zs[q] = z; } }, f.b); return this; }
    sangBo(f) { this.quet((x, y, q) => { const s = -f(x, y); if (s < this.sang[q]) this.sang[q] = s; }, f.b); return this; }
    toiLen(f, o) { o = o || {}; const r = o.r || .9, h = o.h || Z3 - Z2; this.quet((x, y, q) => { const s = f(x, y); if (s <= -1) return; if (s > this.toi[q]) this.toi[q] = s; if (s > 0) { const t = clamp(s / r, 0, 1), z = h * (.4 + .6 * Math.sqrt(1 - (1 - t) * (1 - t))); if (z > this.zt[q]) this.zt[q] = z; } }, f.b); return this; }
    toiBo(f) { this.quet((x, y, q) => { const s = -f(x, y); if (s < this.toi[q]) this.toi[q] = s; }, f.b); return this; }
    chu(noi, cx, cy, R, o) { // chữ vẽ tay nằm trên thân, phóng to hết cỡ cho nằm gọn trong vòng bán kính R
      o = o || {}; const t = noi; noi = (t.noi || '').trim(); if (!t.bat || !noi && !t.mask) return this; const kh1 = t.mask, w = kh1 || noi.toLowerCase() === 'phúc' ? null : N.write(noi); if (w && w.bad) { this.loi = w.bad; return this; } R *= t.co / 100;
      const ve = least => { const ma = (kh1 ? kh1.id : noi) + '|' + least.toFixed(4), co = nhoChu.get(ma); if (co) return { F: co.F, ux: co.ux, uy: co.uy, k: co.r / R }; const F = new N.Field(760); if (kh1) { kh1.least = least; N.puff(new N.Field(760), kh1, 1, F); } else if (!w) N.hand(F, 'phúc', 1, 1.1, 0, 0); else N.brush(new N.Field(760), w.options, 1, 1.2, least, F); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const L = [], { n, S } = F; for (let j = 0; j < n; j += 3) for (let i = 0; i < n; i += 3) if (S[j * n + i] > 0) { L.push([i, j]); x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); } let ux = (x0 + x1) / 2, uy = (y0 + y1) / 2, r = 0; for (let t = 0; t < 160; t++) { let m = null; r = 0; for (const p of L) { const d = hyp(p[0] - ux, p[1] - uy); if (d > r) { r = d; m = p; } } const e = .3 / (t + 4); ux += (m[0] - ux) * e; uy += (m[1] - uy) * e; } nhoChu.set(ma, { F, ux, uy, r }); if (nhoChu.size > 10) nhoChu.delete(nhoChu.keys().next().value); return { F, ux, uy, k: r / R }; };
      let q0 = ve(.02); if (w || kh1) q0 = ve(NET * 1.05 / (q0.F.k / q0.k)); const { F, ux, uy, k } = q0, n = F.n, h = o.h || Z2 - Z1, mm = F.k / k, dam = w || kh1 ? 0 : NET * .55; this.net.push([`Chữ “${noi.replace(/\s+/g, ' ').slice(0, 16)}”`, (F.thin || 2 * 7 / 607 * 1.1) * mm + 2 * dam]); this.cham = t.co > 112;
      this.quet((x, y, q) => { const u = ux + (x - cx) * k, v = uy - (y - cy) * k; if (u < 2 || v < 2 || u > n - 3 || v > n - 3) return; const i = u | 0, j = v | 0, p = u - i, r = v - j, a = j * n + i, S = F.S, Z = F.H, sd = ((Math.max(-.05, S[a]) * (1 - p) + Math.max(-.05, S[a + 1]) * p) * (1 - r) + (Math.max(-.05, S[a + n]) * (1 - p) + Math.max(-.05, S[a + n + 1]) * p) * r) * mm + dam; if (sd < -.6) return; if (sd > this.sang[q]) this.sang[q] = sd; if (sd > 0) { const z = (Z[a] * (1 - p) + Z[a + 1] * p) * (1 - r) + (Z[a + n] * (1 - p) + Z[a + n + 1] * p) * r; this.zs[q] = Math.max(this.zs[q], h * Math.max(.42, z)); } }, [cx - R, cy - R, cx + R, cy + R]); return this;
    }
    // chỗ nào có lớp trên nằm thì lớp dưới phải phẳng đúng mặt chuẩn, chừa thêm viền nhỏ
    xong() { const { than, cao, sang, zs, toi, zt } = this; for (let q = 0; q < than.length; q++) { if (toi[q] > -.25 && sang[q] > 0) zs[q] = Z2 - Z1; if (toi[q] > 0 && sang[q] <= .15) toi[q] = -.1; if (sang[q] > -.3 && than[q] > 0) cao[q] = Z1; if (sang[q] > 0 && than[q] <= .2) sang[q] = -.1; } return this; }
  }
  // mắt to tròn: lòng trắng là lớp sáng, con ngươi lớp tối có đốm sáng khoét xuống lớp sáng
  const mat = (T, cx, cy, r, o) => { o = o || {}; const nx = o.nx || 0, ny = o.ny || 0, u = o.lat ? -1 : 1, pr = r * (o.to || .8); T.sangLen(o.hinh ? o.hinh : tron(cx, cy, r)); const px = cx + nx, py = cy + ny; T.toiLen(tron(px, py, pr)); T.toiBo(tron(px + pr * .34 * (o.dom || 1), py + u * pr * .36, Math.max(.52, pr * .3))); if (pr > 2) T.toiBo(tron(px - pr * .34 * (o.dom || 1), py - u * pr * .4, Math.max(.44, pr * .16))); };
  const moc = (T, cx, cy, o) => { o = o || {}; const e = NET / .43, R = (o.R || 4.5) * Math.sqrt(e), r = 2.1 * e, w = Math.max(o.w || 3.2, R * .74); T.phan(hoa(1.4, tron(cx, cy, R), ong([[cx, cy, w], [cx, cy - (o.xuong || 6), w * 1.15]])), 3, { r: 1.2, ranh: 0, lo: 1 }); T.moc = tron(cx, cy, r); T.tai = [cx, cy, R, r]; };

  // ---------- Hoa văn nhỏ, nét 0,86 mm trở lên ----------
  let NET = .43; const vanh = (cx, cy, r, w) => { const f = kh((x, y) => w - Math.abs(hyp(x - cx, y - cy) - r), cx - r - w, cy - r - w, cx + r + w, cy + r + w); return f; };
  function hoiVan(T, cx, cy, r0, r1, m, bo) { // hồi văn vuông uốn quanh vòng, ô chẵn lẻ soi gương nhau
    const P = [[.07, 1], [.93, 1], [.93, 0], [.33, 0], [.33, .5], [.64, .5]]; for (let k = 0; k < m; k++) { if (bo && bo(k)) continue; const Q = (k % 2 ? P.map(([u, v]) => [1 - u, v]) : P).flatMap(([u, v], i, A) => { const e = A[i + 1]; if (!e || Math.abs(e[0] - u) < .4) return [[u, v]]; return [[u, v], [(u + e[0]) / 2, (v + e[1]) / 2]]; }).map(([u, v]) => { const a = (k + u) / m * TAU + Math.PI / 2, r = r0 + (r1 - r0) * v; return [cx + r * Math.cos(a), cy + r * Math.sin(a), NET]; }); T.sangLen(gay(Q), { h: .85, r: .3 }); }
  }
  const bong = (T, x, y, r) => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + x; T.sangLen(tron(x + r * 1.05 * Math.cos(a), y + r * 1.05 * Math.sin(a), r * .82), { h: .9, r: .6 }); } T.sangBo(tron(x, y, Math.max(.4, r * .42))); };
  const la = (x, y, a, d, w) => { const c = Math.cos(a), s = Math.sin(a); return ong([[x, y, w * .35], [x + c * d * .45, y + s * d * .45, w], [x + c * d, y + s * d, .22]]); };
  const xoay = (x, y, r, a, d, w) => ong(Array.from({ length: 11 }, (_, k) => { const t = a + d * k * .62, q = r * (1 - k / 12.5); return [x + q * Math.cos(t), y + q * Math.sin(t), w]; }));

  // ---------- Từng con ----------
  const LOAI = {
    rua: { ten: 'Rùa', ta: 'Mai hồi văn, đội nón lá', chu: 'Thọ', mau: ['#2f8f6b', '#f6dfa0', '#17302a'], ve(T, noi) {
      const my = -7.4; T.phan(hai(hoa(2, bau(16.2, 5.2, 7.8, 4.5, 34), tron(20.8, 8.6, 3))), 2.9, { r: 2.4 }); T.phan(hai(bau(13.2, my - 12.6, 5.8, 4.2, -50)), 2.8, { r: 2.2 }); T.phan(ong([[0, my - 13, 2.8], [1.6, my - 18.8, 1.2]]), 2.6, { r: 1.6 });
      for (const s of [1, -1]) for (const [a, b] of [[23.5, 9.8], [23, 6.6]]) T.khac(ong([[s * a, b, .36], [s * (a - 2.6), b - 1.2, .34]]), .8, .25);
      T.phan(tron(0, my, 17.6), 2.6, { r: 1.5 }); T.phan(tron(0, my, 16.2), Z1, { r: 1.2, sau: .9 });
      T.sangLen(vanh(0, my, 15.1, .5), { h: 1, r: .5 }); hoiVan(T, 0, my, 10.2, 13.45, 14, k => k < 2 || k > 11); T.chu(noi, 0, my - .4, 9.1);
      T.phan(hoa(4, bau(0, 14.6, 12.4, 9), bau(0, 10.4, 9.6, 6.6)), Z1, { r: 3 });
      for (const s of [1, -1]) mat(T, s * 5.5, 12.9, 4.1, { nx: -s * .4, ny: -.1 });
      T.khac(ong([[-2, 7.9, .45], [0, 6.8, .5], [2, 7.9, .45]]), 1, .3); for (const s of [1, -1]) T.khac(tron(s * .85, 10.2, .4), .8, .2);
      const non = dagiac([[-15.6, 20], [-7.8, 24.6], [0, 29.2], [7.8, 24.6], [15.6, 20], [8, 19.2], [0, 18.9], [-8, 19.2]], 1.3); T.phan(non, Z1, { r: 1.1, sau: 1.6 }); T.sangLen(tru(nay(non, -.7), tron(0, 30.2, 4.7)), { h: 1, r: .8 });
      for (const k of [-1, 0, 1]) T.sangBo(ong([[k * 5.4, 18, .32], [k * 2.2, 24.8, .3]])); moc(T, 0, 30.2, { xuong: 1, w: 3.6 });
    } },
    doi: { ten: 'Dơi', ta: 'Treo ngược, chữ vẫn xuôi', chu: 'Phúc', mau: ['#bf261f', '#f8d97f', '#2a1110'], ve(T, noi) { // treo ngược: móc lên thì chữ xuôi, lật lại thành "Phúc đảo"
      moc(T, 0, 26.4, { xuong: 6, w: 3.4 });
      for (const s of [1, -1]) T.phan(ong([[s * 3, 16, 1.7], [s * 3.3, 21.6, 1.9]]), 3, { r: 1.4 });
      const canh = tru(hoa(3, bau(15.4, 3, 8, 16.6, -6), bau(12, -6, 8, 7)), tron(19.4, 21.8, 5), tron(12.4, 22.8, 4.4), tron(25.8, 13.6, 5.2)); T.phan(hai(canh), 2.8, { r: 2.6 });
      for (const s of [1, -1]) for (const [a, b] of [[15.9, 18.6], [21.6, 16.4], [22.8, 8]]) T.khac(ong([[s * 18.2, -9, .5], [s * (a * .55 + 9.6), (b - 9) / 2, .42], [s * a, b - .6, .3]]), .75, .3);
      T.phan(tron(0, 4.6, 14.4), Z1, { r: 1.8 }); T.sangLen(vanh(0, 4.6, 12.8, .55), { h: 1, r: .5 });
      for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; T.sangLen(tron(11 * Math.cos(a), 4.6 + 11 * Math.sin(a), .52), { h: .75, r: .5 }); } T.chu(noi, 0, 4.6, 9.7);
      const ld = f => lat(f, 0, -14), tai = hoa(1.5, bau(9.2, -3.4, 4.1, 7.2, -20), tron(8.2, -7.4, 3.6)); T.phan(ld(hai(tai)), Z1, { r: 2 }); T.sangLen(ld(hai(bau(9.7, -2.6, 1.9, 4.2, -20))), { h: .8, r: .7 });
      T.phan(ld(hoa(3, bau(0, -14, 12, 9.2), bau(0, -16.4, 9.6, 7))), Z1, { r: 3 }); T.phan(ld(gop(ong([[-1.8, -6.4, 1.5], [-.9, -3.4, .9]]), ong([[1.2, -6.4, 1.5], [2.2, -3, .9]]))), 3, { r: .9, ranh: 0, lo: 2, gop: 1 });
      T.sangLen(ld(hoa(2.2, tron(-4.7, -13.6, 4.7), tron(4.7, -13.6, 4.7), bau(0, -17.4, 5.8, 3.7))), { r: .8 });
      for (const s of [1, -1]) { T.toiLen(tron(s * 4.5, -14.5, 2.95)); T.toiBo(tron(s * 4.5 - .95, -15.6, .8)); T.toiBo(tron(s * 4.5 + 1.1, -13.4, .46)); }
      T.toiLen(ld(bau(0, -15.9, 1.35, .9))); T.toiLen(ld(ong([[-2.4, -17.8, NET], [0, -18.9, NET], [2.4, -17.8, NET]])));
    } },
    huou: { ten: 'Hươu', ta: 'Gạc nảy lộc non', chu: 'Lộc', mau: ['#c8763a', '#fdf0d4', '#33201a'], ve(T, noi) { // gạc nảy lộc non
      moc(T, 0, 26.2, { xuong: 7, w: 3.4 });
      T.phan(hai(gop(ong([[5, 17, 2], [8.6, 22.4, 1.9], [9.4, 28.4, 1.7]]), ong([[8, 21.4, 1.7], [12.8, 23.6, 1.6], [15.4, 27, 1.5]]))), 3, { r: 1.6 });
      for (const s of [1, -1]) for (const [x, y, a] of [[9.4, 27.6, 112], [9.6, 27.4, 60], [15.2, 26.6, 82], [15.6, 26.2, 28], [11.2, 22.6, -30]]) { const f = la(s * x, y, (s > 0 ? a : 180 - a) * RAD, 5, 1.55); T.phan(nay(f, .55), Z1, { r: .8, ranh: .3 }); T.sangLen(f, { h: .9, r: .9 }); }
      T.phan(hai(bau(14.6, 12, 6.8, 3.9, 12)), Z1, { r: 2 }); T.sangLen(hai(bau(15.2, 12.1, 3.9, 1.75, 12)), { r: .6, h: .8 });
      T.phan(tron(15, -13, 3.8), 2.6, { r: 2.2 }); T.phan(hai(bau(9.4, -21.4, 6.4, 4.4, -6)), 2.9, { r: 2.2 }); T.khac(hai(ong([[10.4, -25.4, .34], [10, -22.8, .3]])), .8, .25);
      T.phan(hoa(4, bau(0, -9.4, 15, 12.6), tron(0, 1, 8)), Z1, { r: 3 });
      T.phan(hoa(5, bau(0, 11.4, 11.6, 9), bau(0, 6, 8, 5.8)), Z1, { r: 3 });
      T.sangLen(bau(0, 5, 5.7, 3.9), { r: .9 }); for (const s of [1, -1]) mat(T, s * 6, 11, 3.5, { nx: -s * .2, to: .85 });
      T.toiLen(bau(0, 6.6, 1.9, 1.25)); T.toiLen(ong([[-1.9, 3.8, NET], [0, 3, NET], [1.9, 3.8, NET]])); for (const [a, b, r] of [[-3, 17, .9], [3, 17, .9], [0, 15.4, .9]]) T.sangLen(tron(a, b, r), { h: .6, r: .5 });
      for (let k = 0; k < 8; k++) for (const s of [1, -1]) { const t = -90 + s * (17 + k * 16.6), a = t * RAD; T.sangLen(la(11.5 * Math.cos(a), -9.8 + 11.5 * Math.sin(a), (t + s * (90 + (k % 2 ? 34 : -30))) * RAD, 3.3, .95), { h: .85, r: .7 }); }
      T.chu(noi, 0, -9.9, 9.2); T.phan(hai(ong([[14.6, -3.4, 2.5], [14, -8, 2.6]])), 3.1, { r: 1.8 });
    } },
    coc: { ten: 'Cóc', ta: 'Ngồi ôm đồng xu', chu: 'Tài', mau: ['#6c9836', '#f8cf45', '#232d18'], ve(T, noi) {
      moc(T, 0, 21.4, { xuong: 8, w: 3.6 });
      T.phan(hai(bau(17, -7.6, 7, 9.8, 12)), Z1, { r: 3 }); for (const s of [1, -1]) for (const [a, b, r] of [[19.8, -3.4, 1.15], [21, -7.4, .85], [18.2, .6, .75]]) T.sangLen(tron(s * a, b, r), { h: .7, r: .6 });
      T.phan(hai(gop(ong([[15.4, -15.4, 2.4], [21.4, -17.8, 1.8]]), ong([[15.4, -15.8, 2.4], [18.2, -19.4, 1.8]]))), 2.5, { r: 1.6 });
      T.phan(hoa(6, bau(0, -4.8, 17, 13.8), bau(0, 6.4, 16.2, 9)), Z1, { r: 3.4 });
      for (const s of [1, -1]) { T.phan(tron(s * 9.2, 14, 6.2), Z1, { r: 2.2 }); mat(T, s * 9.2, 14.2, 4.8, { nx: -s * .6, ny: -.3, to: .76 }); }
      T.khac(ong([[-13.4, 7.4, .5], [-9, 5.2, .66], [0, 4.2, .74], [9, 5.2, .66], [13.4, 7.4, .5]]), 1.4, .4); for (const s of [1, -1]) T.khac(tron(s * 1.6, 9, .45), .8, .25);
      const dt = [0, -8.6]; T.phan(tron(...dt, 12.6), Z1, { r: 1, sau: 1.4 }); T.sangLen(vanh(...dt, 11.2, .95), { r: .7 }); for (let k = 0; k < 20; k++) { const a = (k + .5) / 20 * TAU; T.sangBo(ong([[10.9 * Math.cos(a), dt[1] + 10.9 * Math.sin(a), .27], [13 * Math.cos(a), dt[1] + 13 * Math.sin(a), .27]])); } T.chu(noi, dt[0], dt[1], 9.6);
      for (const s of [1, -1]) T.phan(gop(bau(s * 13.6, -13.4, 3.2, 4.6, s * 20), ong([[s * 12.6, -15.4, 1.6], [s * 10.2, -18.8, 1.4]]), ong([[s * 14, -16, 1.6], [s * 14, -20.2, 1.4]])), 3.1, { r: 1.6 });
    } },
    nghe: { ten: 'Nghê', ta: 'Con canh cổng, nay canh xe', chu: 'An', mau: ['#2b69a0', '#f8f0dc', '#12223a'], ve(T, noi) {
      moc(T, 0, 27.6, { xuong: 6, w: 3.6 });
      T.phan(gop(ong([[12, -15, 3.6], [18.8, -12, 4], [20.6, -5, 3.2], [17.4, 0, 1.2]]), ong([[18, -10, 3], [23.4, -8.4, 2.4], [24.6, -3.4, .9]])), Z1, { r: 2.2 }); T.sangLen(ong([[17.4, -12, .5], [20, -8.4, .95], [19.6, -3.8, .3]]), { h: .8, r: .6 });
      T.phan(hai(bau(9.8, -21.6, 6.6, 4.5, -5)), 2.9, { r: 2.2 }); for (const s of [1, -1]) for (const e of [-1.7, 1.7]) T.khac(ong([[s * 10 + e, -25.6, .34], [s * 10 + e * .8, -23, .3]]), .8, .25);
      T.phan(bau(0, -10.4, 14.6, 12.4), Z1, { r: 3 });
      for (const s of [1, -1]) for (const [x, y] of [[8.8, -.4], [13.4, 4.4], [15, 10.6], [13.2, 16.6], [5, 22.4]]) T.phan(tron(s * x, y, 5), Z1, { r: 1.7, sau: 1.3 }); for (const s of [1, -1]) for (const [x, y, a] of [[14, 3.4, -50], [16, 10.4, 0], [5.2, 23, 100]]) T.sangLen(xoay(s * (x + .3), y, 2.75, (s > 0 ? a : 180 - a) * RAD, s, NET), { h: .8, r: .35 });
      T.phan(hai(hoa(1.5, dagiac([[8, 17.4], [13.4, 16.4], [13, 23.6]], 1.6), tron(10.6, 18, 3))), Z1, { r: 1.6 }); T.sangLen(hai(dagiac([[10.4, 18.4], [12.3, 18], [12.2, 21.6]], .5)), { h: .8, r: .6 });
      T.phan(hoa(4, bau(0, 11.6, 11.4, 9), bau(0, 5.8, 9.4, 6)), Z1, { r: 2.6 });
      for (const s of [1, -1]) mat(T, s * 5.1, 11.6, 3.7, { nx: -s * .35, to: .79 });
      T.sangLen(hai(ong([[1.9, 17, .55], [4.6, 18.2, 1.15], [8.4, 17.4, .8], [10, 18.6, .3]])), { h: .85, r: .7 });
      T.sangLen(hoa(1.2, bau(-3.1, 5, 3.9, 2.9), bau(3.1, 5, 3.9, 2.9), bau(0, 7, 2.9, 2)), { r: .8 }); T.toiLen(hoa(.8, bau(0, 7.5, 2.3, 1.3), bau(0, 6.6, 1.1, 1))); T.toiLen(hai(ong([[0, 5.6, NET], [1.5, 3.9, NET], [4, 4.3, NET]])));
      T.sangLen(hai(dagiac([[2, 2], [3.9, 2], [3, 0]], .35)), { h: .85, r: .4 });
      T.phan(tron(0, -11.4, 12), Z1, { r: 1, sau: 1 }); T.sangLen(vanh(0, -11.4, 10.8, .55), { h: 1, r: .5 }); T.chu(noi, 0, -11.4, 9);
      T.phan(hai(ong([[14.4, -5, 2.7], [13.8, -10, 2.8]])), 3.1, { r: 1.8 });
    } },
    vit: { ten: 'Vịt áo chống nắng', ta: 'Trùm kín, đeo kính đen', bo: 'duong', chu: 'Né Nắng', mau: ['#d9528a', '#ffe08a', '#1d1a26'], ve(T, noi) { // trùm kín từ đầu tới chân, chừa kính đen với cái mỏ
      T.phan(hai(gop(ong([[5, -22, 2.4], [8.4, -25.4, 2.2]]), ong([[6, -22, 2.4], [4.4, -26, 2.2]]), ong([[6, -22, 2.4], [11.2, -23.4, 2]]))), Z1, { r: 1 }); T.sangLen(hai(gop(ong([[6, -22, 1.5], [8.4, -25.2, 1.4]]), ong([[6, -22, 1.5], [4.6, -25.6, 1.4]]), ong([[6, -22, 1.5], [11, -23.4, 1.2]]))), { r: .7 });
      T.phan(hoa(5, bau(0, -10.6, 15.6, 11.8), bau(0, -18.4, 13, 4)), Z1, { r: 2.6 });
      T.phan(hai(hoa(1.5, ong([[13, -4, 4], [18, -10.4, 3.4]]), tron(18.6, -11.6, 3))), 3, { r: 2 }); T.khac(hai(ong([[15.4, -11.6, .34], [20.6, -8.4, .34]])), .9, .25);
      T.phan(hoa(6, bau(0, 10.4, 15.6, 13), bau(0, 20, 7, 5)), Z1, { r: 3 }); T.khac(tru(bau(0, 8.4, 12.8, 10.6), bau(0, 8.4, 12, 9.8)), .8, .25);
      const mt = bau(0, 8.2, 10.8, 8.7); T.sangLen(mt, { r: 1 });
      const mo = hoa(2.4, bau(0, 2.6, 8.4, 2.7), bau(0, 4.8, 4, 2.7), bau(0, .6, 5, 2.2)); T.phan(nay(mo, .75), Z1, { r: .8, ranh: .3 }); T.sangLen(mo, { r: 1.2 }); T.toiLen(ong([[-6.9, 3.5, NET], [-3.4, 1.8, NET], [0, 1.5, NET], [3.4, 1.8, NET], [6.9, 3.5, NET]])); for (const k of [1, -1]) T.toiLen(bau(k * 1.5, 5.2, .5, .72, k * 20));
      T.toiLen(hai(hoa(1, bau(4.9, 10.2, 4.3, 3.5, -6), bau(6.4, 11.4, 2.6, 2.2)))); T.toiLen(ong([[-1.6, 11, .7], [1.6, 11, .7]])); for (const k of [1, -1]) T.toiBo(ong([[k * 4.9 - 1.9, 9.6, .42], [k * 4.9 - .1, 12.2, .42]]));
      for (const [x, y, r] of [[-10.6, 16.6, 1], [10.6, 17.2, 1.05], [-5.2, 20.6, .85], [5.8, 20.8, .8], [-16.2, -5.8, .8], [16, -6.2, .85], [-12, -15.6, .85], [12.2, -16.6, .85]]) bong(T, x, y, r);
      T.chu(noi, 0, -11.6, 9.4); moc(T, 0, 27, { xuong: 4, w: 3.6 });
    } },
    trau: { ten: 'Trâu mũ bảo hiểm', ta: 'Chạy chậm mà chắc', bo: 'duong', chu: 'Từ Từ', mau: ['#5a6285', '#ffd166', '#1b1d2b'], ve(T, noi) {
      T.phan(hai(bau(9.8, -22.4, 6.4, 4.4, -5)), Z1, { r: 2 }); T.sangLen(hai(giao(bau(9.8, -22.4, 5.4, 3.5, -5), dagiac([[0, -30], [20, -30], [20, -22.6], [0, -22.6]]))), { r: .8 }); T.sangBo(hai(ong([[9.8, -27, .36], [9.8, -21, .36]])));
      T.phan(ong([[12, -15.6, 2.2], [17.4, -14.4, 2.1], [18.6, -9.6, 2]]), 2.9, { r: 1.5 }); T.phan(hoa(1, tron(18.6, -8, 2.9), tron(18.4, -5.4, 2)), 3.2, { r: 1.6 });
      T.phan(bau(0, -11, 15.4, 12), Z1, { r: 3 });
      const sung = ong([[9, 13, 3.1], [16.4, 13.6, 2.9], [20.8, 18.4, 2.3], [20, 24.6, 1.2]]); T.phan(hai(nay(sung, .5)), Z1, { r: 1 }); T.sangLen(hai(sung), { r: 1.1 }); for (const k of [1, -1]) for (const [a, b, e, f] of [[14.6, 16.6, 15.8, 11], [19.4, 14, 17.6, 18.6]]) T.sangBo(ong([[k * a, b, .3], [k * e, f, .3]]));
      T.phan(hai(bau(15.4, 6.2, 5.8, 3, -20)), 2.9, { r: 1.8 });
      T.phan(hoa(6, bau(0, 10.6, 12.4, 10), bau(0, 2.6, 10.4, 6.6)), Z1, { r: 3 });
      T.sangLen(bau(0, 1.6, 9, 5.2), { r: 1 }); for (const k of [1, -1]) T.toiLen(bau(k * 3.8, 2.8, 1.25, 1.6, k * 18)); T.toiLen(ong([[-3.4, -.9, NET], [0, -1.8, NET], [3.4, -.9, NET]]));
      for (const k of [1, -1]) mat(T, k * 6, 10, 3.1, { nx: -k * .25, to: .84 });
      const mu = hoa(1, giao(bau(0, 14.2, 13.4, 12.6), dagiac([[-20, 15], [20, 15], [20, 40], [-20, 40]])), ong([[-12.6, 15.2, 1.4], [0, 14.4, 1.5], [12.6, 15.2, 1.4]])); T.phan(mu, Z1, { r: 1.4, sau: 1.4 }); T.sangLen(nay(mu, -.8), { r: 1.4 }); T.sangBo(ong([[-13, 17.4, .36], [0, 16.6, .36], [13, 17.4, .36]])); for (const k of [1, -1]) T.sangBo(ong([[k * 3.1, 17, .36], [k * 2.6, 22, .36], [k * 1.6, 27, .36]]));
      T.sangBo(tron(0, 28.6, 4.8)); moc(T, 0, 29.4, { xuong: 3, w: 3.6 }); T.chu(noi, 0, -13.2, 9.7);
    } },
    ca: { ten: 'Cá trê lội nước', ta: 'Cho mùa đường ngập', bo: 'duong', chu: 'Lội', mau: ['#2f7f9e', '#fff0c9', '#14252e'], ve(T, noi) { // cho mùa đường ngập
      const than = hoa(9, bau(0, 7, 17, 11.6), bau(0, -5, 13, 11.4), bau(0, -15.6, 5.4, 6)), song = d => ong(Array.from({ length: 15 }, (_, i) => [-14 + i * 2, d + (i % 2 ? .8 : -.8), .7]));
      T.phan(hai(hoa(1.6, bau(5.8, -23.2, 3.9, 7.2, 38), bau(1.6, -19.4, 2.4, 3.4))), Z1, { r: 1.8 }); T.sangLen(hai(gop(ong([[4.4, -21.4, .5], [8, -26.2, .3]]), ong([[3, -22.4, .5], [4.8, -27, .3]]))), { h: .8, r: .4 }); // đuôi
      T.phan(hai(hoa(1.2, bau(16.2, -5.8, 6.6, 3.9, -38), bau(17.6, -9.4, 4.6, 2.6, -50))), 2.9, { r: 1.8 }); for (const k of [1, -1]) for (const [a, b] of [[20.4, -7.6], [19.4, -11.6]]) T.khac(ong([[k * a, b, .36], [k * (a - 4), b + 3, .32]]), .8, .25); // vây
      T.phan(ong([[12, 15, 2], [14.2, 21, 2], [14, 27.4, 2]]), Z1, { r: 1 }); T.sangLen(giao(ong([[12, 15, 1.3], [14.2, 21, 1.3], [14, 27.4, 1.3]]), dagiac([[8, 22.4], [22, 22.4], [22, 30], [8, 30]])), { r: .8 }); // ống thở
      T.phan(than, Z1, { r: 3.2 });
      const kinh = hoa(1.4, bau(-5.5, 11.2, 6.1, 5.3), bau(5.5, 11.2, 6.1, 5.3)); T.phan(nay(kinh, 1.5), Z1, { r: 1, sau: 1.2 }); T.sangLen(nay(kinh, .5), { r: .8 }); for (const k of [1, -1]) { const x = k * 5.2, y = 11; T.toiLen(tron(x, y, 3.3)); T.toiBo(tron(x + 1.1, y + 1.2, .95)); T.toiBo(tron(x - 1.2, y - 1.4, .5)); }
      T.khac(ong([[-12.4, 4.4, .5], [-7, 1.6, .74], [0, .8, .84], [7, 1.6, .74], [12.4, 4.4, .5]]), 1.5, .4);
      for (const k of [1, -1]) { T.phan(ong([[k * 12, 3.4, 1.7], [k * 17.4, 1.8, 1.65], [k * 20.8, 4.4, 1.6], [k * 20.6, 9, 1.5]]), 3.2, { r: 1.2, sau: .8 }); T.phan(ong([[k * 9.4, 1.4, 1.45], [k * 13.2, -2.6, 1.35], [k * 13, -7.2, 1.25], [k * 10.6, -10, 1.15]]), 3.2, { r: .9, sau: .8 }); } // râu
      T.chu(noi, 0, -7.8, 7.7); moc(T, 0, 26, { xuong: 6, w: 3.6 });
    } },
  };
  // Dựng một con. tl: tỉ lệ so với bản vẽ gốc, line: bề rộng đường nhựa, kb: bậc lưới, chu: chữ trên bụng
  function truong(id, o) { const tl = o.tl, T = new Tam(37, o.kb || 9); NET = Math.max(.43, o.line * 1.02) / tl; LOAI[id].ve(T, o.chu); T.lo(T.moc); T.tl = tl; T.net.push(['Viền và mắt', 2 * NET * tl]); return T.xong(); }
  function khoi(T, tol) { // ba khối kín xếp chồng: thân, sáng, tối
    const vat = (x, y) => { const g = T.g * T.tl, E = T.E * T.tl, q = Math.round((y + E) / g) * T.n + Math.round((x + E) / g); return clamp(.42 - T.than[q] * T.tl, 0, .45); }; // vát mép đáy cho êm tay, khỏi loe lớp đầu
    const lam = (S, Z, nen, nhom, ten) => { let co = false; const s = new Float32Array(S.length); for (let q = 0; q < s.length; q++) { s[q] = S[q] * T.tl; if (S[q] > 0) co = true; } return co ? { nhom, mau: nhom, ten, m: O.khoi({ n: T.n, k: T.kb, g: T.g * T.tl, E: T.E * T.tl, S: s, Z }, () => nen, 0, tol || .05, Object.assign({ thap: .2 }, nen ? { mep: .46, tam: .8 } : { mep: .48, tam: 1.6, day: vat })) } : null; };
    return [lam(T.than, T.cao, 0, 'than', 'than'), lam(T.sang, T.zs, Z1, 'sang', 'chu va mat'), lam(T.toi, T.zt, Z2, 'toi', 'mat den')].filter(Boolean);
  }

  // ---------- Bản vẽ ----------
  const chep = T0.chep, GAN = { than: 0, sang: 1, toi: 2 }, XE = { may: { ten: 'Xe máy', tl: 85, ta: 'Cao chừng 5 cm, gọn trong túi' }, oto: { ten: 'Ô tô', tl: 100, ta: 'Cao chừng 6 cm, nét dày hơn' } }, NHOM = { chu: 'Mỗi con ôm một chữ', duong: 'Bộ đi đường' };
  const GOC = { mon: 'con', ten: 'Dơi Phúc', tenTheo: '', con: 'doi', tl: XE.may.tl, chu: { bat: true, noi: 'Phúc', phong: 'tay', dam: false, co: 100 }, them: '', may: Object.assign(chep(T0.MAY), { lop: .16 }), cuon: LOAI.doi.mau, gan: GAN };
  const BANG = { 'do-vang': { ten: 'Đỏ vàng', cuon: ['#bf261f', '#f8d97f', '#2a1110'] }, 'ngoc-kem': { ten: 'Xanh ngọc', cuon: ['#2f8f6b', '#f6dfa0', '#17302a'] }, 'lam-kem': { ten: 'Lam gốm', cuon: ['#2b69a0', '#f8f0dc', '#12223a'] }, 'hong-kem': { ten: 'Hồng', cuon: ['#d9528a', '#ffe08a', '#1d1a26'] }, 'trang-den': { ten: 'Đen trắng', cuon: ['#26282b', '#f4f4f1', '#26282b'] }, 'cam-kem': { ten: 'Cam đất', cuon: ['#c8763a', '#fdf0d4', '#33201a'] } };
  const BO = Object.keys(LOAI).map(k => { const L = LOAI[k], n = L.bo === 'duong' ? L.ten : L.ten + ' ' + L.chu; return { id: 'con-' + k, con: k, nhom: L.bo || 'chu', ta: L.ta || (L.bo === 'duong' ? 'Chữ ' + L.chu : ''), d: { ten: n, con: k, chu: { noi: L.chu.replace(' ', L.chu.length > 5 ? '\n' : ' ') }, cuon: L.mau } }; });
  const tron1 = (goc, sua) => { const o = {}; for (const k in goc) { const a = goc[k], b = sua ? sua[k] : undefined; if (Array.isArray(a)) o[k] = chep(Array.isArray(b) ? b : a); else if (a && typeof a === 'object') o[k] = tron1(a, b && typeof b === 'object' ? b : {}); else o[k] = b === undefined || b === null || typeof b !== typeof a || (typeof b === 'number' && !isFinite(b)) ? a : b; } return o; };
  const chuChinh = d => { const u = Object.assign({}, GOC.chu, d.chu); return u.bat ? (u.noi || '').replace(/\s+/g, ' ').trim() : ''; }, tenCon = k => LOAI[k].ten;
  const datTen = d => { const b = BO.find(x => x.id === d.tenTheo); if (b && b.con !== d.con) d.tenTheo = 'con-' + d.con; return H.datTen(d, BO, chuChinh, (q, c) => c ? tenCon(d.con) + ' ' + c : tenCon(d.con)); }, tenGoc = d => 'con-' + d.con;
  function chuan(d) {
    d = d || {}; const o = tron1(GOC, d); o.mon = 'con'; if (!LOAI[o.con]) o.con = 'doi'; o.tl = clamp(Math.round(o.tl), 70, 150); o.chu.co = clamp(o.chu.co, 50, 130); if (!d.cuon) o.cuon = LOAI[o.con].mau.slice();
    o.cuon = o.cuon.filter(x => typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x)).slice(0, 8).map(x => x.toLowerCase()); if (!o.cuon.length) o.cuon = LOAI[o.con].mau.slice(); for (const k in GAN) { const v = d.gan && Number.isInteger(d.gan[k]) ? d.gan[k] : GAN[k]; o.gan[k] = clamp(v, 0, o.cuon.length - 1); } o.tenTheo = H.tenTheoCu(d, o, BO); return datTen(o);
  }
  const lay = id => chuan((BO.find(b => b.id === id) || BO[0]).d), chuKhac = d => [...new Set(String(d.them || '').split('\n').map(s => s.trim()).filter(Boolean))].filter(s => s !== chuChinh(d)).slice(0, 11);
  function mon(d) { const L = [{ id: 'con-0', loai: 'con', chu: d.chu }]; (d.themChu || chuKhac(d).map(noi => Object.assign({}, d.chu, { noi }))).forEach((u, i) => L.push({ id: 'con-' + (i + 1), loai: 'con', chu: Object.assign({ bat: true }, u), goc: u.goc || u.noi })); for (const x of L) { const c = (x.goc || '').replace(/\s+/g, ' ').trim(); x.ten = x.id === 'con-0' ? d.ten : tenCon(d.con) + ' ' + c; x.file = x.id === 'con-0' ? '' : tenCon(d.con) + ' ' + c; } return L; }
  function dungMon(d, x, q) { const T = truong(d.con, { tl: d.tl / 100, line: d.may.line, kb: q.kb, chu: x.chu }), t = T.tl; return { parts: khoi(T, q.tol), net: T.net.map(([a, b]) => [a, a[0] === 'C' ? b * t : b]), note: T.loi ? [`Bộ chữ vẽ tay chưa có ký tự “${T.loi}”. Đổi sang kiểu chữ khác.`] : [], cham: !!T.cham, tai: T.tai.map(v => v * t) }; }
  // Xếp kín bàn thành hàng thẳng. b: hộp bao một con; thap: chừa góc trái phía sau cho Prime tower
  function xepKin(b, bx, by, thap) { const le = 4, khe = 2.4, D = b.x + khe, A = b.y + khe, m = Math.floor((by - 2 * le + khe) / A), k = Math.floor((bx - 2 * le + khe) / D), L = []; for (let j = 0; j < m; j++) for (let i = 0; i < k; i++) { const x = (i - (k - 1) / 2) * D, y = (j - (m - 1) / 2) * A; if (thap && x - b.x / 2 < -bx / 2 + 56 && y + b.y / 2 > by / 2 - 44) continue; L.push({ x, y }); } return L; }
  return { LOAI, GOC, GAN, XE, NHOM, BANG, BO, Tam, truong, khoi, chuan, lay, datTen, tenGoc, chuKhac, mon, dungMon, soCuon: T0.soCuon, xepKin, Z0, Z1, Z2, Z3 };
})();
if (typeof module !== 'undefined') module.exports = Con;
