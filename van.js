// Vân trên cánh hoa. Mỗi kiểu là một hàm trả về độ nổi 0..1 tại điểm p trên cánh trải phẳng.
// p: x dọc cánh (mm), y ngang (mm), s = y / nửa bề rộng, t = x / chiều dài, d = khoảng cách tới mép (mm), w = nửa bề rộng (mm).
// Nét nào sát nhau quá mức đầu phun đi được thì tự mờ dần, nên vân dày tới đâu cũng in ra nét.
var Van = (function () {
  'use strict';
  const H = typeof module === 'undefined' ? Hinh : require('./hinh.js'), { TAU, clamp, mix, smooth } = H;
  const bump = (d, h) => { const q = d / h; return q >= 1 ? 0 : q < .3 ? 1 : .5 + .5 * Math.cos(Math.PI * (q - .3) / .7); }; // lưng nét: phẳng ở giữa, bo hai bên
  const hash = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };

  const KIEU = {
    'khong': () => () => 0,
    // Gân sen: chạy dọc, chụm về đầu cánh
    'sen': (c, v, sp) => { const m = Math.max(1, Math.round(v.so / 2)), D = 1 / (m + .42), h = v.rong / 2; return p => { const u = p.s / D, k = Math.round(u), a = Math.abs(k); if (a > m) return 0; let g = D * p.w, q = a; if (q) while (!(q & 1)) { g *= 2; q >>= 1; } else g = 1e3; const f = smooth(sp * .82, sp * 1.2, g); return f ? f * bump(Math.abs(u - k) * D * p.w, h) : 0; }; },
    // Gân quạt: tỏa từ gốc, càng ra ngoài càng chẻ đôi
    'quat': (c, v, sp) => {
      const og = c.half * c.eo / 100 * .55 + 3, L = c.spine.L; let far = .2; for (let i = 0; i <= 40; i++) { const t = i / 40; far = Math.max(far, Math.atan2(c.half * Canhw(c, t), t * L + og)); }
      const m = Math.max(1, Math.round(v.so / 4)), D = far / (m + .3), h = v.rong / 2, grow = Math.max(9, L * .2), R = [0]; for (let l = 1; l <= 3; l++) R.push(sp * 2.5 * Math.pow(2, l - 1) / D);
      return p => { const r = Math.hypot(p.x + og, p.y), a = Math.atan2(p.y, p.x + og) + .018 * Math.sin(r * .13 + p.s * 2); let best = 0;
        for (let l = 0; l <= 3; l++) { if (r < R[l]) break; const E = D / Math.pow(2, l), u = a / E, b = Math.floor(u); for (let k = b; k <= b + 1; k++) { if (l && !(k & 1)) continue; if (Math.abs(k * E) > far * 1.02) continue; let at = k * E, z = 1; if (l) { const par = (k > 0 ? k - 1 : k + 1) * E, g = smooth(R[l], R[l] + grow, r); at = mix(par, at, g); z = smooth(R[l], R[l] + 3, r); } const e = z * bump(Math.abs(a - at) * r, h * (l ? .92 : 1)); if (e > best) best = e; } }
        return best * smooth(sp * .75, sp * 1.1, D * r); }; },
    // Gân lá: sống giữa, gân phụ xiên hai bên cong về đầu cánh
    'la': (c, v, sp) => { const L = c.spine.L, E = Math.max(sp * 1.35, L / (Math.max(2, v.so / 2) + .6)), h = v.rong / 2, co = .95; return p => { const a = Math.abs(p.y), u = (p.x - a * co - a * a / c.half * .22) / E + (p.y < 0 ? .5 : 0), k = Math.round(u); if (k < -1) return 0; const sl = 1 / Math.hypot(1, co + a / c.half * .44); return bump(Math.abs(u - k) * E * sl, h * mix(1.1, .9, clamp(a / c.half, 0, 1))) * smooth(-.6, .1, u); }; },
    // Gợn theo mép: các đường song song với viền cánh
    'gon': (c, v, sp) => { const E = Math.max(sp * 1.25, c.half / (Math.max(2, v.so / 2) + .5)), h = v.rong / 2; return p => { const u = p.d / E, k = Math.round(u); return k < 1 ? 0 : bump(Math.abs(u - k) * E, h); }; },
    // Vảy rồng: các vảy tròn gối nhau, đỉnh vảy hướng ra đầu cánh
    'vay': (c, v, sp) => { const R = Math.max(2.6, c.half * 2 / Math.max(3, v.so) * .78), dy = R * 1.7, dx = R * .85; return p => { const j0 = Math.floor(p.x / dx) + 1; let z = 0; for (let j = j0; j >= j0 - 3; j--) { const off = (j & 1) * .5, k = Math.round(p.y / dy - off), e = Math.hypot(p.x - j * dx, p.y - (k + off) * dy), q = e / R; if (q >= 1) continue; const lip = smooth(0, .75, (1 - q) * R), h = (.25 + .75 * q * q) * lip; z = Math.max(z, h); if (lip > .99) break; } return z; }; },
    // Trám bông: ô thoi phồng kiểu chần bông
    'tram': (c, v, sp) => { const E = Math.max(3, c.half * 2 / Math.max(3, v.so) * 1.25), g = Math.max(.28, v.rong * .3); return p => { const a = (p.x + p.y * 1.25) / E, b = (p.x - p.y * 1.25) / E, u = Math.abs(a - Math.round(a)) * E * .625, w = Math.abs(b - Math.round(b)) * E * .625, e = Math.min(u, w); return e < g ? 0 : Math.pow(clamp((e - g) / (E * .3 - g), 0, 1), .55); }; },
    // Hạt: chấm tròn xếp so le
    'cham': (c, v, sp) => { const E = Math.max(sp + .7, c.half * 2 / Math.max(3, v.so)), r = Math.max(.5, Math.min(E * .36, v.rong * .9)); return p => { const j = Math.round(p.x / (E * .866)); let z = 0; for (let q = j - 1; q <= j + 1; q++) { const o = (q & 1) * .5, k = Math.round(p.y / E - o), e = Math.hypot(p.x - q * E * .866, p.y - (k + o) * E) / r; if (e < 1) z = Math.max(z, Math.sqrt(1 - e * e)); } return z; }; },
    // Mạng gân: ô lưới tự nhiên như gân cánh chuồn
    'mang': (c, v, sp) => { const E = Math.max(sp * 1.9, c.half * 2 / Math.max(3, v.so) * 1.35), h = v.rong / 2; return p => { const u = p.x / (E * 1.35), w = p.y / E, i = Math.floor(u), j = Math.floor(w); let a = 1e9, b = 1e9, ax = 0, ay = 0, bx = 0, by = 0; for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) { const X = (i + q + .15 + .7 * hash(i + q, j + r)) * E * 1.35, Y = (j + r + .15 + .7 * hash(j + r + 7, i + q + 3)) * E, e = Math.hypot(p.x - X, p.y - Y); if (e < a) { b = a; bx = ax; by = ay; a = e; ax = X; ay = Y; } else if (e < b) { b = e; bx = X; by = Y; } } const l = Math.hypot(ax - bx, ay - by) || 1; return bump((b * b - a * a) / (2 * l), h); }; },
    // Nếp lụa: gợn mềm tỏa từ gốc
    'nep': (c, v) => { const og = c.half * c.eo / 100 * .5 + 4, m = Math.max(2, v.so); return p => { const a = Math.atan2(p.y, p.x + og), r = Math.hypot(p.x + og, p.y); return .5 + .5 * Math.cos(a * m * 1.9 + .5 * Math.sin(r * .11)); }; },
    // Ảnh tự tải lên: chỗ đậm thì nổi
    'anh': (c, v) => { const A = v.anh; if (!A || !A.d) return () => 0; const L = c.spine.L, z = (v.phong || 100) / 100, k = Math.max(L / A.h, 2 * c.half / A.w) * z; return p => { const u = p.y / k + A.w / 2, w = A.h / 2 - (p.x - L * .52) / k; if (u < 1 || w < 1 || u > A.w - 2 || w > A.h - 2) return 0; const i = u | 0, j = w | 0, f = u - i, g = w - j, o = j * A.w + i, d = A.d; return ((d[o] * (1 - f) + d[o + 1] * f) * (1 - g) + (d[o + A.w] * (1 - f) + d[o + A.w + 1] * f) * g) / 255; }; },
  };
  const Canhw = (c, t) => (typeof module === 'undefined' ? Canh : require('./canh.js')).halfWidth(c, t);

  // Ghép vân, gân giữa, viền mép và giọt sương thành hàm nổi cho cả hai mặt cánh
  function make(c, line) {
    const v = c.van, sp = v.rong + Math.max(.45, line * 1.15), fn = (KIEU[v.kieu] || KIEU.khong)(c, v, sp), out = [0, 0], hai = v.mat, L = c.spine.L, most = Math.max(.2, c.day1 - line * 2); // khắc chìm luôn chừa lại ít nhất hai đường nhựa
    const cao = v.chim ? -Math.min(v.cao, most) : v.cao, tu = v.tu / 100, den = v.den / 100, g = c.giua, e = c.vien, drops = [];
    if (c.suong) { const r = H.rng(c.hat * 31 + 5); for (let i = 0; i < c.suong; i++) { const t = .28 + .52 * r(), s = (r() - .5) * 1.25, w = c.half * Canhw(c, t); drops.push([t * L, s * w, 1.3 + 1.5 * r()]); } }
    return p => {
      let z = 0; if (cao && v.kieu !== 'khong') { const f = smooth(tu - .06, tu + .1, p.t) * (1 - smooth(den - .12, den + .04, p.t)) * smooth(.25, 1.3, p.d - (e.cao ? e.rong * .8 : 0)); if (f > 0) z = cao * f * fn(p); }
      if (g.cao) { const b = mix(g.rong, Math.max(line * 2, g.rong * .5), p.t) / 2, y = Math.abs(p.y); if (y < b * 1.6) { const f = smooth(-.05, .06, p.t) * (1 - smooth(.86, 1, p.t)) * smooth(.2, 1.2, p.d), k = g.cao * f * bump(y, b * 1.15); if (g.cao > 0 ? k > z : k < z) z = k; } }
      let a = hai === 'ngoai' ? 0 : z, b = hai === 'trong' ? 0 : z;
      if (e.cao && p.d < e.rong) { const q = p.d / e.rong * 2 - 1, k = e.cao * Math.sqrt(Math.max(0, 1 - q * q)); if (k > a) a = k; if (e.hai && k > b) b = k; }
      for (const o of drops) { const q = (p.x - o[0]) * (p.x - o[0]) + (p.y - o[1]) * (p.y - o[1]), r = o[2]; if (q < r * r) a = Math.max(a, Math.sqrt(r * r - q) * .85); }
      out[0] = a; out[1] = b; return out;
    };
  }
  return { KIEU, make, bump, hash };
})();
if (typeof module !== 'undefined') module.exports = Van;
