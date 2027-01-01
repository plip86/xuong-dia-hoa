// Mặt chữ treo phía trước đĩa sen: mặt dùng lại đúng mặt treo chuối (rãnh trượt sau lưng), thêm một cái móc gài qua đầu cánh chính giữa phía trước.
// Hệ của đĩa: z = 0 là đáy hoa, phía trước là -y. Trong lúc tính thì u là khoảng cách ra phía trước, v là ngang.
var Gai = (function () {
  'use strict';
  const node = typeof module !== 'undefined', H = node ? require('./hinh.js') : Hinh, T1 = () => node ? require('./treo.js') : Treo, K = node ? require('./cham.js') : Cham, { RAD, clamp, mix, smooth } = H;
  const DAY = 2.6, CO = 7, HO = .65; // móc dày, nửa cổ lưỡi trượt (khớp với treo.js), khe hở giữa móc và cánh
  const banVe = d => { const t = d.treo; return { chu: t.chu, hoa: t.hoa, vien: t.vien, nen: Object.assign({ khuyen: 'khong' }, t.nen), nhan: { bat: true, cach: 'truot', ho: .35, day: 2.4, cao: 10, vi: 22, xa: 0, truot: t.ho }, may: d.may }; };
  // kéo một mặt cắt kín (danh sách [u, z]) ngang qua hai bên ±w
  function keo(P, w) { const n = P.length, pos = [], idx = []; let A = 0; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; } if (A < 0) P = P.slice().reverse(); for (const s of [-w, w]) for (const p of P) pos.push(p[0], s, p[1]);
    const F = tai(P); for (const [a, b, c] of F) { idx.push(a, b, c, a + n, c + n, b + n); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(i, i + n, j, j, i + n, j + n); } const m = { pos: Float32Array.from(pos), idx: Uint32Array.from(idx) }; if (H.volume(m) < 0) for (let i = 0; i < idx.length; i += 3) { const t = m.idx[i + 1]; m.idx[i + 1] = m.idx[i + 2]; m.idx[i + 2] = t; } return m; }
  // chia đa giác đơn thành tam giác (cắt tai)
  function tai(P) { const I = P.map((_, i) => i), F = [], cr = (a, b, c) => (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]); let dem = 0; while (I.length > 3 && dem < 9999) { let ok = false; for (let i = 0; i < I.length; i++) { dem++; const a = I[(i + I.length - 1) % I.length], b = I[i], c = I[(i + 1) % I.length]; if (cr(a, b, c) <= 1e-9) continue; let sach = true; for (const q of I) if (q !== a && q !== b && q !== c && cr(a, b, q) >= -1e-9 && cr(b, c, q) >= -1e-9 && cr(c, a, q) >= -1e-9) { sach = false; break; } if (!sach) continue; F.push([a, b, c]); I.splice(i, 1); ok = true; break; } if (!ok) { I.splice(0, 1); } } if (I.length === 3) F.push([I[0], I[1], I[2]]); return F; }
  const hop = (u0, u1, w, z0, z1) => keo([[u0, z0], [u1, z0], [u1, z1], [u0, z1]], w);

  // f: kết quả dựng hoa (có vo: các vòng cánh chạm). q: { n, kb, tol } độ mịn mặt chữ
  function dung(d, f, q) {
    const Tr = T1(), t = d.treo, b = banVe(d), day = b.nen.day, D = Math.min(2, day - 1), W = CO + D, rh = b.nhan.cao, co = t.co, R = co / 2, ry = b.nhan.vi / 100 * co, note = [], net = [], trong = f.vo[f.vo.length - 1];
    const mat = Tr.mat(b, co, q); if (!mat.ranh) return { note: [`Mặt treo ${co} mm nhỏ quá, không đủ chỗ cho rãnh trượt. Kéo “Cỡ mặt” lên từ 50 mm.`], net: [], vat: [] };
    // đường tim đầu cánh và phần nhô lên cao nhất trong bề rộng móc
    const G = K.luoi(trong, 7), { n, T: P, B } = G, tim = [], sau = Math.min(21, trong.F.L * .34); let uMui = 0, zMui = -1e9; for (let i = 0; i < P.length; i += 3) for (const A of [P, B]) { if (Math.abs(A[i + 1]) > W + .5) continue; if (A[i] > uMui) uMui = A[i]; if (A[i + 2] > zMui) zMui = A[i + 2]; }
    for (let j = 0; j < n; j++) { const o = (j * n + (n >> 1)) * 3; tim.push([P[o], P[o + 2]]); } let s = 0, j0 = n - 1; while (j0 > 1 && s < sau) { s += Math.hypot(tim[j0][0] - tim[j0 - 1][0], tim[j0][1] - tim[j0 - 1][1]); j0--; }
    // mây điểm quanh chỗ móc đi qua: đầu cánh giữa, và cả hai cánh bên khi hoa dày cánh
    const CL = []; for (let j = Math.max(1, j0 - Math.round(n * .07)); j < n; j++) for (let i = 0; i < n; i++) { const o = (j * n + i) * 3; for (const A of [P, B]) if (Math.abs(A[o + 1]) <= W + .6) CL.push([A[o], A[o + 2]]); }
    for (const v of f.vo) for (let i = 0; i < v.n; i++) { const a = K.goc(v, i) + Math.PI / 2, c = Math.cos(a), e = Math.sin(a); if (c < .6 || (v === trong && Math.abs(e) < .01)) continue; const g = K.luoi(v, 6); for (const A of [g.T, g.B]) for (let o = 0; o < A.length; o += 3) { const u = A[o] * c - A[o + 1] * e; if (u > tim[j0][0] - 8 && (u > tim[j0][0] || A[o + 2] > tim[j0][1] - 1) && Math.abs(A[o] * e + A[o + 1] * c) <= W + 1) CL.push([u, A[o + 2]]); } }
    for (const p of CL) if (p[1] > zMui) zMui = p[1];
    // mặt phẳng lưng của mặt chữ: ra khỏi mọi đầu cánh phía trước
    const xaNhat = (z0, z1, w, tron) => { let u = 0; for (const v of f.vo) { const g = K.luoi(v, 6); for (let i = 0; i < v.n; i++) { const a = K.goc(v, i) + Math.PI / 2, c = Math.cos(a), e = Math.sin(a); if (c < .2) continue; for (const A of [g.T, g.B]) for (let o = 0; o < A.length; o += 3) { const x = A[o] * c - A[o + 1] * e, y = A[o] * e + A[o + 1] * c, z = A[o + 2]; if (x > u && z > z0 && z < z1 && Math.abs(y) < w && (!tron || Math.hypot(y, z - (z0 + z1) / 2) < w)) u = x; } } } return u; };
    const dinh = zMui + HO + DAY, e0 = d.de, laSen = f.base && f.base.la, san = laSen ? 1 : f.bed < 0 ? f.bed : f.roi ? f.bedRoi : 0, zc = Math.max(san + R + 1, Math.max(san + R + 1, dinh + 3 - R) + t.cao), y0 = zc + ry - rh / 2, y1 = zc + ry + rh / 2;
    const Ub = Math.max(uMui + HO + .1 + DAY + .25, xaNhat(zc - R, zc + R, R + .5, true) + .5, xaNhat(y0 - 1, dinh, W + .5) + .5 + DAY + .25), us = Ub - .25 - DAY / 2, rr = DAY / 2 + 1, zt = dinh - DAY / 2;
    // đường tim của móc: căng một sợi dây quanh đầu cánh (mọi điểm trong bề rộng móc), cách cánh đúng khe hở, rồi bẻ xuống
    const day1 = HO + DAY / 2, Q1 = []; for (const p of CL) for (let a = 0; a <= 9; a++) { const g = (70 + a * 12.5) * RAD; Q1.push([p[0] + day1 * Math.cos(g), p[1] + day1 * Math.sin(g)]); }
    if (Q1.length < 20) return { note: ['Đầu cánh này không gài được móc treo.'], net: [], vat: [] }; Q1.push([us - rr, zt]); Q1.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const bao = []; for (const p of Q1) { while (bao.length > 1) { const a = bao[bao.length - 2], b1 = bao[bao.length - 1]; if ((b1[0] - a[0]) * (p[1] - a[1]) - (b1[1] - a[1]) * (p[0] - a[0]) >= 0) bao.pop(); else break; } bao.push(p); } // nửa trên của bao lồi, từ trái qua phải
    const ta = Math.atan2(tim[Math.min(n - 2, j0 + 6)][1] - tim[j0][1], tim[Math.min(n - 2, j0 + 6)][0] - tim[j0][0]) + Math.PI / 2; let k0 = 0, m9 = -1e9; bao.forEach((p, i) => { const v = p[0] * Math.cos(ta) + p[1] * Math.sin(ta); if (v > m9 + 1e-6 && p[1] < zt - 3) { m9 = v; k0 = i; } });
    const duong = []; for (const p of bao.slice(k0)) { if (p[0] > us - rr - .2 || p[1] > zt + .01) break; const q0 = duong[duong.length - 1]; if (!q0 || Math.hypot(p[0] - q0[0], p[1] - q0[1]) > .5) duong.push(p); } if (duong.length < 3) return { note: ['Đầu cánh này không gài được móc treo.'], net: [], vat: [] };
    for (let i = 0; i <= 6; i++) { const a = (90 - i * 15) * RAD; duong.push([us - rr + rr * Math.cos(a), zt - rr + rr * Math.sin(a)]); } const zb = Math.min(y0, zt - rr - 1); duong.push([us, zb]);
    const A1 = [], A2 = []; duong.forEach((p, i) => { const a = duong[Math.max(0, i - 1)], c = duong[Math.min(duong.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, x = -(c[1] - a[1]) / l * DAY / 2, y = (c[0] - a[0]) / l * DAY / 2; A1.push([p[0] + x, p[1] + y]); A2.push([p[0] - x, p[1] - y]); });
    // đầu lưỡi phía trong bo nhọn cho dễ gài
    const m0 = duong[0], m1 = duong[1], l0 = Math.hypot(m0[0] - m1[0], m0[1] - m1[1]) || 1, mui = [m0[0] + (m0[0] - m1[0]) / l0 * DAY * .45, m0[1] + (m0[1] - m1[1]) / l0 * DAY * .45]; const khoi = [keo([...A1, ...A2.slice().reverse(), mui], W)];
    if (y1 > zt - rr) khoi.push(hop(us - DAY / 2 + .02, us + DAY / 2 - .02, W - .02, zb + .02, y1)); // mặt to hơn cánh thì lưng móc chạy cao lên theo
    const luoi = { pos: [], idx: [] }, Q = [[-CO, Ub - .6], [CO, Ub - .6], [CO, Ub], [W, Ub + D], [-W, Ub + D], [-CO, Ub]]; for (const z of [y0, y1]) for (const [v, u] of Q) luoi.pos.push(u, v, z); for (const [i, j, k] of [[0, 1, 2], [0, 2, 5], [5, 2, 3], [5, 3, 4]]) luoi.idx.push(i, j, k, i + 6, k + 6, j + 6); for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; luoi.idx.push(i, i + 6, j + 6, i, j + 6, j); } const lm = { pos: Float32Array.from(luoi.pos), idx: Uint32Array.from(luoi.idx) }; if (H.volume(lm) < 0) for (let i = 0; i < lm.idx.length; i += 3) { const x = lm.idx[i + 1]; lm.idx[i + 1] = lm.idx[i + 2]; lm.idx[i + 2] = x; } khoi.push(lm);
    const moc = Tr.phap(H.join(khoi.map(m => ({ pos: m.pos, nor: new Float32Array(m.pos.length), idx: m.idx }))), 34), M1 = { pos: new Float32Array(moc.pos.length), nor: new Float32Array(moc.pos.length), idx: moc.idx }; for (let i = 0; i < moc.pos.length; i += 3) { M1.pos[i] = moc.pos[i] - Ub; M1.pos[i + 1] = -(moc.pos[i + 2] - zc); M1.pos[i + 2] = moc.pos[i + 1] + W; M1.nor[i] = moc.nor[i]; M1.nor[i + 1] = -moc.nor[i + 2]; M1.nor[i + 2] = moc.nor[i + 1]; } // nằm nghiêng trên bàn in, mặt bên úp xuống
    note.push(...mat.note); net.push(...mat.net.map(x => ['Mặt treo, ' + x[0][0].toLowerCase() + x[0].slice(1), x[1]]));
    // ma trận đưa từng vật từ chiều in về chỗ của nó trên đĩa (cột): u ra phía trước là -y, v ngang là x
    const truoc = [1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, -Ub, zc, 1], gai = [0, -1, 0, 0, 0, 0, -1, 0, 1, 0, 0, 0, -W, -Ub, zc, 1];
    return { note, net, cham: mat.cham, zc, Ub, dinh, san, vat: [{ id: 'mattreo', ten: 'Mặt treo phía trước', file: 'mat-treo', M: truoc, parts: mat.parts.map(p => ({ nhom: 'treo', mau: 't' + p.nhom, ten: 'mat treo ' + p.ten, m: p.m, at: [0] })) }, { id: 'moctreo', ten: 'Móc gài cánh', file: 'moc-gai', M: gai, parts: [{ nhom: 'treo', mau: 'tmoc', ten: 'moc gai canh', m: M1, at: [0] }] }] };
  }
  return { dung, banVe };
})();
if (typeof module !== 'undefined') module.exports = Gai;
