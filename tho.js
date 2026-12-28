// Thợ dựng hình chạy ở luồng phụ: dựng khối, tính bóng, kiểm tra in, xuất file, vẽ hình nhỏ cho bảng chọn.
/* global Hinh, Canh, Van, Net, Noi, Mat, De, Hoa, Kiem, Mau, Xuat, importScripts */
if (typeof Hoa === 'undefined' && typeof importScripts === 'function') importScripts('hinh.js?v=2ee6f691', 'canh.js?v=2ee6f691', 'van.js?v=2ee6f691', 'net.js?v=2ee6f691', 'noi.js?v=2ee6f691', 'mat.js?v=2ee6f691', 'de.js?v=2ee6f691', 'hoa.js?v=2ee6f691', 'kiem.js?v=2ee6f691', 'mau.js?v=2ee6f691', 'xuat.js?v=2ee6f691');
(function () {
  'use strict';
  const H = Hinh, NONE = H.NONE, NHANH = { k: 7, kb: 8, tol: .06, g: 1.25, o: .8 }, KY = { k: 0, kb: 9, tol: .06, g: 1, o: .7 }, RAT = { k: 0, kb: 9, tol: .035, g: 1, o: .5 };
  let cuoi = null, soi = null; // lần dựng kỹ gần nhất, kết quả soi của nó
  const kho = new Map(), giai = a => { if (!a || a.d || !a.b64) return a; let d = kho.get(a.id); if (!d) { const s = atob(a.b64); d = new Uint8Array(s.length); for (let i = 0; i < d.length; i++) d[i] = s.charCodeAt(i); kho.set(a.id, d); if (kho.size > 12) kho.delete(kho.keys().next().value); } return Object.assign({}, a, { d }); };
  function mo(d) { // bản vẽ gửi sang: gắn lại ảnh đã giải nén
    const e = Object.assign({}, d); if (d.mat.anh) e.mat = Object.assign({}, d.mat, { anh: giai(d.mat.anh) }); if (d.vong.some(v => v.van.anh)) e.vong = d.vong.map(v => v.van.anh ? Object.assign({}, v, { van: Object.assign({}, v.van, { anh: giai(v.van.anh) }) }) : v); return e;
  }

  // Độ hở của trời nhìn từ mỗi đỉnh, dò trên bản đồ độ cao: chỗ khuất thì tối đi
  function bong(M, top, P, c, s, dz, nor) {
    const n = P.length / 3, A = new Uint8Array(n), W = M.n, g = M.g, o = M.o, D = 8, far = [2.6, 5, 9, 15, 24], step = []; for (let i = 0; i < D; i++) for (const r of far) step.push([Math.cos(i / D * H.TAU + .3) * r / g, Math.sin(i / D * H.TAU + .3) * r / g, r]);
    for (let i = 0; i < n; i++) { const x = (P[i * 3] * c - P[i * 3 + 1] * s - o) / g, y = (P[i * 3] * s + P[i * 3 + 1] * c - o) / g, z = P[i * 3 + 2] + dz; let sum = 0; for (let q = 0; q < D; q++) { let m = 0; for (let k = 0; k < 5; k++) { const e = step[q * 5 + k], u = Math.round(x + e[0]), v = Math.round(y + e[1]); if (u < 0 || v < 0 || u >= W || v >= W) break; const h = top[v * W + u] - z - .5; if (h > 0) { const t = h / Math.hypot(h, e[2]); if (t > m) m = t; } } sum += 1 - m; }
      let a = sum / D; const u = Math.round(x), v = Math.round(y); if (u >= 0 && v >= 0 && u < W && v < W && top[v * W + u] > z + 1.6) a *= .82; if (nor && nor[i * 3 + 2] < -.2) a *= .9; A[i] = Math.round(255 * Math.min(1, .12 + .88 * Math.pow(a, .85))); }
    return A;
  }
  function nenBong(M, top, R) { const n = 128, E = R + 70, P = new Float32Array(n * n * 3); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = (j * n + i) * 3; P[q] = (i + .5) / n * 2 * E - E; P[q + 1] = (j + .5) / n * 2 * E - E; P[q + 2] = -.5; } return { n, E, a: bong(M, top, P, 1, 0, 0) }; }
  const nen8 = N => { const A = new Int8Array(N.length / 3 * 4); for (let i = 0, k = 0; i < N.length; i += 3, k += 4) { A[k] = N[i] * 127; A[k + 1] = N[i + 1] * 127; A[k + 2] = N[i + 2] * 127; } return A; };

  function dung(d, q) {
    const t0 = performance.now(), r = Hoa.build(mo(d), q), M = r.M, full = r.top.slice(), z0 = r.lift; for (let i = 0; i < full.length; i++) if (full[i] < -NONE / 2) full[i] = r.bed; r.ms = performance.now() - t0;
    const parts = [], move = []; let tg = 0; for (const p of r.parts) { const a = p.at[0] || 0, dz = p.roi ? 0 : 0, A = bong(M, full, p.m.pos, Math.cos(a), Math.sin(a), dz, p.m.nor), nor = nen8(p.m.nor), pos = p.m.pos.slice(), idx = p.m.idx.slice(); tg += idx.length / 3 * p.at.length; parts.push({ nhom: p.nhom, vong: p.vong, so: p.so, mau: p.mau, ten: p.ten, roi: !!p.roi, at: p.at, pos, nor, ao: A, idx }); move.push(pos.buffer, nor.buffer, A.buffer, idx.buffer); }
    for (let i = 0; i < full.length; i++) full[i] += z0; const gb = nenBong(M, full, d.D / 2); move.push(gb.a.buffer); let lo = 1e9, hi = -1e9, rad = 0; for (const p of r.parts) if (!p.roi) { const P = p.m.pos; for (let i = 0; i < P.length; i += 3) { if (P[i + 2] < lo) lo = P[i + 2]; if (P[i + 2] > hi) hi = P[i + 2]; const e = P[i] * P[i] + P[i + 1] * P[i + 1]; if (e > rad) rad = e; } }
    const c = r.rows; return { r, move, msg: { parts, nen: gb, lift: r.lift, bedRoi: r.bedRoi, note: r.note, net: r.net, goc: r.goc, fill: r.fill, tg, cao: hi - lo, rong: 2 * Math.sqrt(rad), foot: r.foot, rf: r.cot.rf, day: r.cot.day, ms: performance.now() - t0, rows: c.filter(x => !x.dai).map(x => ({ L: x.spine.L, half: x.half, r0: x.r0, r1: x.r1, z1: x.z1 })), nhuy: r.face.podR } };
  }

  // Hộp bao thật khi xoay đĩa quanh trục đứng: tìm góc vừa bàn in nhất
  function khung(r) { const P = []; for (const p of r.parts) if (!p.roi) for (const a of p.at) { const c = Math.cos(a), s = Math.sin(a), Q = p.m.pos; for (let i = 0; i < Q.length; i += 21) { const x = Q[i] * c - Q[i + 1] * s, y = Q[i] * s + Q[i + 1] * c; if (x * x + y * y > 900) P.push(x, y); } } const box = a => { const c = Math.cos(a), s = Math.sin(a); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < P.length; i += 2) { const x = P[i] * c - P[i + 1] * s, y = P[i] * s + P[i + 1] * c; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return [x1 - x0, y1 - y0]; }; const b0 = box(0); let best = [0, ...b0]; for (let i = 1; i < 45; i++) { const a = i * 2 * H.RAD, b = box(a); if (Math.max(b[0], b[1]) < Math.max(best[1], best[2]) - .05) best = [i * 2, ...b]; } return { x: b0[0], y: b0[1], goc: best[0], bx: best[1], by: best[2] }; }

  // Số lần đổi nhựa: mỗi lớp có bao nhiêu màu
  function doiNhua(r, d) { const lp = d.may.lop, L = new Map(), chinh = r.parts.filter(p => !p.roi); for (const p of chinh) { const k = Mau.soCuon(d, p.mau), P = p.m.pos; if (!L.has(k)) L.set(k, new Set()); const S = L.get(k), F = p.m.idx; for (let i = 0; i < F.length; i += 3) { const a = P[F[i] * 3 + 2], b = P[F[i + 1] * 3 + 2], c = P[F[i + 2] * 3 + 2], z0 = Math.floor((Math.min(a, b, c) + r.lift + 1e-3) / lp), z1 = Math.floor((Math.max(a, b, c) + r.lift - 1e-3) / lp); for (let z = z0; z <= z1; z++) S.add(z); } } const n = new Map(); for (const S of L.values()) for (const z of S) n.set(z, (n.get(z) || 0) + 1); let doi = 0, lopNhieu = 0; for (const v of n.values()) if (v > 1) { doi += v - 1; lopNhieu++; } return { doi, lopNhieu, mau: L.size }; }

  function kiem() {
    const { r, d } = cuoi, m = d.may, dac = m.nhua === 'PLA' ? 1.24 : m.nhua === 'ABS' ? 1.05 : 1.27, o = { lop: m.lop, line: m.line, goc: m.goc, nap: 15, vach: 3, dac }, list = roi => r.parts.filter(p => !!p.roi === roi).map(p => ({ m: p.m, at: p.at, dz: roi ? -r.bedRoi : r.lift })), run = roi => { const K = Kiem.cot(list(roi), .6), s = Kiem.soi(K, o); return { K, s }; };
    const a = run(false), b = r.roi ? run(true) : null; soi = { K: a.K, s: a.s }; const hex = i => d.cuon[i], G = {}; // gam nhựa theo màu: chia theo thể tích từng khối
    let vs = 0; const V = {}; for (const p of r.parts) { const v = Math.abs(H.volume(p.m)) * p.at.length, k = Mau.soCuon(d, p.mau); V[k] = (V[k] || 0) + v; vs += v; } const gram = a.s.gram + (b ? b.s.gram : 0); for (const k in V) G[k] = V[k] / vs * gram;
    let ho = 0; for (const p of r.parts) ho += H.open(p.m); const big = a.s.spots.filter(x => x.mm2 > 18 || x.lo > 2.5), P = big.length ? Kiem.patch(a.K, big) : null;
    return { gram, gramMau: G, vol: a.s.vol + (b ? b.s.vol : 0), foot: a.s.foot, top: a.s.top, mild: a.s.mild, cho: big.map(x => ({ mm2: x.mm2, lo: x.lo, x: x.x, y: x.y, z: x.z })), roiCho: b ? b.s.spots.filter(x => x.mm2 > 18 || x.lo > 2.5).length : 0, roiCao: b ? b.s.top : 0, vung: P, ho, khung: khung(r), ...doiNhua(r, d), hex: d.cuon.map((_, i) => hex(i)) };
  }

  async function xuat(e) {
    let c = cuoi; const d = e.d; if (e.min === 'cao') c = { r: Hoa.build(mo(d), RAT), d }; else if (!c || e.moi) c = { r: Hoa.build(mo(d), KY), d };
    const L = Xuat.nhom(c.r, k => Mau.mauCua(d, k), e.nhom), slug = Xuat.slug(d.ten), lui = d.D / 2 + (c.r.foot || 60) + 8; let out;
    if (e.kieu === 'stl') out = L.length === 1 ? { ten: slug + '.stl', L: [Xuat.stl([L[0].m], d.ten)], loai: 'model/stl' } : { ten: slug + '-stl.zip', L: await Xuat.zip(L.map(g => ({ ten: `${slug}-${Xuat.slug(g.ten)}.stl`, data: Xuat.stl([g.m], g.ten) }))), loai: 'application/zip' };
    else if (e.kieu === '3mf') out = { ten: slug + '.3mf', L: await Xuat.m3(L, { ten: d.ten, bed: [d.may.bx, d.may.by], lui }), loai: 'model/3mf' };
    else out = { ten: slug + '-tach-mau.zip', L: await Xuat.zip(L.map(g => ({ ten: `${String(g.so).padStart(2, '0')}-${Xuat.slug(g.ten)}-${g.hex.slice(1)}.stl`, data: Xuat.stl([g.m], g.ten) })).concat([{ ten: 'cach-in.txt', data: '\ufeff' + e.huongDan(L) }, { ten: slug + '.hoa.json', data: JSON.stringify(d) }])), loai: 'application/zip' };
    let tg = 0; for (const g of L) tg += g.m.idx.length / 3; return { ten: out.ten, loai: out.loai, L: out.L, tg, nhom: L.map(g => ({ ten: g.ten, hex: g.hex, roi: g.roi })) };
  }

  // Hình nhỏ cho bảng chọn: vẽ nền hình nổi rồi tô bóng thành ảnh xám
  function toBong(F, line) { const n = F.n, A = new Uint8ClampedArray(n * n * 4), z = (i, j) => { const q = Math.max(0, Math.min(n - 1, j)) * n + Math.max(0, Math.min(n - 1, i)); return F.S[q] > 0 ? Math.max(.4, F.Z[q]) : 0; }; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = ((n - 1 - j) * n + i) * 4, q = j * n + i, dx = (z(i + 1, j) - z(i - 1, j)) / F.g, dy = (z(i, j + 1) - z(i, j - 1)) / F.g, l = Math.hypot(dx, dy, 2), s = (.62 * -dx * -1 * -1 + .62 * -dy * -1 + 1.6) / l; const on = F.S[q] / F.g + .5, a = Math.max(0, Math.min(1, on)), v = 120 + 95 * Math.max(0, Math.min(1.25, s)); A[o] = A[o + 1] = A[o + 2] = v; A[o + 3] = 255 * a; } return { n, a: A }; }
  function hinhNho() {
    const line = .42, out = { mat: {}, dai: {}, dau: {}, net: {} }, base = Mau.chuan({}), R = 40, move = [];
    for (const k of ['nhuy', 'mai-may', 'trong', 'xoay', 'tho', 'hy', 'loc']) { const m = Object.assign({}, base.mat, { kieu: k, rong: 96, cao: 1.2, so: 26, lop: 2, tamRong: 60 }), r = Mat.build({ d: Object.assign({}, base, { mat: m, chu: [], vien: [], trien: [] }), line, lop: .2, rf: R, day: 0, xa: R - 1, base: () => 0, tol: .2, kb: 7, chiNen: true }); out.mat[k] = r.nen.map(F => toBong(F, line)); }
    for (const k in Noi.DAI) { const F = new Noi.Nen(20, 7), r0 = 60, D = Noi.DAI[k]; Noi.dai(F, k, r0, 15, 1.2, line * 1.6, { chu: 60, day: 1, map: (u, v) => [u * 60 - 30, v - 7.5] }); if (D.vien) for (const s of [-1, 1]) F.net([[-20, s * 9.6, line * 1.6], [20, s * 9.6, line * 1.6]], 1.2, { phang: true, deu: 1 }); out.dai[k] = toBong(F, line); }
    for (const k in Noi.HINH) { const F = new Noi.Nen(13, 6); F.hinh(12, Noi.HINH[k](11), 1); out.dau[k] = toBong(F, line); } for (const k in Noi.TRIEN) { const F = new Noi.Nen(13, 7); Noi.trien(F, k, 12, line, 1.2, 0, 0); out.net[k] = toBong(F, line); }
    for (const g of Object.values(out)) for (const x of Object.values(g)) for (const y of Array.isArray(x) ? x : [x]) move.push(y.a.buffer); return { out, move };
  }

  self.onmessage = async ev => {
    const e = ev.data, id = e.id; try {
      if (e.lenh === 'dung') { const x = dung(e.d, e.ky ? KY : NHANH); if (e.ky) { cuoi = { r: x.r, d: e.d }; soi = null; } postMessage({ id, lenh: 'dung', ky: !!e.ky, so: e.so, ...x.msg }, x.move); }
      else if (e.lenh === 'kiem') { if (!cuoi) return postMessage({ id, lenh: 'kiem', so: e.so, trong: true }); cuoi.d = Object.assign({}, cuoi.d, { cuon: e.d.cuon, gan: e.d.gan, may: e.d.may }); const k = kiem(); postMessage({ id, lenh: 'kiem', so: e.so, ...k }, k.vung ? [k.vung.buffer] : []); }
      else if (e.lenh === 'xuat') { e.huongDan = L => e.chuDan.replace('{FILE}', L.map(g => `  ${String(g.so).padStart(2, '0')}-${Xuat.slug(g.ten)}-${g.hex.slice(1)}.stl: nhựa màu ${g.hex}`).join('\r\n')); const x = await xuat(e); postMessage({ id, lenh: 'xuat', ten: x.ten, loai: x.loai, tg: x.tg, nhom: x.nhom, L: x.L }); }
      else if (e.lenh === 'nho') { const x = hinhNho(); postMessage({ id, lenh: 'nho', ...x.out }, x.move); }
    } catch (err) { postMessage({ id, lenh: 'loi', viec: e.lenh, so: e.so, ky: e.ky, loi: String(err && err.stack || err) }); }
  };
})();
