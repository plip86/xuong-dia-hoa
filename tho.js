// Thợ dựng hình chạy ở luồng phụ: dựng khối theo từng món, tính bóng, soi in, xếp bàn, xuất file, vẽ hình nhỏ cho bảng chọn.
/* global Hinh, Canh, Van, Net, Noi, Mat, De, Hoa, Kiem, Mau, Treo, Moc, Con, Xuat, importScripts */
if (typeof Hoa === 'undefined' && typeof importScripts === 'function') importScripts('hinh.js?v=44dca691', 'canh.js?v=44dca691', 'van.js?v=44dca691', 'net.js?v=44dca691', 'noi.js?v=44dca691', 'mat.js?v=44dca691', 'de.js?v=44dca691', 'hoa.js?v=44dca691', 'kiem.js?v=44dca691', 'mau.js?v=44dca691', 'nai.js?v=44dca691', 'treo.js?v=44dca691', 'moc.js?v=44dca691', 'con-ds.js?v=44dca691', 'con.js?v=44dca691', 'xuat.js?v=44dca691');
(function () {
  'use strict';
  const H = Hinh, NONE = H.NONE, I4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], doi = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1], nhan4 = (a, b) => { const o = []; for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o.push(a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]); return o; };
  let cuoi = null, banIn = null; // lần dựng kỹ gần nhất và bộ món của màn lấy file
  const kho = new Map(), giai = a => { if (!a || a.d || !a.b64) return a; let d = kho.get(a.id); if (!d) { const s = atob(a.b64); d = new Uint8Array(s.length); for (let i = 0; i < d.length; i++) d[i] = s.charCodeAt(i); kho.set(a.id, d); if (kho.size > 12) kho.delete(kho.keys().next().value); } return Object.assign({}, a, { d }); };

  // Độ hở của trời nhìn từ mỗi đỉnh, dò trên bản đồ độ cao: chỗ khuất thì tối đi
  function bong(M, top, P, c, s, dz, nor, xa) {
    const n = P.length / 3, A = new Uint8Array(n), W = M.n, g = M.g, o = M.o, D = 8, far = xa || [2.6, 5, 9, 15, 24], hut = xa ? .15 : .5, step = []; for (let i = 0; i < D; i++) for (const r of far) step.push([Math.cos(i / D * H.TAU + .3) * r / g, Math.sin(i / D * H.TAU + .3) * r / g, r]);
    for (let i = 0; i < n; i++) { const x = (P[i * 3] * c - P[i * 3 + 1] * s - o) / g, y = (P[i * 3] * s + P[i * 3 + 1] * c - o) / g, z = P[i * 3 + 2] + dz; let sum = 0; for (let q = 0; q < D; q++) { let m = 0; for (let k = 0; k < 5; k++) { const e = step[q * 5 + k], u = Math.round(x + e[0]), v = Math.round(y + e[1]); if (u < 0 || v < 0 || u >= W || v >= W) break; const h = top[v * W + u] - z - hut; if (h > 0) { const t = h / Math.hypot(h, e[2]); if (t > m) m = t; } } sum += 1 - m; }
      let a = sum / D; const u = Math.round(x), v = Math.round(y); if (u >= 0 && v >= 0 && u < W && v < W && top[v * W + u] > z + (xa ? .5 : 1.6)) a *= .82; if (nor && nor[i * 3 + 2] < -.2) a *= .9; A[i] = Math.round(255 * Math.min(1, .12 + .88 * Math.pow(a, .85))); }
    return A;
  }
  function diu(A, F, lan) { // làm mượt bóng theo lưới, cho hình tròn trịa khỏi lộ vệt
    let S = Float32Array.from(A); const n = A.length; for (let k = 0; k < lan; k++) { const T = new Float32Array(n), C = new Uint16Array(n); for (let i = 0; i < F.length; i += 3) { const a = F[i], b = F[i + 1], c = F[i + 2], s = S[a] + S[b] + S[c]; T[a] += s; T[b] += s; T[c] += s; C[a]++; C[b]++; C[c]++; } for (let i = 0; i < n; i++) if (C[i]) S[i] = T[i] / (3 * C[i]); } return Uint8Array.from(S, v => 60 + v * .765);
  }
  function nenBong(M, top, R, xa) { const n = 128, E = R + (xa ? 26 : 70), P = new Float32Array(n * n * 3); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = (j * n + i) * 3; P[q] = (i + .5) / n * 2 * E - E; P[q + 1] = (j + .5) / n * 2 * E - E; P[q + 2] = xa ? -.15 : -.5; } return { n, E, a: bong(M, top, P, 1, 0, 0, null, xa) }; }
  const nen8 = N => { const A = new Int8Array(N.length / 3 * 4); for (let i = 0, k = 0; i < N.length; i += 3, k += 4) { A[k] = N[i] * 127; A[k + 1] = N[i + 1] * 127; A[k + 2] = N[i + 2] * 127; } return A; };
  // Các điểm xa nhất của từng khối theo nhiều hướng, đủ để canh khung nhìn
  const HUONG = (() => { const L = []; for (let i = 0; i < 16; i++) for (const p of [-.6, 0, .6]) { const a = i / 16 * H.TAU; L.push([Math.cos(a) * Math.cos(p), Math.sin(a) * Math.cos(p), Math.sin(p)]); } L.push([0, 0, 1], [0, 0, -1]); return L; })();
  function bienCua(m) { if (m.bien) return m.bien; const P = m.pos, st = Math.max(1, Math.floor(P.length / 3 / 6000)) * 3, best = HUONG.map(() => -1e9), at = HUONG.map(() => 0); for (let i = 0; i < P.length; i += st) for (let k = 0; k < HUONG.length; k++) { const h = HUONG[k], v = P[i] * h[0] + P[i + 1] * h[1] + P[i + 2] * h[2]; if (v > best[k]) { best[k] = v; at[k] = i; } } const out = []; for (const i of new Set(at)) out.push(P[i], P[i + 1], P[i + 2]); return m.bien = Float32Array.from(out); }
  function xaNhat(parts) { const out = []; for (const p of parts) { const B = bienCua(p.m); for (const a of p.at) { const c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < B.length; i += 3) out.push(B[i] * c - B[i + 1] * s, B[i] * s + B[i + 1] * c, B[i + 2]); } } return Float32Array.from(out); }
  const datSan = (L, D) => { let lo = 1e9; for (const q of L) { const P = D[q.vat]; for (let i = 0; i < P.length; i += 3) lo = Math.min(lo, q.M[2] * P[i] + q.M[6] * P[i + 1] + q.M[10] * P[i + 2] + q.M[14]); } return L.map(q => ({ vat: q.vat, M: nhan4(doi(0, 0, -lo), q.M) })); };

  // ---------- Từng món: dựng(d, ky) → { vat: [{ id, ten, file, dz, parts }], canh, note, net, tin } ----------
  // Mỗi vật nằm đúng chiều in, nâng dz thì đáy chạm bàn. canh: các cách bày để xem.
  const MON = {
    hoa: {
      ma: (d, k) => Mau.soCuon(d, k),
      dung(d0, muc) {
        const d = Object.assign({}, d0), Q = { nhanh: { k: 7, kb: 8, tol: .06, g: 1.25, o: .8 }, ky: { k: 0, kb: 9, tol: .06, g: 1, o: .7 }, min: { k: 0, kb: 9, tol: .035, g: 1, o: .5 } }[muc]; if (d.mat.anh) d.mat = Object.assign({}, d.mat, { anh: giai(d.mat.anh) }); if (d.vong.some(v => v.van.anh)) d.vong = d.vong.map(v => v.van.anh ? Object.assign({}, v, { van: Object.assign({}, v.van, { anh: giai(v.van.anh) }) }) : v);
        const r = Hoa.build(d, Q), full = r.top.slice(); for (let i = 0; i < full.length; i++) if (full[i] < -NONE / 2) full[i] = r.bed; const ao = p => bong(r.M, full, p.m.pos, Math.cos(p.at[0] || 0), Math.sin(p.at[0] || 0), 0, p.m.nor), dia = r.parts.filter(p => !p.roi), de = r.parts.filter(p => p.roi), vat = [{ id: 'dia', ten: 'Đĩa hoa', file: '', dz: r.lift, parts: dia, ao }]; if (de.length) vat.push({ id: 'de', ten: 'Đế rời', file: 'de-roi', dz: -r.bedRoi, parts: de, ao });
        for (const v of vat) v.diem = xaNhat(v.parts); const f2 = full.slice(); for (let i = 0; i < f2.length; i++) f2[i] += r.lift; let rad = 0; for (let i = 0; i < vat[0].diem.length; i += 3) rad = Math.max(rad, Math.hypot(vat[0].diem[i], vat[0].diem[i + 1])); let lo = 1e9, hi = -1e9; for (const p of dia) for (let i = 2; i < p.m.pos.length; i += 3) { const z = p.m.pos[i]; if (z < lo) lo = z; if (z > hi) hi = z; }
        const L = [{ vat: 'dia', M: doi(0, 0, r.lift) }]; if (de.length) L.push({ vat: 'de', M: doi(rad + (r.foot || 60) + 14, 0, -r.bedRoi) });
        return { vat, canh: { chinh: { L, nen: nenBong(r.M, f2, d.D / 2) } }, note: r.note, net: r.net, tin: { cao: hi - lo, rong: 2 * rad, foot: r.foot, goc: r.goc } };
      },
    },
    treo: {
      ma: (d, k) => Treo.soCuon(d, k),
      dung(d, muc, het) { // het: dựng đủ mọi món của bộ, không chỉ món đang xem
        const Q = { nhanh: { n: 260, kb: 8, tol: .08 }, ky: { n: 700, kb: 9, tol: .06 }, min: { n: 620, kb: 10, tol: .035 } }[muc], s = d.nai[d.xem], tat = Treo.mon(d), can = het ? tat : tat.filter(x => x.loai === 'mat' ? x.co === s.co : x.loai !== 'thu' && x.s.cm === s.cm), note = [], net = [], vat = [];
        for (const x of can) { const r = Treo.dungMon(d, x, Q); note.push(...r.note); net.push(...r.net.map(q => [q[0] + (het && x.co ? `, mặt ${x.co} mm` : ''), q[1]])); if (!r.parts.length) continue; const v = { id: x.id, loai: x.loai, ten: x.ten, file: x.file, nai: x.nai, khong: x.khong, dz: 0, parts: r.parts.map(p => Object.assign({ at: [0] }, p)), ve: r.ve, nhan: x.nhan }; v.diem = xaNhat(v.parts); let R = 8; for (let i = 0; i < v.diem.length; i += 3) R = Math.max(R, Math.abs(v.diem[i]), Math.abs(v.diem[i + 1])); const M = new H.Map2(R + 2, muc === 'nhanh' ? .9 : .6), top = M.make(-NONE), xa = [.9, 2, 4, 8, 15]; for (const p of v.parts) M.scan(top, p.m.pos, p.m.idx, true); for (let i = 0; i < top.length; i++) if (top[i] < -NONE / 2) top[i] = 0; v.ao = p => p.nhom === 'nen' ? Uint8Array.from({ length: p.m.pos.length / 3 }, (_, i) => p.m.nor[i * 3 + 2] < -.9 && p.m.pos[i * 3 + 2] > .05 ? 70 : 248) /* đáy lỗ cắm nhẫn tối lại cho ra cái lỗ */ : bong(M, top, p.m.pos, 1, 0, 0, p.m.nor, x.loai === 'mat' ? xa : [2, 5, 10, 18, 28]); if (x.loai === 'mat') v.san = () => nenBong(M, top, R, [2, 5, 10, 18, 28]); vat.push(v); }
        const canh = {}, D = {}; for (const v of vat) D[v.id] = v.diem; const m = vat.find(v => v.loai === 'mat' && v.id === 'mat-' + s.co) || vat.find(v => v.loai === 'lien'), n = vat.find(v => v.loai === 'nhan'), lat = [-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1];
        if (m && !het) { const du = [m, n].filter(Boolean), g = m.nhan || n && n.nhan; canh.truoc = { L: datSan([{ vat: m.id, M: m.ve }], D), nen: m.san ? m.san() : null }; if (n) canh.truoc.L.push({ vat: n.id, M: nhan4(doi(0, 0, canh.truoc.L[0].M[14] - m.ve[14]), n.ve), khuat: true }); /* xoay xuống dưới thì thấy nhẫn cắm sẵn */ canh.sau = { L: datSan(du.map(v => ({ vat: v.id, M: nhan4(lat, v.ve) })), D), nen: null };
          if (g && g.m) { const c = Math.cos(g.ang), e = Math.sin(g.ang), dat = [-e, c, 0, 0, 0, 0, 1, 0, c, e, 0, 0, g.lui * c, g.lui * e, g.c.cy, 1], tl = s.cm / 25; canh.nai = { L: du.map(v => ({ vat: v.id, M: nhan4(dat, v.ve) })).concat([{ vat: 'nai', M: [tl, 0, 0, 0, 0, tl, 0, 0, 0, 0, tl, 0, 0, 0, 0, 1] }]), nen: null }; const dung1 = [-1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1]; canh.rap = { L: datSan(du.map(v => ({ vat: v.id, M: nhan4(dung1, v.ve) })), D), nen: null }; } }
        return { vat, canh, note: [...new Set(note)], net, tin: { co: s.co, cm: s.cm, cao: 0, loi: note[0] || '', cham: can.some(x => x.cham) } };
      },
    },
  };
  MON.moc = {
    ma: (d, k) => Moc.soCuon(d, k),
    dung(d, muc, het) { // het: dựng cả các chữ in kèm
      const Q = { nhanh: { n: 300, kb: 8, tol: .07 }, ky: { n: 560, kb: 9, tol: .05 }, min: { n: 700, kb: 10, tol: .025 } }[muc], tat = Moc.mon(d), can = het ? tat : tat.slice(0, 1), note = [], net = [], vat = []; let cham = false, khit = false, cao = 0; const xa = [.6, 1.3, 2.6, 5, 9];
      for (const x of can) { const r = Moc.dungMon(d, x, Q); note.push(...r.note); net.push(...r.net); if (x === can[0]) { cham = r.cham; khit = r.khit > .047; } const v = { id: x.id, loai: x.loai, ten: x.ten, file: x.file, rieng: x === tat[0] ? '' : Xuat.slug('Móc khóa ' + x.file), dz: 0, khac: r.khac, parts: r.parts.map(p => Object.assign({ at: [0] }, p)) }; v.diem = xaNhat(v.parts); let R = 8; for (let i = 0; i < v.diem.length; i += 3) { R = Math.max(R, Math.abs(v.diem[i]), Math.abs(v.diem[i + 1])); cao = Math.max(cao, v.diem[i + 2]); } const M = new H.Map2(R + 2, muc === 'nhanh' ? .5 : .3), top = M.make(-NONE); for (const p of v.parts) M.scan(top, p.m.pos, p.m.idx, true); for (let i = 0; i < top.length; i++) if (top[i] < -NONE / 2) top[i] = 0; v.ao = p => p.nhom === 'nen' || p.nhom === 'sau' ? Uint8Array.from({ length: p.m.pos.length / 3 }, (_, i) => p.nhom === 'nen' && p.m.nor[i * 3 + 2] < -.9 && p.m.pos[i * 3 + 2] > .05 ? 96 : p.nhom === 'sau' && Math.abs(p.m.nor[i * 3 + 2]) < .5 && p.m.pos[i * 3 + 2] > .05 ? 150 : 248) /* đáy rãnh chữ khắc tối lại cho dễ đọc */ : bong(M, top, p.m.pos, 1, 0, 0, p.m.nor, xa); if (x === can[0] && !het) v.san = nenBong(M, top, R, [2, 5, 10, 18, 28]); vat.push(v); }
      const canh = {}, D = { [vat[0].id]: vat[0].diem }, dat = M => datSan([{ vat: vat[0].id, M }], D); if (!het) { canh.truoc = { L: dat(I4), nen: vat[0].san }; canh.sau = { L: dat([-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1]), nen: null }; const T0 = dat([1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1]), q = Moc.vanh0(d, d.co / 2).Q[0]; canh.treo = { L: T0.concat([{ vat: 'khoen', M: doi(q.x, -d.nen.day / 2, T0[0].M[14] + q.y + q.lo - 1.2 + 11.6) }]), nen: null }; }
      return { vat, canh, note: [...new Set(note)], net, tin: { co: d.co, cao, loi: note[0] || '', cham, khit } };
    },
  };
  MON.con = {
    ma: (d, k) => Con.soCuon(d, k),
    dung(d, muc, het) { // het: mỗi con một vật để in; không thì tách từng mảnh để xem cử động
      const vat = [], xa = [.6, 1.3, 2.6, 5, 9], canh = {}; let kiemVat = null, tin = {};
      for (const x of het ? Con.mon(d) : Con.mon(d).slice(0, 1)) {
        const r = Con.dungMon(d, x), P = r.parts.map(p => Object.assign({ at: [0] }, p)), b = H.bounds(P.map(p => p.m)), R = Math.max(-b.lo[0], b.hi[0], -b.lo[1], b.hi[1]), M = new H.Map2(R + 2, muc === 'nhanh' ? .5 : .3), top = M.make(-NONE); for (const p of P) M.scan(top, p.ve.pos, p.ve.idx, true); for (let i = 0; i < top.length; i++) if (top[i] < -NONE / 2) top[i] = 0;
        const ao = p => { const q = p.ve, n = q.pos.length / 3, A = new Uint8Array(n).fill(r.dung ? 215 : 120), I = []; for (let i = 0; i < n; i++) if (q.nor[i * 3 + 2] > (r.dung ? .1 : -.2)) I.push(i); const Q = new Float32Array(I.length * 3); I.forEach((i, k) => { Q[k * 3] = q.pos[i * 3]; Q[k * 3 + 1] = q.pos[i * 3 + 1]; Q[k * 3 + 2] = q.pos[i * 3 + 2]; }); const B = bong(M, top, Q, 1, 0, 0, null, xa); I.forEach((i, k) => { A[i] = r.dung ? Math.max(B[k], 150) : B[k]; }); return A; };
        const v = { id: x.id, loai: x.loai, ten: x.ten, file: x.file, khong: x.khong, rieng: x.loai === 'thu' ? x.file : '', dz: 0, parts: P, ao, daSoi: true, tenVai: Con.tenVai(d) }; v.diem = xaNhat(P); if (het) { vat.push(v); continue; }
        kiemVat = [v]; tin = { cao: b.hi[2], rong: b.hi[0] - b.lo[0], dai: b.hi[1] - b.lo[1], khung: r.khung, dung: r.dung }; const T0 = Con.tuThe(r.khung, r.dung, -1); for (const m of r.khung) { const q = P.filter(p => p.manh === m.ten); vat.push({ id: m.ten, loai: 'con', ten: m.ten, dz: 0, parts: q, diem: xaNhat(q), ao }); } canh.truoc = { L: r.khung.map(m => ({ vat: m.ten, M: T0[m.ten] })), nen: r.dung ? null : nenBong(M, top, R, [2, 5, 10, 18, 28]) };
      }
      return { vat, kiemVat, canh, note: [], net: [], tin: Object.assign({ loi: '' }, tin) };
    },
  };
  const mon = d => MON[d.mon] || MON.hoa;

  function goi(r) { // gói lưới gửi về trang
    const parts = [], move = [], diem = {}; let tg = 0; for (const v of r.vat) { diem[v.id] = v.diem.slice(); for (const p of v.parts) { const mx = p.ve || p.m, A = v.ao(p), nor = nen8(mx.nor), pos = mx.pos.slice(), idx = mx.idx.slice(); tg += idx.length / 3 * p.at.length; parts.push({ vat: v.id, nhom: p.nhom, vong: p.vong, so: p.so, mau: p.mau, ten: p.ten, at: p.at, bien: bienCua(p.m).slice(), pos, nor, ao: A, idx }); move.push(pos.buffer, nor.buffer, A.buffer, idx.buffer); } }
    return { msg: { parts, diem, canh: r.canh, note: r.note, net: r.net, tin: r.tin, tg, vat: r.vat.map(v => ({ id: v.id, loai: v.loai, ten: v.ten, nai: v.nai, khong: v.khong, dz: v.dz })) }, move };
  }

  // Hộp bao thật khi xoay vật quanh trục đứng: tìm góc vừa bàn in nhất
  function khung(v) { const P = []; for (const p of v.parts) for (const a of p.at) { const c = Math.cos(a), s = Math.sin(a), Q = p.m.pos, st = Math.max(1, Math.floor(Q.length / 3 / 12000)) * 3; for (let i = 0; i < Q.length; i += st) P.push(Q[i] * c - Q[i + 1] * s, Q[i] * s + Q[i + 1] * c); } const box = a => { const c = Math.cos(a), s = Math.sin(a); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < P.length; i += 2) { const x = P[i] * c - P[i + 1] * s, y = P[i] * s + P[i + 1] * c; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return [x0, x1, y0, y1]; };
    const b0 = box(0), rong = b => Math.max(b[1] - b[0], b[3] - b[2]); let best = [0, b0]; for (let i = 1; i < 45; i++) { const b = box(i * 2 * H.RAD); if (rong(b) < rong(best[1]) - .05) best = [i * 2, b]; } const g = (goc, b) => ({ goc, x: b[1] - b[0], y: b[3] - b[2], cx: (b[0] + b[1]) / 2, cy: (b[2] + b[3]) / 2 }); return { thang: g(0, b0), xoay: g(best[0], best[1]) }; }

  // Số lần đổi nhựa: đi từng lớp như phần mềm cắt lớp (cắt ở giữa lớp), màu đang nằm sẵn trong đầu phun thì in trước
  function doiNhua(v, d) {
    const lp = d.may.lop, l0 = Math.max(lp, d.may.dau < .3 ? .1 : .2), L = new Map(), tang = z => (z - l0 / 2 < lp / 2 + l0 / 2 ? (z - l0 / 2) / (l0 / 2 + lp / 2) : 1 + (z - l0 - lp / 2) / lp); // tầng nguyên k là giữa lớp thứ k
    for (const p of v.parts) { const k = mon(d).ma(d, p.mau), P = p.m.pos; if (!L.has(k)) L.set(k, new Set()); const S = L.get(k), F = p.m.idx; for (let i = 0; i < F.length; i += 3) { const a = P[F[i] * 3 + 2], b = P[F[i + 1] * 3 + 2], c = P[F[i + 2] * 3 + 2], z0 = Math.ceil(tang(Math.min(a, b, c) + v.dz) - 1e-4), z1 = Math.ceil(tang(Math.max(a, b, c) + v.dz) - 1e-4); for (let z = Math.max(0, z0); z < z1; z++) S.add(z); } }
    const n = new Map(); for (const [k, S] of L) for (const z of S) { if (!n.has(z)) n.set(z, new Set()); n.get(z).add(k); } const Z = [...n.keys()].sort((a, b) => a - b); let doi = 0, lopNhieu = 0, dang = null;
    Z.forEach((z, i) => { const S = n.get(z), sau = n.get(Z[i + 1]); if (S.size > 1) lopNhieu++; if (dang === null) dang = [...S][0]; else if (!S.has(dang)) { doi++; dang = [...S].find(k => S.size < 2 || !(sau && sau.has(k))) || [...S][0]; } if (S.size > 1) { doi += S.size - 1; dang = [...S].find(k => k !== dang && sau && sau.has(k)) || [...S].find(k => k !== dang); } });
    return { doi, lopNhieu, mau: L.size, cuon: [...L.keys()] };
  }

  // Soi một vật: chỗ dốc, độ kín, cân nặng, cỡ. Kết quả hình học giữ lại, chỉ tính lại khi đổi máy hoặc nhựa.
  function soi(v, d) {
    const m = d.may, dac = m.nhua === 'PLA' ? 1.24 : m.nhua === 'ABS' ? 1.05 : 1.27, k = [m.lop, m.line, m.goc, m.nhua].join('|'); if (!v.soi || v.soi.k !== k) { const K = Kiem.cot(v.parts.map(p => ({ m: p.m, at: p.at, dz: v.dz })), v.loai ? .45 : .6), s = Kiem.soi(K, { lop: m.lop, line: m.line, goc: m.goc, nap: 15, vach: 3, dac }); if (v.khac) s.spots = s.spots.filter(x => { if (Math.abs(x.z - v.khac.z) > .06) return true; s.cau.push({ dai: v.khac.rong, mm2: x.mm2, z: x.z }); return false; }); /* rãnh khắc hẹp dưới 3 mm: máy bắc cầu qua được */ const big = v.daSoi ? [] : s.spots.filter(x => x.mm2 > 18 || x.lo > 2.5); /* thú nặn sẵn đã soi từng lớp lúc nặn */ let ho = 0; for (const p of v.parts) ho += H.open(p.m); const P = big.length ? Kiem.patch(K, big) : null; if (P) for (let i = 2; i < P.length; i += 3) P[i] -= v.dz; v.soi = { k, gram: s.gram, foot: s.foot, top: s.top, mild: s.mild, cau: s.cau, cho: big.map(x => ({ mm2: x.mm2, lo: x.lo, x: x.x, y: x.y, z: x.z })), P, ho, khung: khung(v) }; }
    let vs = 0; const V = {}, G = {}, s = v.soi; for (const p of v.parts) { const u = Math.abs(H.volume(p.m)) * p.at.length, q = mon(d).ma(d, p.mau); V[q] = (V[q] || 0) + u; vs += u; } for (const q in V) G[q] = V[q] / vs * s.gram;
    return { id: v.id, gram: s.gram, gramMau: G, foot: s.foot, top: s.top, mild: s.mild, cau: s.cau, cho: s.cho, ho: s.ho, khung: s.khung, vung: s.P, ...doiNhua(v, d) };
  }

  async function xuat(e) {
    const d = e.d, muc = e.min === 'cao' ? 'min' : 'ky'; let B = banIn && banIn.khoa === e.khoa + muc ? banIn.r : null; if (!B) { B = mon(d).dung(d, muc, true); banIn = { khoa: e.khoa + muc, r: B }; }
    const slug = Xuat.slug(d.ten), mau = k => d.cuon[mon(d).ma(d, k)], thu = d.cuon, V = B.vat.filter(v => e.sl[v.id] > 0).map(v => ({ id: v.id, ten: v.id === 'dia' ? d.ten : v.ten.replace(/^Mặt chữ|^Mặt(?= liền)/, () => d.ten), file: v.file, rieng: v.rieng, tenVai: v.tenVai, n: e.sl[v.id], L: Xuat.nhom(v, mau, e.kieu === 'stl' ? 'het' : e.nhom) })); if (!V.length) throw new Error('Chưa chọn món nào để in.'); const tim = id => V.findIndex(v => v.id === id), o = { ten: d.ten, bed: [d.may.bx, d.may.by], cuon: thu, dat: d.mon === 'con' ? Con.DAT : '<metadata key="interface_shells" value="1"/>' }; /* nền đặc liền cả dưới chữ: không có dòng này thì phần mềm cắt lớp để ruột thưa ở chỗ bị chữ che, nền đỏ in ra lộ dấu chữ */
    const ghep = b => H.join(b.flatMap(q => V[tim(q.vat)].L.map(g => H.turn(g.m, q.goc * H.RAD, 0, q.x, q.y)))), ten1 = v => v.rieng || [slug, v.file].filter(Boolean).join('-'), ten2 = (i, duoi) => `${slug}-ban-${i + 1}${e.ban[i].every(q => /^nhan-/.test(q.vat)) ? '-nhan' : ''}.${duoi}`; let out;
    if (e.kieu === 'stl') { const L = e.ban.map(b => Xuat.stl([ghep(b)], d.ten)); out = L.length === 1 ? { ten: slug + '.stl', L: [L[0]], loai: 'model/stl' } : { ten: slug + '-stl.zip', L: await Xuat.zip(L.map((data, i) => ({ ten: ten2(i, 'stl'), data }))), loai: 'application/zip' }; }
    else if (e.kieu === '3mf') { const L = []; for (const b of e.ban) L.push(await Xuat.m3(V, b.map(q => ({ i: tim(q.vat), x: q.x, y: q.y, goc: q.goc })), o)); out = L.length === 1 ? { ten: slug + '.3mf', L: L[0], loai: 'model/3mf' } : { ten: slug + '-3mf.zip', L: await Xuat.zip(L.map((data, i) => ({ ten: ten2(i, '3mf'), data }))), loai: 'application/zip' }; }
    else { const F = [], ds = []; for (const v of V) for (const g of v.L) { const t = `${ten1(v)}-${String(g.so).padStart(2, '0')}-${Xuat.slug(g.ten)}-${g.hex.slice(1)}.stl`; F.push({ ten: t, data: Xuat.stl([g.m], g.ten) }); ds.push(`  ${t}: nhựa màu ${g.hex}` + (v.n > 1 ? `, in ${v.n} cái` : '')); } out = { ten: slug + '-tach-mau.zip', L: await Xuat.zip(F.concat([{ ten: 'cach-in.txt', data: '\ufeff' + e.chuDan.replace('{FILE}', ds.join('\r\n')) }, { ten: `${slug}.${{ treo: 'mat', moc: 'moc', con: 'thu' }[d.mon] || 'hoa'}.json`, data: JSON.stringify(e.goc || d) }])), loai: 'application/zip' }; }
    let tg = 0; for (const v of V) for (const g of v.L) tg += g.m.idx.length / 3 * v.n; return { ten: out.ten, loai: out.loai, L: out.L, tg };
  }

  // Đọc STL nải chuối của người dùng: đo tiết diện và rút gọn lưới để xem
  function docNai(buf) {
    const u8 = new Uint8Array(buf), v = new DataView(buf); let P; const n = buf.byteLength > 84 ? v.getUint32(80, true) : 0; if (n && 84 + n * 50 === buf.byteLength) { P = new Float32Array(n * 9); for (let i = 0, o = 96; i < n; i++, o += 50) for (let k = 0; k < 9; k++) P[i * 9 + k] = v.getFloat32(o + k * 4, true); } else { const t = new TextDecoder().decode(u8), S = []; const re = /vertex\s+(\S+)\s+(\S+)\s+(\S+)/g; let x; while ((x = re.exec(t))) S.push(+x[1], +x[2], +x[3]); P = Float32Array.from(S); }
    if (P.length < 900) throw new Error('trong'); const idx = new Uint32Array(P.length / 3); for (let i = 0; i < idx.length; i++) idx[i] = i; const m = H.weld({ pos: P, idx }), p = Treo.doNai(m); if (!p || p.hang.filter(Boolean).length < p.hang.length * .7) throw new Error('khongphai');
    const g = Treo.goiNai(p), tl = 253.9 / p.rong; let q = m; if (m.idx.length / 3 > 160000) { const o = p.rong / 170, id = new Map(), S = [], C = [], F = [], at = new Uint32Array(m.pos.length / 3); for (let i = 0; i < at.length; i++) { const x = m.pos[i * 3], y = m.pos[i * 3 + 1], z = m.pos[i * 3 + 2], k = Math.floor((x - p.tam[0]) / o + 500) * 1e6 + Math.floor((y - p.tam[1]) / o + 500) * 1e3 + Math.floor((z - p.tam[2]) / o); let j = id.get(k); if (j === undefined) { j = C.length; id.set(k, j); C.push(0); S.push(0, 0, 0); } at[i] = j; C[j]++; S[j * 3] += x; S[j * 3 + 1] += y; S[j * 3 + 2] += z; } for (let i = 0; i < m.idx.length; i += 3) { const a = at[m.idx[i]], b = at[m.idx[i + 1]], c = at[m.idx[i + 2]]; if (a !== b && b !== c && c !== a) F.push(a, b, c); } q = { pos: Float32Array.from(S, (s, i) => s / C[i / 3 | 0]), idx: Uint32Array.from(F) }; } // gom đỉnh theo ô cho nhẹ
    const w = Treo.phap(q, 50); for (let i = 0; i < w.pos.length; i += 3) { w.pos[i] = (w.pos[i] - p.tam[0]) * tl; w.pos[i + 1] = (w.pos[i + 1] - p.tam[1]) * tl; w.pos[i + 2] = (w.pos[i + 2] - p.tam[2]) * tl; }
    const part = { m: w, at: [0] }, M = new H.Map2(150, 1.6), top = M.scan(M.make(-NONE), w.pos, w.idx, true); for (let i = 0; i < top.length; i++) if (top[i] < -NONE / 2) top[i] = 0; return { so: g, rong: p.rong, luoi: { pos: w.pos, nor: nen8(w.nor), ao: diu(bong(M, top, w.pos, 1, 0, 0, w.nor), w.idx, 10), idx: w.idx, diem: xaNhat([part]) } };
  }

  // Hình nhỏ cho bảng chọn: vẽ nền hình nổi rồi tô bóng thành ảnh xám
  function toBong(F, line) { const n = F.n, A = new Uint8ClampedArray(n * n * 4), z = (i, j) => { const q = Math.max(0, Math.min(n - 1, j)) * n + Math.max(0, Math.min(n - 1, i)); return F.S[q] > 0 ? Math.max(.4, F.Z[q]) : 0; }; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = ((n - 1 - j) * n + i) * 4, q = j * n + i, dx = (z(i + 1, j) - z(i - 1, j)) / F.g, dy = (z(i, j + 1) - z(i, j - 1)) / F.g, l = Math.hypot(dx, dy, 2), s = (.62 * -dx * -1 * -1 + .62 * -dy * -1 + 1.6) / l; const on = F.S[q] / F.g + .5, a = Math.max(0, Math.min(1, on)), v = 120 + 95 * Math.max(0, Math.min(1.25, s)); A[o] = A[o + 1] = A[o + 2] = v; A[o + 3] = 255 * a; } return { n, a: A }; }
  function hinhNho() {
    const line = .42, out = { mat: {}, dai: {}, dau: {}, net: {} }, base = Mau.chuan({}), R = 40, move = [];
    for (const k of ['nhuy', 'mai-may', 'trong', 'xoay', 'tho', 'hy', 'loc']) { const m = Object.assign({}, base.mat, { kieu: k, rong: 96, cao: 1.2, so: 26, lop: 2, tamRong: 60 }), r = Mat.build({ d: Object.assign({}, base, { mat: m, chu: [], vien: [], trien: [] }), line, lop: .2, rf: R, day: 0, xa: R - 1, base: () => 0, tol: .2, kb: 7, chiNen: true }); out.mat[k] = r.nen.map(F => toBong(F, line)); }
    for (const k in Noi.DAI) { const F = new Noi.Nen(20, 7), r0 = 60, D = Noi.DAI[k]; Noi.dai(F, k, r0, 15, 1.2, line * 1.6, { chu: 60, day: 1, map: (u, v) => [u * 60 - 30, v - 7.5] }); if (D.vien) for (const s of [-1, 1]) F.net([[-20, s * 9.6, line * 1.6], [20, s * 9.6, line * 1.6]], 1.2, { phang: true, deu: 1 }); out.dai[k] = toBong(F, line); }
    { const F = new Noi.Nen(20, 7); F.lay(Net.medal({ n: 440, depth: 3, floral: false }), 58, { dx: 0, dy: -50.5 }); out.dai.goc = toBong(F, line); }
    for (const k in Noi.HINH) { const F = new Noi.Nen(13, 6); F.hinh(12, Noi.HINH[k](11), 1); out.dau[k] = toBong(F, line); } for (const k in Noi.TRIEN) { const F = new Noi.Nen(13, 7); Noi.trien(F, k, 12, line, 1.2, 0, 0); out.net[k] = toBong(F, line); }
    for (const g of Object.values(out)) for (const x of Object.values(g)) for (const y of Array.isArray(x) ? x : [x]) move.push(y.a.buffer); return { out, move };
  }

  self.onmessage = async ev => {
    const e = ev.data, id = e.id, tra = (m, tr) => postMessage(Object.assign({ id, lenh: e.lenh, so: e.so }, m), tr || []); try {
      if (e.d && e.d.mon === 'con' && /^(dung|xep|xuat)$/.test(e.lenh)) await Con.nap(e.d);
      if (e.lenh === 'dung') { const t0 = performance.now(), r = mon(e.d).dung(e.d, e.ky ? 'ky' : 'nhanh'), g = goi(r); if (e.ky) cuoi = { r, d: e.d }; tra(Object.assign(g.msg, { ky: !!e.ky, ms: performance.now() - t0 }), g.move); }
      else if (e.lenh === 'kiem') { if (!cuoi) return tra({ trong: true }); const L = (cuoi.r.kiemVat || cuoi.r.vat).map(v => soi(v, e.d)); tra({ L: L.map(x => Object.assign({}, x, { vung: x.vung && x.vung.slice() })) }); }
      else if (e.lenh === 'xep') { let r = banIn && banIn.khoa === e.khoa + 'ky' ? banIn.r : null; if (!r) { r = mon(e.d).dung(e.d, 'ky', true); banIn = { khoa: e.khoa + 'ky', r }; } const g = goi(r); tra(Object.assign(g.msg, { khung: Object.fromEntries(r.vat.map(v => [v.id, v.khung0 || (v.khung0 = khung(v))])) }), g.move); }
      else if (e.lenh === 'soi') { if (!banIn) return tra({ trong: true }); tra({ L: banIn.r.vat.map(v => { const x = soi(v, e.d); return Object.assign({}, x, { vung: x.vung && x.vung.slice() }); }) }); }
      else if (e.lenh === 'xuat') { const x = await xuat(e); tra(x); }
      else if (e.lenh === 'nai') { if (e.so0) { Treo.datNai(e.so0); return tra({}); } if (e.bo) { Treo.datNai(null); return tra({}); } const x = docNai(e.buf); Treo.datNai(x.so); tra(x); }
      else if (e.lenh === 'nho') { const x = hinhNho(); tra(x.out, x.move); }
    } catch (err) { postMessage({ id, lenh: 'loi', viec: e.lenh, so: e.so, ky: e.ky, loi: String(err && err.message || err), vet: String(err && err.stack || '') }); }
  };
})();
