// Móc khóa: thu mặt treo về cỡ bỏ túi. Hoa văn vẽ lại bằng mm thật để nét nào cũng đủ rộng cho đầu phun, không phóng nhỏ bản to.
// Hệ của móc: x sang phải, y lên trên, z ra phía người xem, mặt lưng ở z = 0. In ngửa, nền xong hẳn rồi mới tới nét nổi.
var Moc = (function () {
  'use strict';
  const node = typeof module !== 'undefined', H = node ? require('./hinh.js') : Hinh, N = node ? require('./net.js') : Net, O = node ? require('./noi.js') : Noi, T = node ? require('./treo.js') : Treo;
  const { TAU, RAD, clamp, mix, smooth } = H, CHIM = .2; // CHIM: phần chân nét gọt bỏ để chân nét đứng gọn trên nền

  // ---------- Hình bao: thân + tai móc nối bằng góc bo ----------
  const hoaTron = (a, b, k) => { const h = clamp(.5 + .5 * (a - b) / k, 0, 1); return mix(b, a, h) + k * h * (1 - h); };
  const EM = { mai: 20, cuc: 16, bat: 14, vuong: 6 }, bang0 = {}; // hình có góc hay khía thì làm êm thêm cho khỏi cấn tay
  function bk1(hinh) { if (bang0[hinh]) return bang0[hinh]; const f = T.bao(hinh, 1), m = 720, e = EM[hinh] || 0, L = []; for (let i = 0; i < m; i++) { let a = 0, w = 0; for (let k = -e; k <= e; k++) { const q = Math.exp(-3 * (k / (e || 1)) ** 2); a += q * f((i + k) / m * TAU); w += q; } L.push(a / w); } return bang0[hinh] = L; }
  const bao = (hinh, R) => { if (hinh === 'tron') return () => R; const L = bk1(hinh); return t => { const u = ((t / TAU) % 1 + 1) % 1 * 720, i = u | 0, f = u - i; return R * (L[i] * (1 - f) + L[(i + 1) % 720] * f); }; };
  // trong(góc, sâu): điểm trên tia đó cách mép nền đúng `sâu` mm theo phương vuông góc với mép
  const bangHe = {}; function he(hinh) { if (bangHe[hinh]) return bangHe[hinh]; const f = bao(hinh, 1), L = [], m = 360, e = .01, A = Array.from({ length: m }, (_, i) => { const a = i * RAD; return Math.hypot(1, (f(a + e) - f(a - e)) / (2 * e) / f(a)); }); for (let i = 0; i < m; i++) { let x = 1; for (let k = -9; k <= 9; k++) x = Math.max(x, A[(i + k + m) % m]); L.push(x); } return bangHe[hinh] = L.map((_, i) => { let s = 0; for (let k = -6; k <= 6; k++) s += L[(i + k + m) % m]; return s / 13; }); }
  const trong = (hinh, R) => { const f = bao(hinh, R); if (hinh === 'tron') return (a, sau) => R - sau; const L = he(hinh); return (a, sau) => { const u = ((a / RAD) % 360 + 360) % 360, i = u | 0, t = u - i; return f(a) - sau * (L[i] * (1 - t) + L[(i + 1) % 360] * t); }; };
  function than(hinh, R) { // khoảng cách có dấu tới mép thân, > 0 là trong
    const bk = bao(hinh, R); if (hinh === 'tron') return (x, y) => R - Math.hypot(x, y);
    return (x, y) => { const p = Math.hypot(x, y); if (p < R * .25) return R * .6; const a = Math.atan2(y, x), r = bk(a), e = .004, g = (bk(a + e) - bk(a - e)) / (2 * e * p); return (r - p) / Math.hypot(1, g); };
  }
  function taiMoc(d, R) { // các tai: tâm lỗ, bán kính lỗ, bán kính ngoài
    const bk = bao(d.nen.hinh, R), t = d.tai, L = [{ x: 0, y: bk(Math.PI / 2) + t.lo / 2 + .2, lo: t.lo / 2, ra: t.lo / 2 + t.thanh }]; if (t.duoi) L.push({ x: 0, y: -(bk(-Math.PI / 2) + 1.4), lo: 1.2, ra: 3 }); return L;
  }
  function bienDang(S, x0, y0) { // lần theo mép S = 0, ngược chiều kim đồng hồ, trả về [x, y, nx, ny] với n hướng ra ngoài
    const e = .01, gr = (x, y) => { const a = (S(x + e, y) - S(x - e, y)) / (2 * e), b = (S(x, y + e) - S(x, y - e)) / (2 * e), l = Math.hypot(a, b) || 1; return [a / l, b / l, l]; }, ve = (x, y) => { for (let k = 0; k < 6; k++) { const g = gr(x, y), s = S(x, y) / g[2]; x -= g[0] * s; y -= g[1] * s; if (Math.abs(s) < 1e-5) break; } return [x, y]; };
    let p = ve(x0, y0); const P = [p], h = .5; for (let k = 0; k < 4000; k++) { let g = gr(p[0], p[1]); const m = [p[0] + g[1] * h / 2, p[1] - g[0] * h / 2]; g = gr(m[0], m[1]); p = ve(p[0] + g[1] * h, p[1] - g[0] * h); if (k > 8 && Math.hypot(p[0] - P[0][0], p[1] - P[0][1]) < h * .75) break; P.push(p); }
    return P.map(([x, y]) => { const g = gr(x, y); return [x, y, -g[0], -g[1]]; });
  }

  // ---------- Chia tam giác cho mặt phẳng có lỗ (cắt tai) ----------
  function catTai(vong) { // vong[0] là vòng ngoài ngược chiều kim đồng hồ, còn lại là lỗ thuận chiều. Mỗi điểm [x, y, số đỉnh]
    const A = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); let P = vong[0].slice();
    const caiNhau = (a, b, c, d) => A(a, b, c) * A(a, b, d) < 0 && A(c, d, a) * A(c, d, b) < 0;
    for (const L of vong.slice(1)) { let best = null; for (let i = 0; i < L.length; i += 2) for (let j = 0; j < P.length; j++) { const l = Math.hypot(L[i][0] - P[j][0], L[i][1] - P[j][1]); if (!best || l < best[0]) { let ok = true; for (const V of [L, P]) for (let k = 0; k < V.length && ok; k++) if (caiNhau(L[i], P[j], V[k], V[(k + 1) % V.length])) ok = false; if (ok) best = [l, i, j]; } } const [, i, j] = best; P = [...P.slice(0, j + 1), ...L.slice(i), ...L.slice(0, i + 1), ...P.slice(j)]; }
    const F = [], n = P.length, sau = P.map((_, i) => (i + 1) % n), tr = P.map((_, i) => (i + n - 1) % n), loi = i => A(P[tr[i]], P[i], P[sau[i]]), lom = new Set(P.map((_, i) => i).filter(i => loi(i) <= 1e-12)); let i = 0, con = n, dem = 0;
    while (con > 3 && dem < con * 2 + 4) {
      const a = P[tr[i]], b = P[i], c = P[sau[i]]; let ok = A(a, b, c) > 1e-12; if (ok) for (const k of lom) { if (k === tr[i] || k === i || k === sau[i]) continue; const q = P[k]; if (q[2] === a[2] || q[2] === b[2] || q[2] === c[2]) continue; if (A(a, b, q) >= -1e-12 && A(b, c, q) >= -1e-12 && A(c, a, q) >= -1e-12) { ok = false; break; } }
      if (!ok) { i = sau[i]; dem++; continue; } F.push(a[2], b[2], c[2]); const p = tr[i], s = sau[i]; sau[p] = s; tr[s] = p; lom.delete(i); for (const k of [p, s]) if (lom.has(k) && loi(k) > 1e-12) lom.delete(k); con--; dem = 0; i = sau[s];
    } F.push(P[tr[i]][2], P[i][2], P[sau[i]][2]); return F;
  }

  // Khối nền từ các vòng biên dạng: vát đáy, bo tròn mép trên, lỗ cũng bo. z0: đáy (có khắc lưng thì nền bắt đầu từ trên lớp khắc)
  function khoiNen(V, tai, t, z0) {
    const pos = [], F = [], bo = Math.min(.9, t * .35), vat = .5, B = []; for (let k = 0; k <= 4; k++) { const a = k / 4 * Math.PI / 2; B.push([bo * (1 - Math.cos(a)), t - bo + bo * Math.sin(a)]); } const duoi = z0 > 0 ? [[0, z0]] : [[vat, 0], [0, vat]], ho = Math.min(.6, t * .25), Bl = [0, 1, 2, 3].map(k => { const a = k / 3 * Math.PI / 2; return [ho * (1 - Math.cos(a)), t - ho + ho * Math.sin(a)]; });
    const vong = (n, f) => { const o = pos.length / 3; for (let i = 0; i < n; i++) pos.push(...f(i)); return o; }, noi = (a, b, n, dao) => { for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (dao) F.push(a + j, a + i, b + i, a + j, b + i, b + j); else F.push(a + i, a + j, b + j, a + i, b + j, b + i); } }, at = o => [pos[o * 3], pos[o * 3 + 1], o];
    const n = V.length, ngoai = duoi.concat(B).map(([w, z]) => vong(n, i => [V[i][0] - V[i][2] * w, V[i][1] - V[i][3] * w, z])); for (let k = 0; k + 1 < ngoai.length; k++) noi(ngoai[k], ngoai[k + 1], n);
    const m = 40, lo = tai.map(q => duoi.map(([w, z]) => [w ? .4 : 0, z ? z0 > 0 ? z : .4 : 0]).concat(Bl).map(([w, z]) => vong(m, i => { const a = i / m * TAU, r = q.lo + w; return [q.x + r * Math.cos(a), q.y + r * Math.sin(a), z]; }))); for (const L of lo) for (let k = 0; k + 1 < L.length; k++) noi(L[k], L[k + 1], m, true);
    const day = (o, k) => Array.from({ length: k }, (_, i) => at(o + i)), nap = (a, L) => catTai([day(a, n), ...L.map(o => day(o, m).reverse())]);
    F.push(...nap(ngoai[ngoai.length - 1], lo.map(L => L[L.length - 1]))); const D = nap(ngoai[0], lo.map(L => L[0])); for (let i = 0; i < D.length; i += 3) F.push(D[i], D[i + 2], D[i + 1]);
    return { pos: Float32Array.from(pos), idx: Uint32Array.from(F) };
  }

  // ---------- Bảo đảm in được: khe hẹp hơn `khe` thì lấp, nét hẹp hơn `net` thì gọt ----------
  function chuanNet(F, net, khe) { // gọt đầu nét nhọn trước rồi mới lấp khe, nên không còn khe nào hẹp như sợi tóc
    const { n, g, S, Z } = F, rk = khe / 2 / g + .5, rn = net / 2 / g - .3, M = new Uint8Array(n * n); let co = false; for (let i = 0; i < M.length; i++) if (S[i] > 0) { M[i] = 1; co = true; } if (!co) return F;
    if (net > 0) { const day = N.edt(n, n, i => !M[i]), xa = N.edt(n, n, i => day[i] >= rn * rn); for (let i = 0; i < M.length; i++) { const s = (rn + .8 - Math.sqrt(xa[i])) * g; if (s < S[i]) { S[i] = s; if (s <= 0) M[i] = 0; } } }
    const ra = N.edt(n, n, i => M[i]), vao = N.edt(n, n, i => ra[i] > rk * rk), them = []; for (let i = 0; i < M.length; i++) { if (ra[i] > rk * rk) continue; const s = Math.sqrt(vao[i]) - rk - .5; if (s > 0 && !M[i]) them.push(i); if (s * g > S[i]) S[i] = s * g; }
    if (them.length) { const w = Math.ceil(rk) + 1, Z0 = them.map(i => { const x = i % n, y = i / n | 0; let a = 0, b = 0; for (let v = -w; v <= w; v++) for (let u = -w; u <= w; u++) { const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= n || Y >= n || !M[Y * n + X]) continue; const k = Z[Y * n + X]; a += k * k; b += k; } return b ? a / b * .92 : 0; }); them.forEach((i, k) => { Z[i] = Z0[k]; M[i] = 1; }); for (let l = 0; l < 30; l++) for (const i of them) { let a = 0, b = 0; for (const e of [-1, 1, -n, n]) if (M[i + e]) { a += Z[i + e]; b++; } if (b) Z[i] = a / b; } } // chỗ lấp võng xuống êm như màng
    F.lap = them.length / M.reduce((a, v) => a + v, 0); return F; // lap: phần nét phải lấp thêm, nhiều quá là chữ bị dính
  }

  // ---------- Viền: đi theo đúng hình nền, vẽ bằng mm ----------
  const VIEN = { 'hoi-van': 'Hồi văn hoa nhỏ', 'canh-sen': 'Cánh sen', hat: 'Chuỗi hạt', thung: 'Dây thừng', tron: 'Hai vòng trơn' }, DOI = { tron: 2, mai: 5, cuc: 6, bat: 8, vuong: 4 };
  const co = (R, line) => { const w = Math.max(.9, line * 2.12) * clamp(R / 22, 1, 1.22), k = Math.max(.62, line * 1.45) * clamp(R / 22, 1, 1.22); return { w, k, p: w + k, le: 1, vanh: w * 1.2 }; }; // bề rộng nét, khe, bước nét, chừa mép, vành ngoài
  const dayVien = (d, R, line) => { if (!d.vien.bat) return 1.6; const c = co(R, line); return c.le + c.vanh + (d.vien.kieu === 'tron' ? c.k + c.w : d.vien.kieu === 'hat' ? c.k * .5 + c.w * 2.5 : d.vien.kieu === 'thung' ? c.w * 2.9 : c.k * 2 + c.w * 2); };
  function duongVien(hinh, R) { // đường mép đã làm êm, chia đều theo chiều dài; at(u, v): u quanh mặt 0..1 từ đỉnh theo chiều kim đồng hồ, v đi vào trong
    const bk = bao(hinh, R), m = 720, tr = [], em = hinh === 'mai' || hinh === 'cuc' ? 26 : hinh === 'tron' ? 0 : 6; for (let i = 0; i < m; i++) { let s = 0, w = 0; for (let k = -em; k <= em; k++) { const q = Math.exp(-3 * (k / (em || 1)) ** 2), a = Math.PI / 2 - (i + k) / m * TAU; s += q * bk(a); w += q; } tr.push(s / w); }
    let lui = 0; if (em) for (let i = 0; i < m; i++) lui = Math.max(lui, tr[i] - bk(Math.PI / 2 - i / m * TAU)); const P = tr.map((r, i) => { const a = Math.PI / 2 - i / m * TAU; r -= lui * .7; return [r * Math.cos(a), r * Math.sin(a)]; }), Nn = P.map((_, i) => { const a = P[(i + m - 2) % m], b = P[(i + 2) % m], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y); return [-y / l, x / l]; });
    return giua => { const Q = P.map((p, i) => [p[0] - Nn[i][0] * giua, p[1] - Nn[i][1] * giua]), D = [0]; for (let i = 0; i < m; i++) { const a = Q[i], b = Q[(i + 1) % m]; D.push(D[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); } const dai = D[m]; return { dai, at(u, v) { let s = ((u % 1) + 1) % 1 * dai, a = 0, b = m; while (b - a > 1) { const c = (a + b) >> 1; if (D[c] <= s) a = c; else b = c; } const f = (s - D[a]) / (D[a + 1] - D[a] || 1), i = a % m, j = (a + 1) % m, nx = mix(Nn[i][0], Nn[j][0], f), ny = mix(Nn[i][1], Nn[j][1], f); return [mix(P[i][0], P[j][0], f) - nx * v, mix(P[i][1], P[j][1], f) - ny * v, Math.atan2(ny, nx)]; } }; };
  }
  function bong(F, x, y, R, rot, h, n) { // bông hoa mập: cánh phồng, nhụy nổi
    n = n || 5; const nho = R < 2.2, pc = R * (n === 5 ? .57 : .66), a = R - pc, b = Math.min(a * 1.08, pc * Math.sin(Math.PI / n) * 1.16); for (let i = 0; i < n; i++) { const t = rot + i / n * TAU; F.cau(x + pc * Math.cos(t), y + pc * Math.sin(t), a, b, t, h * .82); }
    if (nho) F.cau(x, y, R * .42, R * .42, 0, h * 1.05); else { F.cau(x, y, R * .3, R * .3, 0, h * 1.12); }
  }
  function vien(F, d, R, line) {
    const c = co(R, line), k = d.vien.kieu, h = d.vien.cao + CHIM, g = duongVien(d.nen.hinh, R), v0 = c.le + c.vanh / 2, net = (E, P, w, hh, o) => F.net(P.map(([u, v]) => { const q = E.at(u, v); return [q[0], q[1], w / 2]; }), hh, Object.assign({ deu: 1 }, o)), vong = (v, w, hh) => { const E = g(v), m = 360; net(E, Array.from({ length: m + 1 }, (_, i) => [i / m, v]), w, hh); };
    vong(v0, c.vanh, h * 1.15); if (k === 'tron') { vong(v0 + c.vanh / 2 + c.k + c.w / 2, c.w, h); return; }
    if (k === 'hat') { const r = c.w * 1.25, v = c.le + c.vanh + c.k * .5 + r, E = g(v), m = Math.round(E.dai / (2 * r + c.k * 1.1) / 2) * 2; for (let i = 0; i < m; i++) { const q = E.at(i / m, v); F.cau(q[0], q[1], r, r, 0, h * 1.25); } return; }
    if (k === 'thung') { const w = c.w * 2.3, v = c.le + c.vanh * .5 + w * .5 + c.w * .55, E = g(v), m = Math.round(E.dai / (c.p * 1.5)), L = c.p * 1.5 / E.dai; for (let i = 0; i < m; i++) net(E, [-1, -.5, 0, .5, 1, 1.3].map(s => [i / m + s * L * .55, v - s * w * .34]), c.w * 1.3, h * 1.05); return; }
    if (k === 'canh-sen') { const v1 = c.le + c.vanh + c.k * .2, v2 = c.le + c.vanh + c.k * 2 + c.w * 1.5, E = g((v1 + v2) / 2), D = DOI[d.nen.hinh], m = Math.max(D, Math.round(E.dai / (c.p * 3.1) / D) * D), L = 1 / m; for (let i = 0; i < m; i++) { const u0 = (i + .5) * L; net(E, Array.from({ length: 21 }, (_, j) => { const a = (j / 20 - .5) * Math.PI; return [u0 + Math.sin(a) * L * .5, mix(v1, v2, Math.pow(Math.cos(a), .8))]; }), c.w, h * .95); const q = E.at(u0, mix(v1, v2, .16)); F.cau(q[0], q[1], c.w * .85, c.w * .62, q[2], h * 1.05); } return; }
    // hồi văn: vành ngoài làm hàng đầu của nét chữ, mỗi cung là vài cặp móc đối nhau, giữa hai cung có bông hoa nhỏ
    const r1 = v0 + c.vanh / 2 + c.k + c.w / 2, r2 = r1 + c.p, tr0 = d.nen.hinh === 'tron', E = g(tr0 ? r1 : (r1 + r2) / 2), D = DOI[d.nen.hinh], rh = (c.w * 1.5 + c.k * .5) * (tr0 ? 1 : .88), lech = d.nen.hinh === 'bat' || d.nen.hinh === 'mai' ? .5 : 0, tho = c.p * 5 + c.w + 2.3 * c.k + rh * 2; let best = null; for (let s = D === 2 ? 6 : D; s <= 24; s += D) for (const q of [1, 2, 3]) { const can = s * (c.p * 6 * q - c.p + c.w + 2.3 * c.k + 2 * rh), z = E.dai / can; if (z < .965) continue; const e = z + (q - 1) * .03; if (!best || e < best[0]) best = [e, s, q]; } if (!best) best = [1, Math.max(D === 2 ? 6 : D, Math.floor(E.dai / tho / D) * D), 1];
    const [, s, q] = best, L = E.dai / s, p = (L - c.w - 2.3 * c.k - 2 * rh) / (6 * q - 1); for (let i = 0; i < s; i++) { const u0 = (i + .5 + lech) / s, U = x => u0 + x / E.dai; for (let j = 0; j < q; j++) { const x0 = (j - (q - 1) / 2) * p * 6; for (const e of [1, -1]) net(E, min([[.5, v0], [.5, r2], [2.5, r2], [2.5, r1], [1.5, r1]]).map(([x, v]) => [U(x0 + e * x * p), v]), c.w, h); } const f = E.at((i + lech) / s, r1 + c.w * .1); bong(F, f[0], f[1], rh * 1.08, f[2], h * 1.35, 5); }
  }
  const min = P => { const Q = []; P.forEach((a, i) => { const b = P[i + 1]; if (!b) return Q.push(a); const m = Math.max(1, Math.ceil(Math.abs(b[0] - a[0]) * 3)); for (let k = 0; k < m; k++) Q.push([mix(a[0], b[0], k / m), mix(a[1], b[1], k / m)]); }); return Q; }; // chẻ nhỏ nét ngang cho uốn theo mép

  // ---------- Hoa mai, nụ, mây, đồng tiền cỡ nhỏ ----------
  const congMin = (P, m) => N.curve(P, m || 10);
  function canh(F, P, nu, w, h) { F.net(congMin(P.map(([x, y]) => [x, y, w / 2])), h * .62, { deu: 1 }); for (const [x, y, fx, fy, r] of nu) { const a = Math.atan2(y - fy, x - fx); F.net([[fx, fy, w / 2], [x, y, w / 2]], h * .6, { deu: 1 }); F.cau(x + Math.cos(a) * r * .6, y + Math.sin(a) * r * .6, r * 1.15, r * .92, a, h * .95); } }
  function may(F, x0, y0, rong, h, lat, w) { // mây phồng năm múi, chân bằng, mỗi múi to có một nét cuộn nổi
    const A = (u, v) => [x0 + u * lat * rong, y0 + v * rong], mui = (u, v, r, z) => { const q = A(u, v); F.cau(q[0], q[1], r * rong, r * rong, 0, h * z); };
    F.net([[...A(-.4, -.16), .1 * rong], [...A(.4, -.16), .1 * rong]], h * .62, { deu: 1 }); mui(-.36, -.09, .165, .72); mui(-.13, .06, .215, .8); mui(.14, .03, .2, .78); mui(.36, -.08, .17, .72); mui(0, -.08, .19, .74);
    const cuon = (u, v, r, a0, a1) => F.net(congMin(Array.from({ length: 7 }, (_, i) => { const t = i / 6, a = (a0 + (a1 - a0) * t) * RAD, q = r * (1 - .5 * t); return [...A(u + q * Math.cos(a), v + q * Math.sin(a)), w * .43]; }), 6), h * .3, { deu: 1, up: h * .7 }); cuon(-.12, .05, .14, 200, -90); cuon(.2, -.02, .12, 170, -80);
  }
  function tien(F, x, y, R, h) { const l = Math.max(.72, R * .33); F.hinh(R, (u, v) => Math.min(R - Math.hypot(u, v), Math.max(Math.abs(u), Math.abs(v)) - l), (s, u, v) => { const p = Math.hypot(u, v), q = Math.max(Math.abs(u), Math.abs(v)), k = (a, b) => Math.exp(-((a / b) ** 2)); return h * (.55 + .4 * k(p - R + .5, .42) + .35 * k(q - l - .38, .3)); }, x, y); }
  const HOA = { 'mai-may': 'Hoa bốn góc', 'mai-doi': 'Hoa trên dưới' }; // kiểu trên dưới chừa trọn bề ngang cho chữ dài
  function hoaVan(F, kieu, rb, line, h, z) { // rb(góc): bán kính vùng trống theo góc; z: độ to
    const w = Math.max(.9, line * 2.12), P = (a, sau) => { const r = rb(a * RAD, sau); return [r * Math.cos(a * RAD), r * Math.sin(a * RAD)]; }, hoa = (a, r, q, hh) => { const p = P(a, r); bong(F, p[0], p[1], r, q, h * (hh || 1)); return p; }, nhanh = (A, nu) => canh(F, A.map(([a, s]) => P(a, s * z)), nu.map(([a, s, b, t, r]) => [...P(a, s * z), ...P(b, t * z), r * z]), w, h);
    const B = 3.35 * z, b = 2.3 * z, t = 1.75 * z, ke = (a, e) => { const p = P(a, B); let x = a; for (let k = 0; k < 90; k++) { x += e * .5; const q = P(x, b); if (Math.hypot(q[0] - p[0], q[1] - p[1]) > B + b + .62) break; } return x; }; // bông nhỏ nép sát bông lớn
    if (kieu === 'mai-doi') {
      for (const e of [1, -1]) { const g = a => 270 + e * a; nhanh([[270, 3.35], [g(14), 2.7], [g(27), 2.1], [g(38), 2.2]], [[g(47), 1.6, g(37), 2.2, .95], [g(31), 4.1, g(27), 2.3, .8]]); }
      hoa(270, B, -Math.PI / 2); hoa(90, b * 1.12, Math.PI / 2, .95); for (const e of [1, -1]) { const p = P(90 + e * 31, 2.8 * z); may(F, p[0], p[1], 6.4 * z, h, e, w); } return;
    }
    nhanh([[45, 3.35], [58, 2.6], [70, 2], [81, 2.1]], [[90, 1.5, 80, 2.1, .9], [76, 4, 71, 2.3, .8]]); hoa(ke(45, -1), b, .62, .95); hoa(45, B, 1.15);
    nhanh([[225, 3.35], [238, 2.6], [250, 2], [261, 2.1]], [[270, 1.5, 260, 2.1, .9], [256, 4, 251, 2.3, .8]]); hoa(ke(225, -1), b, .95, .95); hoa(225, B, .2);
    for (const [a, l, r] of [[122, -1, 2.95], [-58, 1, 2.95]]) { const p = P(a, r * z); may(F, p[0], p[1], 6.4 * z, h, l, w); }
    for (const a of [159, -21]) { const p = P(a, t); tien(F, p[0], p[1], t, h); }
  }

  // ---------- Chữ: tìm cỡ to nhất mà vẫn chừa khe với hoa văn và viền ----------
  function choTrong(G, rb, U, n, ho) { // nền chuẩn cho bộ chữ, đánh dấu những chỗ chữ không được lấn vào
    const F = new N.Field(n), m = G ? G.n : 0, xa = G && G.used ? N.edt(m, m, i => G.S[i] > 0) : null, L = Float32Array.from({ length: 361 }, (_, i) => rb(i * RAD)); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i - n / 2) / F.k * U, y = (n / 2 - j) / F.k * U, a = Math.atan2(y, x) / RAD, r = L[Math.round(a < 0 ? a + 360 : a)]; let chan = Math.hypot(x, y) > r; if (!chan && xa) { const u = Math.round((x + G.E) / G.g), v = Math.round((y + G.E) / G.g); if (u >= 0 && v >= 0 && u < m && v < m) chan = Math.sqrt(xa[v * m + u]) * G.g < ho; } if (chan) F.S[j * n + i] = 1; } return F;
  }
  function vietChu(F, u, G, rb, least, n, ho, nhat) { // ghi chữ u lên nền F. Trả về { thin } hoặc { bad }
    const noi = (u.noi || '').trim(); if (!noi) return {}; let rm = 1e9; for (let i = 0; i < 36; i++) rm = Math.min(rm, rb(i * 10 * RAD)); const U = rm * 1.12 / .72, K = choTrong(G, rb, U, n, ho); let V, z = u.co / 100, rong = 0; const L = u.mask ? null : noi.toLowerCase() === 'phúc' ? { options: [N.HAND['phúc']] } : N.write(noi); if (L && L.bad) return { bad: L.bad };
    for (let k = 0; k < 2; k++) { V = new N.Field(n); const it = least / 2 / U / z; if (L) N.brush(K, L.options, 1, 1, it, V); else N.puff(K, Object.assign({}, u.mask, { least: it * 2 }), 1, V); let m = 0; for (const v of V.S) if (v > m) m = v; rong = 2 * m * U * z; if (!nhat || rong <= nhat) break; z *= nhat / rong; } // nhat: nét to nhất được phép, để máy bắc cầu qua rãnh khắc
    const tl = (rm * 2) / 90; F.lay(V, U * z, { xoay: u.xoay * RAD, dx: u.dx * tl, dy: u.dy * tl }); return { thin: V.thin * U * z, rong: Math.min(rong, nhat || rong) };
  }
  const lung = (F, kieu, h) => { const { S, Z } = F; for (let i = 0; i < S.length; i++) if (S[i] > 0) Z[i] = kieu === 'phang' ? h * smooth(-.1, .16, S[i]) : kieu === 'vat' ? h * Math.min(1, .5 + S[i] * .9) : h * Z[i]; };

  // ---------- Bản vẽ ----------
  const chep = T.chep, tron = (goc, sua) => { const o = {}; for (const k in goc) { const a = goc[k], b = sua ? sua[k] : undefined; if (Array.isArray(a)) o[k] = chep(Array.isArray(b) ? b : a); else if (a && typeof a === 'object') o[k] = tron(a, b && typeof b === 'object' ? b : {}); else o[k] = b === undefined || b === null || typeof b !== typeof a || (typeof b === 'number' && !isFinite(b)) ? a : b; } return o; };
  const XE = { may: { ten: 'Xe máy', co: 42, ta: 'Nhỏ nhẹ, không vướng ổ khóa' }, oto: { ten: 'Ô tô', co: 52, ta: 'To rõ, nét dày hơn' } }, CHU = Object.assign({}, T.GOC.chu, { cao: 1.5 });
  const GAN = { nen: 0, vien: 1, hoavan: 1, chu: 1 }, KIEU = { mat: 'Dạng mặt treo' }; // kiểu khác (con vật…) thêm vào đây, vào BO và vào DUNG
  const GOC = { mon: 'moc', kieu: 'mat', ten: 'Móc khóa Phúc', tenTheo: '', co: XE.may.co, chu: CHU, them: '', hoa: { bat: true, kieu: 'mai-may', cao: 1.1 }, vien: { bat: true, kieu: 'hoi-van', cao: .8 }, nen: { hinh: 'tron', day: 3 }, tai: { lo: 5, thanh: 2.6, duoi: false }, sau: Object.assign({}, CHU, { bat: false, noi: '', dam: true, sau: .6 }), may: chep(T.MAY), cuon: ['#c0231d', '#e3ab2e'], gan: GAN };
  const hai = id => ({ cuon: T.BANG[id].cuon.slice(0, 2), gan: Object.assign({}, GAN) }), BANG = {}; for (const id in T.BANG) BANG[id] = { ten: T.BANG[id].ten, cuon: T.BANG[id].cuon.slice(0, 2) };
  const BO = [
    { id: 'moc-phuc', nhom: 'mat', ta: 'Hồi văn, hoa mai, mây', d: { ten: 'Móc khóa Phúc' } },
    { id: 'moc-loc', nhom: 'mat', ta: 'Bộ với Phúc và Thọ', d: { ten: 'Móc khóa Lộc', chu: { noi: 'Lộc' } } },
    { id: 'moc-tho', nhom: 'mat', ta: 'Bộ với Phúc và Lộc', d: { ten: 'Móc khóa Thọ', chu: { noi: 'Thọ' } } },
    { id: 'moc-tai', nhom: 'mat', ta: 'Nền đen, nét vàng', d: { ten: 'Móc khóa Tài', chu: { noi: 'Tài' }, ...hai('den-vang') } },
    { id: 'moc-an', nhom: 'mat', ta: 'Nền xanh ngọc', d: { ten: 'Móc khóa An', chu: { noi: 'An' }, ...hai('ngoc-vang') } },
    { id: 'moc-binh-an', nhom: 'mat', ta: 'Cỡ ô tô, chữ hai dòng', d: { ten: 'Móc khóa Bình An', co: 52, chu: { noi: 'Bình\nAn' } } },
    { id: 'moc-thuong-lo', nhom: 'mat', ta: 'Cỡ ô tô, viền cánh sen', d: { ten: 'Móc khóa Thượng Lộ Bình An', co: 52, chu: { noi: 'Thượng Lộ\nBình An' }, hoa: { kieu: 'mai-doi' }, vien: { kieu: 'canh-sen' }, ...hai('ngoc-vang') } },
    { id: 'moc-mai', nhom: 'mat', ta: 'Nền hoa mai, màu ngày Tết', d: { ten: 'Móc khóa Xuân hoa mai', chu: { noi: 'Xuân' }, nen: { hinh: 'mai' }, co: 46, ...hai('vang-do') } },
    { id: 'moc-bat', nhom: 'mat', ta: 'Nền bát giác, đen vàng', d: { ten: 'Móc khóa Phát bát giác', chu: { noi: 'Phát' }, nen: { hinh: 'bat' }, co: 44, ...hai('den-vang') } },
    { id: 'moc-vuong', nhom: 'mat', ta: 'Nền vuông bo góc', d: { ten: 'Móc khóa Lộc vuông', chu: { noi: 'Lộc' }, nen: { hinh: 'vuong' }, co: 40 } },
    { id: 'moc-cuc', nhom: 'mat', ta: 'Nền hoa cúc, chuỗi hạt', d: { ten: 'Móc khóa Tâm hoa cúc', chu: { noi: 'Tâm' }, nen: { hinh: 'cuc' }, vien: { kieu: 'hat' }, co: 44, ...hai('hong-vang') } },
    { id: 'moc-tron', nhom: 'mat', ta: 'Chỉ chữ và viền, in nhanh', d: { ten: 'Móc khóa Đức trơn', chu: { noi: 'Đức' }, hoa: { bat: false }, vien: { kieu: 'thung' }, ...hai('do-trang') } },
  ];
  const chuChinh = d => { const u = Object.assign({}, CHU, d.chu); return u.bat ? (u.noi || '').replace(/\s+/g, ' ').trim() : ''; }, datTen = d => H.datTen(d, BO, chuChinh, (b, c) => c ? 'Móc khóa ' + c : 'Móc khóa không chữ'), tenGoc = () => 'moc-phuc';
  function chuan(d) {
    d = d || {}; const o = tron(GOC, d); o.mon = 'moc'; if (!KIEU[o.kieu]) o.kieu = 'mat'; o.co = clamp(Math.round(o.co), 32, 90); if (!T.HINH[o.nen.hinh]) o.nen.hinh = 'tron'; if (!VIEN[o.vien.kieu]) o.vien.kieu = 'hoi-van'; if (!HOA[o.hoa.kieu]) o.hoa.kieu = 'mai-may'; o.nen.day = clamp(o.nen.day, 2, 6); o.tai.lo = clamp(o.tai.lo, 3, 9); o.tai.thanh = clamp(o.tai.thanh, 2, 5);
    o.cuon = o.cuon.filter(x => typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x)).slice(0, 8).map(x => x.toLowerCase()); if (!o.cuon.length) o.cuon = GOC.cuon.slice(); for (const k in GAN) { const v = d.gan && Number.isInteger(d.gan[k]) ? d.gan[k] : GAN[k]; o.gan[k] = clamp(v, 0, o.cuon.length - 1); } o.tenTheo = H.tenTheoCu(d, o, BO); return datTen(o);
  }
  const lay = id => chuan((BO.find(b => b.id === id) || BO[0]).d), chuKhac = d => [...new Set(String(d.them || '').split('\n').map(s => s.trim()).filter(Boolean))].filter(s => s !== chuChinh(d)).slice(0, 11); // các chữ in kèm cùng kiểu

  // ---------- Dựng ----------
  const kho = new Map(), nhoLai = (k, f) => { if (kho.has(k)) return kho.get(k); const v = f(); kho.set(k, v); if (kho.size > 48) kho.delete(kho.keys().next().value); return v; };
  function vanh0(d, R) { const S0 = than(d.nen.hinh, R), Q = taiMoc(d, R), ngoai = (x, y) => { let s = S0(x, y); for (const q of Q) s = hoaTron(s, q.ra - Math.hypot(x - q.x, y - q.y), 4); return s; }; return { Q, ngoai, het: (x, y) => { let s = ngoai(x, y); for (const q of Q) s = Math.min(s, Math.hypot(x - q.x, y - q.y) - q.lo); return s; }, cao: Q[0].y + Q[0].ra, thap: Q[1] ? Q[1].y - Q[1].ra : -bao(d.nen.hinh, R)(-Math.PI / 2) }; }
  // Dựng một móc với chữ u. q: { n: độ mịn chữ, kb: bậc lưới, tol }
  function mat(d, u, q) {
    const R = d.co / 2, t = d.nen.day, line = d.may.line, hinh = d.nen.hinh, bk = bao(hinh, R), out = [], net = [], note = [], put = (nhom, ten, m) => out.push({ nhom, mau: nhom, ten, m }), RONG = 2 * line, KHE = Math.max(.5 + clamp((R - 21) * .013, 0, .07), line * 1.19), W = Math.max(.9, line * 2.12), nen0 = [R, hinh, line, q.kb];
    const V = vanh0(d, R), khoa = JSON.stringify(['nen', nen0, d.tai, t]), P = nhoLai('bien' + khoa, () => bienDang(V.ngoai, 0, V.thap)), s = d.sau, sauBat = s.bat && (s.noi || '').trim(), dep = sauBat ? Math.min(s.sau, t - 1.2) : 0;
    put('nen', 'nen', nhoLai(khoa + dep, () => T.phap(khoiNen(P, V.Q, t, dep), 24)));
    const chi = dayVien(d, R, line), tr = trong(hinh, R), rb = (a, sau) => tr(a, chi + .6 + (sau || 0)), z = clamp((R - chi - .6) / 15.5, .8, 1.35), noi = (F, kieu, cao, mep) => O.khoi(F, () => t, 0, q.tol, { thap: .12, mep, ha: CHIM, tam: .5 });
    if (d.vien.bat) { const m = nhoLai(JSON.stringify(['vien', nen0, t, d.vien, q.tol]), () => { const F = new O.Nen(R + 1, q.kb); vien(F, d, R, line); chuanNet(F, RONG, KHE); return noi(F, 0, 0, .42); }); put('vien', 'vien', m); net.push(['Nét viền', co(R, line).w]); }
    const G = d.hoa.bat ? nhoLai(JSON.stringify(['hoa0', nen0, d.vien.bat, d.vien.kieu, d.hoa]), () => { const F = new O.Nen(R + 1, q.kb); hoaVan(F, d.hoa.kieu, rb, line, d.hoa.cao + CHIM, z); F.khoet((x, y) => bk(Math.atan2(y, x)) - 1 - Math.hypot(x, y)); return chuanNet(F, RONG, KHE); }) : null;
    if (G) { put('hoavan', 'hoa van', nhoLai(JSON.stringify(['hoa', nen0, d.vien.bat, d.vien.kieu, d.hoa, t, q.tol]), () => noi(G, 0, 0, .4))); net.push(['Cành hoa', W]); }
    let cham = false, khit = 0, khac = null; if (u && u.bat && (u.noi || '').trim()) {
      const chuoi = u.noi.replace(/\s+/g, ' ').trim(), r = nhoLai(JSON.stringify(['chu', nen0, d.vien.bat, d.vien.kieu, d.hoa.bat ? d.hoa.kieu : '', t, q.n, q.tol, Object.assign({}, u, { mask: u.mask ? u.mask.id : 0 })]), () => { const F = new O.Nen(R + 1, q.kb), v = vietChu(F, u, G, a => rb(a, .15), W, q.n, .76); if (v.bad) return v; if (!F.used) return {}; F.khoet((x, y) => bk(Math.atan2(y, x)) - 1 - Math.hypot(x, y)); lung(F, u.lung, u.cao + CHIM); chuanNet(F, u.lung === 'tron' ? RONG : RONG, KHE); let c2 = false; for (let i = 0; i < F.S.length && !c2; i += 5) if (F.S[i] > 0) { const x = (i % F.n) * F.g - F.E, y = (i / F.n | 0) * F.g - F.E; if (d.vien.bat && Math.hypot(x, y) > bk(Math.atan2(y, x)) - chi) c2 = true; } return { m: noi(F, 0, 0, u.lung === 'phang' ? 0 : u.lung === 'vat' ? .5 : .34), thin: v.thin, cham: c2, khit: F.lap }; });
      if (r.bad) note.push(`Bộ chữ vẽ tay chưa có ký tự “${r.bad}”. Đổi sang kiểu chữ khác.`); else if (r.m) { put('chu', 'chu ' + chuoi, r.m); cham = r.cham; khit = r.khit; net.push([`Chữ “${chuoi.slice(0, 16)}”`, Math.max(r.thin, 0)]); }
    }
    if (sauBat) { // lớp đáy có khắc chữ ngược, nền phía trên bắc cầu qua
      const r = nhoLai(JSON.stringify(['sau', nen0, d.tai, dep, q.n, Object.assign({}, s, { mask: s.mask ? s.mask.id : 0 })]), () => { const C = new O.Nen(R + 1, q.kb), v = vietChu(C, Object.assign({}, s, { xoay: s.xoay, dx: s.dx }), null, a => tr(a, 2.3), Math.max(.62, line * 1.45), q.n, .6, 2.8); if (v.bad) return v; chuanNet(C, line * 1.3, KHE); /* rãnh thì hẹp hơn nét nổi vẫn in rõ */ const E = Math.max(V.cao, -V.thap) + 1, F = new O.Nen(E, q.kb), vat = .5; for (let j = 0; j < F.n; j++) for (let i = 0; i < F.n; i++) { const x = i * F.g - E, y = j * F.g - E, k = j * F.n + i; let w = V.het(x, y); if (w > -1 && Math.abs(x) < R + 1 && Math.abs(y) < R + 1) w = Math.min(w, -C.at(C.S, -x, y)); F.S[k] = Math.max(-9, w); } F.used = true; return { m: T.phap(O.khoi(F, () => 0, 0, .03, { tran: dep, day: (x, y) => clamp(vat - V.ngoai(x, y), 0, vat) }), 28), thin: v.thin, rong: v.rong }; });
      if (r.bad) note.push(`Mặt sau: bộ chữ vẽ tay chưa có ký tự “${r.bad}”. Đổi sang kiểu chữ khác.`); else { put('sau', 'chu mat sau', r.m); out[out.length - 1].mau = 'nen'; net.push(['Chữ mặt sau', r.thin]); khac = { z: dep, rong: r.rong }; }
    }
    return { parts: out, net, note, cham, khit, khac, V }; // khit: phần nét chữ bị dính
  }
  const so = v => String(v).replace('.', ','), DUNG = { mat };
  function mon(d) { const co1 = d.co, L = [{ id: 'moc-0', loai: 'moc', co: co1, chu: d.chu }]; (d.themChu || chuKhac(d).map(noi => Object.assign({}, d.chu, { noi }))).forEach((u, i) => L.push({ id: 'moc-' + (i + 1), loai: 'moc', co: co1, chu: Object.assign({ bat: true }, u), goc: u.goc || u.noi })); for (const x of L) { const c = (x.goc || (x.chu.bat ? x.chu.noi : '') || '').replace(/\s+/g, ' ').trim(); x.ten = x.id === 'moc-0' ? `${d.ten} ${so(co1)} mm` : `Móc khóa ${c} ${so(co1)} mm`; x.file = x.id === 'moc-0' ? `${co1}mm` : `${c}-${co1}mm`; } return L; }
  const dungMon = (d, x, q) => DUNG[d.kieu](d, x.chu, q);

  // Xếp kín bàn: thử hàng thẳng và hàng so le (tai móc chui vào khe hàng sau), lấy cách được nhiều cái hơn. b: hộp bao một cái, thap: chừa góc trái phía sau cho Prime tower. Trả về tâm hộp bao từng chỗ.
  const xepKin = (d, b, bx, by, thap) => nhoLai(['xep', d.kieu, d.co, d.nen.hinh, JSON.stringify(d.tai), b.x.toFixed(2), b.y.toFixed(2), bx, by, thap].join('|'), () => xepKin0(d, b, bx, by, thap));
  function xepKin0(d, b, bx, by, thap) {
    const le = 4, khe = 2.4, rong = bx - 2 * le, cao = by - 2 * le, D = b.x, A = b.y; if (D > rong || A > cao) return []; let ho = null;
    if (d.kieu === 'mat') { const V = vanh0(d, d.co / 2), P = bienDang(V.ngoai, 0, V.thap); ho = (dx, dy) => { for (let i = 0; i < P.length; i += 3) if (V.ngoai(P[i][0] - dx, P[i][1] - dy) > -khe || V.ngoai(P[i][0] + dx, P[i][1] - dy) > -khe) return false; return true; }; }
    const bay = (buoc, ro, lech) => { const m = 1 + Math.floor((cao - A) / ro + 1e-6), k0 = 1 + Math.floor((rong - D) / buoc + 1e-6), du = rong - D - (k0 - 1) * buoc, vua = !lech || du >= buoc / 2 - 1e-6, w = (k0 - 1) * buoc + (lech && vua ? buoc / 2 : 0), h = (m - 1) * ro + A, L = []; for (let j = 0; j < m; j++) { const s = lech && j % 2, k = s && !vua ? k0 - 1 : k0; for (let i = 0; i < k; i++) { const x = -w / 2 + (s ? buoc / 2 : 0) + i * buoc, y = -h / 2 + j * ro + A / 2; if (thap && x - D / 2 < -bx / 2 + 56 && y + A / 2 > by / 2 - 44) continue; L.push({ x, y }); } } return L; };
    let best = bay(D + khe, A + khe, false); if (ho) { const buoc = D + khe; for (let ro = D * .7; ro < A + khe; ro += .25) if (ho(buoc / 2, ro) && ho(0, 2 * ro) && ho(buoc, 2 * ro)) { const L = bay(buoc, ro, true); if (L.length > best.length) best = L; break; } } return best;
  }

  return { GOC, GAN, MAY: T.MAY, KIEU, XE, BANG, BO, HINH: T.HINH, VIEN, HOA, datTen, tenGoc, chuan, lay, chuKhac, nhua: hai, soCuon: T.soCuon, chep, bao, co, dayVien, vanh0, vien, hoaVan, chuanNet, vietChu, khoiNen, bienDang, mat, mon, dungMon, DUNG, xepKin, CHIM };
})();
if (typeof module !== 'undefined') module.exports = Moc;
