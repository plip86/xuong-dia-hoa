// Mặt treo chuối: nền, viền, hoa văn, chữ, khuyên và nhẫn ôm quả chuối theo cỡ nải.
// Hệ của mặt: x sang phải, y lên trên, z ra phía người xem, mặt lưng ở z = 0. Mặt in nằm úp lưng, nhẫn in đứng theo trục quả.
var Treo = (function () {
  'use strict';
  const node = typeof module !== 'undefined', H = node ? require('./hinh.js') : Hinh, N = node ? require('./net.js') : Net, O = node ? require('./noi.js') : Noi, NAI = node ? (() => { try { return require('./nai.js'); } catch (e) { return null; } })() : (typeof Nai === 'undefined' ? null : Nai);
  const { TAU, RAD, clamp, mix, smooth } = H, M = 96, CO = 7, CHIM = .25; // M: số hướng dò quanh quả, CO: nửa bề rộng cổ lưỡi trượt, CHIM: phần chân nét gọt bỏ cho dáng phù điêu giữ nguyên

  // ---------- Pháp tuyến có tách nếp gấp ----------
  function phap(m, goc) {
    const P = m.pos, F = m.idx, nf = F.length / 3, nv = P.length / 3, N3 = new Float32Array(nf * 3), A = new Float32Array(nf), at = new Uint32Array(nv + 1), lim = Math.cos((goc || 38) * RAD);
    for (let i = 0; i < nf; i++) { const a = F[i * 3] * 3, b = F[i * 3 + 1] * 3, c = F[i * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1e-12; N3[i * 3] = x / l; N3[i * 3 + 1] = y / l; N3[i * 3 + 2] = z / l; A[i] = l; for (let k = 0; k < 3; k++) at[F[i * 3 + k] + 1]++; }
    for (let i = 0; i < nv; i++) at[i + 1] += at[i]; const to = at.slice(0, nv), L = new Uint32Array(F.length); for (let i = 0; i < F.length; i++) L[to[F[i]]++] = i;
    const pos = [], nor = [], idx = new Uint32Array(F.length); for (let v = 0; v < nv; v++) { let con = []; for (let k = at[v]; k < at[v + 1]; k++) con.push(L[k]); while (con.length) { const f0 = (con[0] / 3 | 0) * 3, x0 = N3[f0], y0 = N3[f0 + 1], z0 = N3[f0 + 2], sau = [], o = pos.length / 3; let x = 0, y = 0, z = 0; for (const c of con) { const f = c / 3 | 0, g = f * 3; if (c === con[0] || N3[g] * x0 + N3[g + 1] * y0 + N3[g + 2] * z0 >= lim) { idx[c] = o; const w = A[f]; x += N3[g] * w; y += N3[g + 1] * w; z += N3[g + 2] * w; } else sau.push(c); } const l = Math.hypot(x, y, z) || 1; pos.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); nor.push(x / l, y / l, z / l); con = sau; } }
    return { pos: Float32Array.from(pos), nor: Float32Array.from(nor), idx };
  }
  const doi = (m, f, g) => { const p = new Float32Array(m.pos.length), n = new Float32Array(m.pos.length); for (let i = 0; i < p.length; i += 3) { const a = f(m.pos[i], m.pos[i + 1], m.pos[i + 2]); p[i] = a[0]; p[i + 1] = a[1]; p[i + 2] = a[2]; if (m.nor) { const b = (g || f)(m.nor[i], m.nor[i + 1], m.nor[i + 2]); n[i] = b[0]; n[i + 1] = b[1]; n[i + 2] = b[2]; } } return { pos: p, nor: n, idx: m.idx }; };

  // ---------- Đo nải chuối: tiết diện từng quả theo độ cao, và mặt ngoài phía trước ----------
  function lat(m, z) { // các vòng tiết diện ngang ở cao độ z
    const { pos, idx } = m, nv = pos.length / 3, E = new Map(), P = [], nx = [], cr = (a, b) => { const k = a < b ? a * nv + b : b * nv + a; let i = E.get(k); if (i === undefined) { const t = (z - pos[a * 3 + 2]) / (pos[b * 3 + 2] - pos[a * 3 + 2]); i = P.length; P.push([pos[a * 3] + t * (pos[b * 3] - pos[a * 3]), pos[a * 3 + 1] + t * (pos[b * 3 + 1] - pos[a * 3 + 1])]); nx.push(-1); E.set(k, i); } return i; };
    for (let i = 0; i < idx.length; i += 3) { let a = idx[i], b = idx[i + 1], c = idx[i + 2]; const A = pos[a * 3 + 2] > z, B = pos[b * 3 + 2] > z, C = pos[c * 3 + 2] > z; if (A === B && B === C) continue; if (A === C) [a, b, c] = [b, c, a]; else if (A === B) [a, b, c] = [c, a, b]; const p = cr(a, b), q = cr(a, c); if (pos[a * 3 + 2] > z) nx[p] = q; else nx[q] = p; }
    const out = [], u = new Uint8Array(P.length); for (let i = 0; i < P.length; i++) if (!u[i]) { const l = []; let p = i; while (p >= 0 && !u[p]) { u[p] = 1; l.push(P[p]); p = nx[p]; } if (l.length > 8) out.push(l); } return out;
  }
  function doNai(m) { // m: lưới nải đã gộp đỉnh, tâm bất kỳ → số đo để làm nhẫn (cỡ thật của file)
    const b = H.bounds([m]), cx = (b.lo[0] + b.hi[0]) / 2, cy = (b.lo[1] + b.hi[1]) / 2, z0 = b.lo[2], cao = b.hi[2] - z0, rong = Math.max(b.hi[0] - b.lo[0], b.hi[1] - b.lo[1]), least = 60 * (rong / 254) ** 2, a0 = -Math.PI / 2, dz = cao / 56, n = Math.floor(cao * .94 / dz), all = [];
    for (let k = 0; k < n; k++) all.push(lat(m, z0 + dz * (k + .5) + .0037).map(l => { let A = 0, x = 0, y = 0; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const w = l[j][0] * l[i][1] - l[i][0] * l[j][1]; A += w; x += (l[j][0] + l[i][0]) * w; y += (l[j][1] + l[i][1]) * w; } return { l, A: Math.abs(A / 2), x: x / 3 / A - cx, y: y / 3 / A - cy }; }).filter(o => o.A > least && Math.hypot(o.x, o.y) > Math.sqrt(o.A)).map(o => ({ A: o.A, a: Math.atan2(o.y, o.x), r: Math.hypot(o.x, o.y), l: o.l.map(p => [p[0] - cx, p[1] - cy]) })));
    const lech = (a, b2) => Math.abs(Math.atan2(Math.sin(a - b2), Math.cos(a - b2))), gan = (L, a) => L.reduce((p, o) => lech(o.a, a) < lech(p.a, a) ? o : p), giua = all[Math.round(n * .68)]; if (!giua || !giua.length) return null; const ang = gan(giua, a0).a;
    const hang = all.map(L => { if (!L.length) return null; const g = gan(L, a0), q = new Float32Array(M); for (const o of L) { if (o.A < g.A * .5 || o.A > g.A * 1.9) continue; const c = Math.cos(o.a), s = Math.sin(o.a), P = o.l.map(([x, y]) => [-x * s + y * c, x * c + y * s - o.r]); for (let i = 0; i < M; i++) { const t = i / M * TAU, dx = Math.cos(t), dy = Math.sin(t); for (let j = 0, h = P.length - 1; j < P.length; h = j++) { const ax = P[h][0], ay = P[h][1], ex = P[j][0] - ax, ey = P[j][1] - ay, D = dx * ey - dy * ex; if (!D) continue; const u = (ax * ey - ay * ex) / D, v = (ax * dy - ay * dx) / D; if (u > 0 && v >= 0 && v <= 1 && u > q[i]) q[i] = u; } } } return { rc: g.r, q }; });
    // mặt ngoài phía trước: xa trục nhất ở từng ô [ngang, cao]
    const X = [-Math.sin(ang), Math.cos(ang)], U = [Math.cos(ang), Math.sin(ang)], o = 2.5, nw = 61, nh = Math.ceil(cao / o) + 1, mat = new Float32Array(nw * nh); for (let i = 0; i < m.pos.length; i += 3) { const x = m.pos[i] - cx, y = m.pos[i + 1] - cy, u = x * U[0] + y * U[1]; if (u <= 0) continue; const w = Math.round((x * X[0] + y * X[1]) / o) + 30, h = Math.round((m.pos[i + 2] - z0) / o); if (w < 0 || w >= nw || h < 0 || h >= nh) continue; if (u > mat[h * nw + w]) mat[h * nw + w] = u; }
    return { rong, cao, ang, dz, hang, o, nw, nh, mat, tam: [cx, cy, z0] };
  }
  const goiSo = A => { const B = new Uint8Array(A.length * 2); A.forEach((v, i) => { const x = clamp(Math.round(v * 50), 0, 65535); B[i * 2] = x & 255; B[i * 2 + 1] = x >> 8; }); let s = ''; for (const b of B) s += String.fromCharCode(b); return typeof btoa === 'function' ? btoa(s) : Buffer.from(B).toString('base64'); }, moSo = t => { const s = atob(t), A = new Float32Array(s.length / 2); for (let i = 0; i < A.length; i++) A[i] = (s.charCodeAt(i * 2) | s.charCodeAt(i * 2 + 1) << 8) / 50; return A; };
  const goiNai = p => { const L = []; for (const h of p.hang) { L.push(h ? h.rc : 0); for (let i = 0; i < M; i++) L.push(h ? h.q[i] : 0); } return { rong: p.rong, cao: p.cao, ang: p.ang, dz: p.dz, n: p.hang.length, o: p.o, nw: p.nw, nh: p.nh, tam: p.tam, hang: goiSo(L), mat: goiSo(Array.from(p.mat)) }; };
  const moNai = g => { if (!g || g.mat instanceof Float32Array) return g; const A = moSo(g.hang), hang = []; for (let k = 0; k < g.n; k++) { const o = k * (M + 1); hang.push(A[o] ? { rc: A[o], q: A.slice(o + 1, o + 1 + M) } : null); } return Object.assign({}, g, { hang, mat: moSo(g.mat) }); };
  let naiGoc = null, naiRieng = null; const nai = () => naiRieng || naiGoc || (naiGoc = moNai(NAI)), datNai = g => { naiRieng = g ? moNai(g) : null; };

  // ---------- Bản vẽ ----------
  const chep = o => JSON.parse(JSON.stringify(o)), MAY = { dau: .4, line: .42, lop: .12, goc: 42, dap: true, nhua: 'PETG', may: 'a1', bx: 256, by: 256, bz: 256 };
  const GAN = { nen: 0, khuyen: 0, vien: 1, hoavan: 1, chu: 1, nhan: 2 };
  const GOC = { mon: 'treo', ten: 'Mặt Phúc', tenTheo: '', chu: { bat: true, noi: 'Phúc', phong: 'tay', dam: false, co: 100, cao: 2.4, lung: 'tron', dx: 0, dy: 0, xoay: 0 }, hoa: { bat: true, kieu: 'mai-may', cao: 1.5 }, vien: { bat: true, kieu: 'goc', cao: .8, ke: true, dam: 100 }, nen: { hinh: 'tron', day: 3.6, khuyen: 'duoi' }, nhan: { bat: true, cach: 'truot', ho: .35, day: 2.4, cao: 10, vi: 22, xa: 0, truot: .2 }, nai: [{ cm: 25, co: 86 }, { cm: 20, co: 86 }, { cm: 15, co: 62 }], phien: 3, xem: 0, may: MAY, cuon: ['#c0231d', '#e3ab2e', '#f4c20d'], gan: GAN };
  const BANG = { 'do-vang': { ten: 'Đỏ vàng', cuon: ['#c0231d', '#e3ab2e', '#f4c20d'], gan: {} }, 'vang-do': { ten: 'Vàng đỏ', cuon: ['#efb52c', '#b71f1a', '#f4c20d'], gan: {} }, 'den-vang': { ten: 'Đen vàng', cuon: ['#23211f', '#d9a531', '#f4c20d'], gan: {} }, 'ngoc-vang': { ten: 'Xanh ngọc', cuon: ['#0f6b57', '#e6c15a', '#f4c20d'], gan: {} }, 'do-trang': { ten: 'Đỏ trắng', cuon: ['#c0231d', '#f6f2e8', '#f4c20d'], gan: {} }, 'hong-vang': { ten: 'Hồng đào', cuon: ['#d8467c', '#fbe3a1', '#f4c20d'], gan: {} } };
  const HINH = { tron: { ten: 'Tròn', trong: 1 }, mai: { ten: 'Hoa mai', trong: .885 }, cuc: { ten: 'Hoa cúc', trong: .93 }, bat: { ten: 'Bát giác', trong: .915 }, vuong: { ten: 'Vuông bo góc', trong: 1 } };
  const VIEN = Object.assign({ goc: 'Hồi văn hoa nhỏ' }, ...Object.keys(O.DAI).map(k => ({ [k]: O.DAI[k].ten })));
  const tron = (goc, sua) => { const o = {}; for (const k in goc) { const a = goc[k], b = sua ? sua[k] : undefined; if (Array.isArray(a)) o[k] = chep(Array.isArray(b) ? b : a); else if (a && typeof a === 'object') o[k] = tron(a, b && typeof b === 'object' ? b : {}); else o[k] = b === undefined || b === null || typeof b !== typeof a || (typeof b === 'number' && !isFinite(b)) ? a : b; } return o; };
  function chuan(d) {
    d = d || {}; const o = tron(GOC, d); o.mon = 'treo'; o.nai = o.nai.filter(s => s && s.cm > 0 && s.co > 0).slice(0, 6).map(s => ({ cm: clamp(Math.round(s.cm * 2) / 2, 8, 60), co: clamp(Math.round(s.co), 40, 160) })); if (!o.nai.length) o.nai = chep(GOC.nai); if (!(d.phien >= 2)) { for (const s of o.nai) s.co = s.cm >= 17 && s.co === 90 ? 86 : s.cm < 17 && s.co === 65 ? 62 : s.co; } if (!(d.phien >= 3) && o.nhan.cach === 'ngam') o.nhan.cach = 'truot'; /* bản cũ để cắm ngàm vì hồi đó là mặc định */ o.phien = 3; o.nai.sort((a, b) => b.cm - a.cm); o.xem = clamp(Math.round(o.xem), 0, o.nai.length - 1);
    if (!HINH[o.nen.hinh]) o.nen.hinh = 'tron'; if (!VIEN[o.vien.kieu]) o.vien.kieu = 'goc'; if (!['ngam', 'truot', 'lien'].includes(o.nhan.cach)) o.nhan.cach = 'truot'; o.nen.day = clamp(o.nen.day, 2.4, 8);
    o.cuon = o.cuon.filter(x => typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x)).slice(0, 8).map(x => x.toLowerCase()); if (!o.cuon.length) o.cuon = GOC.cuon.slice(); for (const k in GAN) { const v = d.gan && Number.isInteger(d.gan[k]) ? d.gan[k] : GAN[k]; o.gan[k] = clamp(v, 0, o.cuon.length - 1); } o.tenTheo = H.tenTheoCu(d, o, BO); return datTen(o);
  }
  const chuChinh = d => { const u = Object.assign({}, GOC.chu, d.chu); return u.bat ? (u.noi || '').replace(/\s+/g, ' ').trim() : ''; }, datTen = d => H.datTen(d, BO, chuChinh, (b, c) => c ? 'Mặt ' + c : 'Mặt không chữ'), tenGoc = () => 'mat-phuc';
  const soCuon = (d, k) => Math.min(d.gan[k] === undefined ? 0 : d.gan[k], d.cuon.length - 1), nhua = (id, cuon, gan) => ({ cuon: cuon || BANG[id].cuon.slice(), gan: Object.assign({}, GAN, BANG[id].gan, gan) });
  const BO = [
    { id: 'mat-phuc', ta: 'Hồi văn, mai, mây, đồng tiền', d: { ten: 'Mặt Phúc' } },
    { id: 'mat-loc', ta: 'Bộ với Phúc và Thọ', d: { ten: 'Mặt Lộc', chu: { noi: 'Lộc' } } },
    { id: 'mat-tho', ta: 'Bộ với Phúc và Lộc', d: { ten: 'Mặt Thọ', chu: { noi: 'Thọ' } } },
    { id: 'mat-tai', ta: 'Đỏ vàng, chữ vẽ tay', d: { ten: 'Mặt Tài', chu: { noi: 'Tài' } } },
    { id: 'mat-an', ta: 'Nền xanh ngọc', d: { ten: 'Mặt An', chu: { noi: 'An' }, ...nhua('ngoc-vang') } },
    { id: 'mat-phuc-han', ta: 'Thư pháp Hán, nền đen', d: { ten: 'Mặt 福', chu: { noi: '福', phong: 'Ma Shan Zheng' }, ...nhua('den-vang') } },
    { id: 'mat-an-khang', ta: 'Hai dòng, để trơn quanh chữ', d: { ten: 'An Khang Thịnh Vượng', chu: { noi: 'An Khang\nThịnh Vượng', co: 98 }, hoa: { bat: false } } },
    { id: 'mat-mai', ta: 'Nền hoa mai, viền cánh sen', d: { ten: 'Mặt Xuân hoa mai', chu: { noi: 'Xuân', co: 98 }, hoa: { bat: false }, vien: { kieu: 'canh-sen' }, nen: { hinh: 'mai' }, ...nhua('vang-do') } },
    { id: 'mat-tet', ta: 'Nền hoa cúc, chuỗi hạt', d: { ten: 'Chúc Mừng Năm Mới', chu: { noi: 'Chúc Mừng\nNăm Mới', co: 98 }, hoa: { bat: false }, vien: { kieu: 'hat' }, nen: { hinh: 'cuc' } } },
    { id: 'mat-tron', ta: 'Chỉ chữ và hai vòng viền, dễ in', d: { ten: 'Mặt Lộc trơn', chu: { noi: 'Lộc', co: 116 }, hoa: { bat: false }, vien: { kieu: 'vong' }, ...nhua('do-trang') } },
  ];
  const coMacDinh = cm => cm < 17 ? 62 : 86; // bản vẽ trước phiên 2 mặc định 90 và 65, mở ra thì đổi sang cỡ mới
  const lay = id => chuan((BO.find(b => b.id === id) || BO[0]).d);

  // ---------- Hình nền ----------
  function bao(hinh, R) { // bán kính nền theo góc
    if (hinh === 'mai') return t => R * (1 - .115 * Math.pow(1 - Math.abs(Math.cos(2.5 * (t - Math.PI / 2))), 1.6)); if (hinh === 'cuc') return t => R * (1 - .07 * Math.pow(1 - Math.abs(Math.cos(6 * (t - Math.PI / 2))), 1.6));
    if (hinh === 'bat') return t => { const s = Math.PI / 4, a = ((t + s / 2) % s + s) % s - s / 2, g = Math.cos(s / 2), r = g / Math.cos(a), k = 14; return R * Math.pow(Math.pow(r, -k) + Math.pow(1.004, -k), -1 / k); }; if (hinh === 'vuong') return t => { const c = Math.abs(Math.cos(t)), s = Math.abs(Math.sin(t)), k = 7; return R * Math.pow(Math.pow(c, k) + Math.pow(s, k), -1 / k); }; return () => R;
  }
  const chia = (L, most) => { const o = []; L.forEach((a, i) => { const b = L[(i + 1) % L.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / most)); for (let k = 0; k < n; k++) o.push(a.map((v, q) => v + (b[q] - v) * k / n)); }); return o; };
  // khâu dải tam giác giữa hai vòng cùng nhìn thấy điểm c. A ngoài, B trong, đều ngược chiều kim đồng hồ; trả về tam giác quay mặt lên
  function khau(A, B, c) {
    const goc = L => L.map(p => Math.atan2(p[1] - c[1], p[0] - c[0])), GA = goc(A), GB = goc(B), min = G => G.reduce((m, v, i) => v < G[m] ? i : m, 0), ia = min(GA), ib = min(GB), na = A.length, nb = B.length, out = []; let i = 0, j = 0; const a = k => GA[(ia + k) % na] + (k >= na ? TAU : 0), b = k => GB[(ib + k) % nb] + (k >= nb ? TAU : 0);
    while (i < na || j < nb) { const p = [0, (ia + i) % na], q = [1, (ib + j) % nb]; if (j >= nb || (i < na && a(i + 1) <= b(j + 1))) { out.push([p, [0, (ia + i + 1) % na], q]); i++; } else { out.push([p, [1, (ib + j + 1) % nb], q]); j++; } } return out;
  }
  // tấm nền vát cạnh, mặt lưng có thể khoét ngàm. bien: danh sách điểm vòng ngoài; ranh: { mieng, day (hai vòng cùng số điểm), sau, tam }
  function tam(ngoai, t, vat, ranh) {
    const V = [], F = [], vong = (L, z) => { const o = V.length / 3; for (const p of L) V.push(p[0], p[1], z); return o; }, n = ngoai.length, co = L => L.map(p => { const r = Math.hypot(p[0], p[1]); return [p[0] * (r - vat) / r, p[1] * (r - vat) / r]; }), nho = co(ngoai);
    const R = [vong(nho, 0), vong(ngoai, vat), vong(ngoai, t - vat), vong(nho, t)]; for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; F.push(R[k] + i, R[k] + j, R[k + 1] + j, R[k] + i, R[k + 1] + j, R[k + 1] + i); }
    const c = V.length / 3; V.push(0, 0, t); for (let i = 0; i < n; i++) F.push(c, R[3] + i, R[3] + (i + 1) % n);
    if (!ranh) { const d = V.length / 3; V.push(0, 0, 0); for (let i = 0; i < n; i++) F.push(d, R[0] + (i + 1) % n, R[0] + i); }
    else { const A = vong(ranh.mieng, 0), B = vong(ranh.day, ranh.sau), m = ranh.mieng.length, o = [R[0], A]; for (const [p, q, r] of khau(nho, ranh.mieng, ranh.tam)) F.push(o[p[0]] + p[1], o[r[0]] + r[1], o[q[0]] + q[1]); for (let i = 0; i < m; i++) { const j = (i + 1) % m; F.push(A + j, A + i, B + i, A + j, B + i, B + j); } const d = V.length / 3; V.push(ranh.tam[0], ranh.tam[1], ranh.sau); for (let i = 0; i < m; i++) F.push(d, B + (i + 1) % m, B + i); }
    return { pos: Float32Array.from(V), idx: Uint32Array.from(F) };
  }
  const khoi6 = (x0, x1, y0, y1, z0, z1) => ({ pos: Float32Array.of(x0, y0, z0, x1, y0, z0, x1, y1, z0, x0, y1, z0, x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1), idx: Uint32Array.of(0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7) });
  const duoiEn = (y0, y1, z0, D) => { const P = [[-CO, z0], [CO, z0], [CO, 0], [CO + D, D], [-CO - D, D], [-CO, 0]], n = 6, v = [], f = []; for (const y of [y0, y1]) for (const [x, z] of P) v.push(x, y, z); for (const [i, j, k] of [[0, 1, 2], [0, 2, 5], [5, 2, 3], [5, 3, 4]]) f.push(i, j, k, i + n, k + n, j + n); for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push(i, i + n, j + n, i, j + n, j); } return { pos: Float32Array.from(v), idx: Uint32Array.from(f) }; };
  const luoiDay = t => Math.min(2, t - 1); // lưỡi nhẫn ăn vào nền bao sâu
  function ngam(ry, rh, D) { const g = .15, x = 8 + g, a = ry - rh / 2 - g, b = ry + rh / 2 + g, L = chia([[-x, a], [x, a], [x, b], [-x, b]], 1.3); return { mieng: L, day: L, sau: D + .2, tam: [0, ry] }; }
  function ranhTruot(ry, rh, D, ho) { // cửa rộng ở dưới, rãnh loe đuôi én ở trên, hẹp dần để càng kéo càng chặt
    const g = ho * Math.SQRT2, sau = D + .2, top = ry + rh / 2 + .1, nguong = ry - rh / 2 - .6, chan = nguong - rh - .8, a = CO + g, b = a + .2, e = b + sau + .4, L = chia([[-e, chan], [e, chan], [e, nguong], [b, nguong], [a, top], [-a, top], [-b, nguong], [-e, nguong]], 1.3);
    const day = L.map(([x, y]) => { if (y < nguong - 1e-6) return [x, y]; const n = a + .2 * (top - y) / (top - nguong), q = Math.abs(x), w = q <= n + 1e-9 ? q * (n + sau) / n : n + sau + (q - n) * (e - n - sau) / (e - n); return [Math.sign(x) * w, y]; }); return { mieng: L, day, sau, tam: [0, nguong - rh * .35] };
  }
  const duCho = (bk, cach, ry, rh, D) => { const o = (x, y) => Math.hypot(x, y) < bk(Math.atan2(y, x)) - 1.4; if (cach === 'truot') { const x = CO + D + 1.6; return [1, -1].every(s => o(s * x, ry + rh / 2 + 1) && o(s * x, ry - rh * 1.5 - 1.6)); } return [1, -1].every(s => o(s * 8.4, ry + rh / 2 + .3) && o(s * 8.4, ry - rh / 2 - .3)); };

  // ---------- Nhẫn ----------
  // Mặt treo ở đâu trên nải: ngàm luôn cùng một chỗ trên mặt nên mọi nhẫn đều lắp vừa mặt cùng cỡ.
  function cho(d, co, cao) { const R = co / 2, nh = d.nhan, ry = nh.vi / 100 * co, duoi = d.nen.khuyen === 'duoi' ? 9 : 2.5, lim = .9 * cao - nh.cao / 2 - ry, most = Math.floor((.9 * cao - nh.cao / 2 - duoi) / (.5 + nh.vi / 100)); const cy = Math.max(R + duoi, Math.min(.53 * cao, lim)); return { cy, ry, rz: cy + ry, vua: co <= most, most }; }
  function vongNhan(p, tl, rz, nh) { // nhẫn ôm quả: lòng nhẫn theo đúng tiết diện, thon dần nên tự kẹt lại. Hệ: x ngang, y đứng, z ra ngoài tính từ trục nải
    const K = 7, z0 = rz - nh.cao / 2, hang = []; for (let k = 0; k < K; k++) { const u = clamp((z0 + nh.cao * k / (K - 1)) / tl / p.dz - .5, 0, p.hang.length - 1.001), i = u | 0, f = u - i, a = p.hang[i], b = p.hang[i + 1]; if (!a || !b) return null; const q = new Float32Array(M); for (let j = 0; j < M; j++) q[j] = mix(a.q[j], b.q[j], f) * tl; for (let s = 0; s < 3; s++) { const t = q.slice(); for (let j = 0; j < M; j++) q[j] = Math.max(t[j], (t[(j + M - 1) % M] + 2 * t[j] + t[(j + 1) % M]) / 4); } hang.push({ rc: mix(a.rc, b.rc, f) * tl, q }); }
    const V = [], F = []; hang.forEach((r, k) => { const y = z0 + nh.cao * k / (K - 1); for (const w of [nh.ho, nh.ho + nh.day - (k === 0 || k === K - 1 ? .5 : 0)]) for (let i = 0; i < M; i++) { const t = i / M * TAU, e = r.q[i] + w; V.push(e * Math.cos(t), y, r.rc + e * Math.sin(t)); } });
    const at = (k, o, i) => k * 2 * M + o * M + (i + M) % M, o4 = (a, b, c, e) => F.push(a, c, b, a, e, c); for (let i = 0; i < M; i++) { for (let k = 0; k < K - 1; k++) { o4(at(k, 1, i), at(k + 1, 1, i), at(k + 1, 1, i + 1), at(k, 1, i + 1)); o4(at(k, 0, i), at(k, 0, i + 1), at(k + 1, 0, i + 1), at(k + 1, 0, i)); } o4(at(0, 0, i), at(0, 1, i), at(0, 1, i + 1), at(0, 0, i + 1)); o4(at(K - 1, 0, i), at(K - 1, 0, i + 1), at(K - 1, 1, i + 1), at(K - 1, 1, i)); }
    const m = { pos: Float32Array.from(V), idx: Uint32Array.from(F) }; if (H.volume(m) < 0) for (let i = 0; i < m.idx.length; i += 3) { const t = m.idx[i + 1]; m.idx[i + 1] = m.idx[i + 2]; m.idx[i + 2] = t; }
    let truoc = 0; for (const r of hang) for (let i = 0; i < M; i++) if (Math.abs(r.q[i] * Math.cos(i / M * TAU)) < 9) truoc = Math.max(truoc, r.rc + r.q[i] * Math.sin(i / M * TAU)); return { m, truoc: truoc + nh.ho };
  }
  function nhan(d, s) { // nhẫn của một cỡ nải, trong hệ của mặt. Trả về { m, lui: mặt lưng cách trục nải, cy } hoặc { loi }
    const p = nai(), tl = s.cm / 25 * (naiRieng ? 253.9 / p.rong : 1), nh = d.nhan, R = s.co / 2, t = d.nen.day, c = cho(d, s.co, p.cao * tl), D = luoiDay(t); if (!c.vua) return { loi: `Mặt ${s.co} mm to quá so với nải ${String(s.cm).replace('.', ',')} cm, mặt vừa nhất chừng ${Math.max(40, Math.floor(c.most / 5) * 5)} mm.`, c };
    const v = vongNhan(p, tl, c.rz, nh); if (!v) return { loi: `Không thấy quả chuối ở độ cao này để làm nhẫn cho nải ${s.cm} cm.`, c }; if (!duCho(bao(d.nen.hinh, R), nh.cach, c.ry, nh.cao, D)) return { loi: `Mặt ${s.co} mm không đủ chỗ cho ${nh.cach === 'truot' ? 'rãnh trượt' : 'ngàm'}. Giảm “Cao nhẫn” hoặc tăng cỡ mặt.`, c };
    let far = 0; const o = p.o * tl; for (let h = 0; h < p.nh; h++) for (let w = 0; w < p.nw; w++) { const x = (w - 30) * o, y = h * o - c.cy; if (x * x + y * y < R * R) far = Math.max(far, p.mat[h * p.nw + w] * tl); }
    let vach = 0; const P = v.m.pos; for (let i = 0; i < P.length; i += 3) { const h = P[i + 1] - c.cy; if (P[i] * P[i] + h * h < R * R) vach = Math.max(vach, P[i + 2]); }
    const lui = Math.max(far + .5, vach + .3) + nh.xa, z0 = v.truoc + Math.min(1, nh.day * .5) - lui, y0 = c.ry - nh.cao / 2, y1 = c.ry + nh.cao / 2, luoi = nh.cach === 'truot' ? duoiEn(y0, y1, z0, D) : khoi6(-8, 8, y0, y1, z0, nh.cach === 'lien' ? .4 : D);
    return { m: H.join([phap(doi(v.m, (x, y, z) => [x, y - c.cy, z - lui])), phap(luoi)]), lui, c, D, ang: p.ang };
  }

  // ---------- Các lớp nổi trên mặt ----------
  // Trường phù điêu dùng chung cho mọi cỡ mặt: tính một lần rồi phóng theo bán kính
  const kho = new Map(); const nhoLai = (k, f) => { if (kho.has(k)) return kho.get(k); const v = f(); kho.set(k, v); if (kho.size > 36) kho.delete(kho.keys().next().value); return v; };
  function lop(d, n, it) { // it: nửa bề rộng nét chữ nhỏ nhất, để đầu phun in kịp. → { hoavan, vien, chu } là trường chuẩn (bán kính 1), kèm lỗi chữ
    const o = {}, mask = d.chu.mask; if (d.hoa.bat) o.hoavan = nhoLai('hoa' + n, () => N.medal({ n, depth: 1 / .66, floral: true, vien: false })); if (d.vien.bat && d.vien.kieu === 'goc') o.vien = nhoLai('vien' + n, () => N.medal({ n, depth: 1 / .4, floral: false }));
    const c = d.chu, noi = (c.noi || '').trim(); if (c.bat && noi) {
      const goc = noi.toLowerCase() === 'phúc' && c.phong === 'tay'; o.chu = nhoLai(['chu', n, noi, c.phong, mask ? mask.id : '', d.hoa.bat, it.toFixed(4)].join('|'), () => { const G = new N.Field(n); if (goc) { N.hand(G, 'phúc', 1, 1, 0, 0); G.thin = .03; return { F: G }; } const ne = d.hoa.bat ? nhoLai('hoa' + n, () => N.medal({ n, depth: 1 / .66, floral: true, vien: false })) : new N.Field(n); if (mask) { mask.least = it * 2; N.puff(ne, mask, 1, G); return { F: G }; } const w = N.write(noi); if (w.bad) return { bad: w.bad }; N.brush(ne, w.options, 1, 1, it, G); return { F: G }; });
    } return o;
  }
  const lungChu = (F, kieu, h) => { const { S, Z } = F; for (let i = 0; i < S.length; i++) if (S[i] > 0) Z[i] = kieu === 'phang' ? h * smooth(-.12, .2, S[i]) : kieu === 'vat' ? h * Math.min(1, .45 + S[i] * .8) : h * Z[i]; };

  // Dựng mặt cỡ co. q: { n: độ mịn phù điêu, kb: bậc lưới, tol }
  function mat(d, co, q) {
    const R = co / 2, t = d.nen.day, bk = bao(d.nen.hinh, R), Rv = R * HINH[d.nen.hinh].trong, line = d.may.line, nh = d.nhan, D = luoiDay(t), out = [], net = [], note = [], put = (nhom, ten, m) => out.push({ nhom, mau: nhom, ten, m });
    const c = nh.bat ? { ry: nh.vi / 100 * co } : null, ranh = c && nh.cach !== 'lien' && duCho(bk, nh.cach, c.ry, nh.cao, D) ? nh.cach === 'truot' ? ranhTruot(c.ry, nh.cao, D, nh.truot) : ngam(c.ry, nh.cao, D) : null;
    const sg = d.nen.hinh === 'tron' ? 256 : 400, ngoai = Array.from({ length: sg }, (_, i) => { const a = i / sg * TAU, r = bk(a); return [r * Math.cos(a), r * Math.sin(a)]; }); put('nen', 'nen', phap(tam(ngoai, t, Math.min(.8, t / 3), ranh), 30));
    for (const s of d.nen.khuyen === 'khong' ? [] : d.nen.khuyen === 'duoi' ? [-1] : d.nen.khuyen === 'tren' ? [1] : [1, -1]) { const r = 4.2, l = 2.1, y = s * (bk(s * Math.PI / 2) + r * .55); put('khuyen', 'khuyen', H.turn(H.revolve([[l, 0], [r, 0], [r, t * .75], [l, t * .75]], 56), 0, 0, 0, y)); }
    // Nét nổi đặt đúng lên mặt nền, không cắm chân vào: nền in liền một mặt phẳng xong hết rồi máy mới đổi sang màu nét nổi.
    // mỗi lớp nổi dựng riêng và nhớ lại: đổi nhẫn hay đổi chữ thì không phải dựng lại hoa văn
    const nen = () => new O.Nen(R + 1, q.kb), chung = [co, d.nen.hinh, t, q.n, q.kb, q.tol], dung = (nhom, ten, khoa, f, mep) => { const m = nhoLai(JSON.stringify([nhom, chung, khoa]), () => { const F = nen(); f(F); return F.used ? O.khoi(F, () => t, 0, q.tol, { thap: .12, mep, ha: CHIM }) : { trong: true }; }); if (!m.trong) put(nhom, ten, m); };
    const L = lop(d, q.n, line * 1.02 / Rv / (d.chu.co / 100)), v = d.vien; if (L.vien) { dung('vien', 'vien', ['goc', v.cao], F => { F.lay(L.vien, Rv); lungChu(F, 'tron', v.cao + CHIM); }, .42); net.push(['Nét hồi văn', .0176 * Rv]); }
    else if (v.bat) { const w0 = Math.min(line, Math.max(line, .0165 * Rv)), a = v.ke ? .818 : .80, b = v.ke ? .92 : .965; dung('vien', 'vien', [v, line], F => { if (v.ke) for (const [r, w] of [[.957, .043], [.786, .033]]) O.vanh(F, r * Rv, Math.max(2 * line, w * Rv), v.cao * 1.25 + CHIM, true); O.dai(F, v.kieu, a * Rv, (b - a) * Rv, v.cao + CHIM, w0, { dam: v.dam / 100, phang: true }); }); net.push(['Nét viền', 2 * Math.max(w0, (b - a) * Rv * (O.DAI[v.kieu].dam || .1) * v.dam / 100)]); }
    if (L.hoavan) { dung('hoavan', 'hoa van', [d.hoa.cao], F => { F.lay(L.hoavan, Rv); lungChu(F, 'tron', d.hoa.cao + CHIM); }, .4); net.push(['Cành và gân hoa', .016 * Rv]); }
    if (L.chu) { const u = d.chu, chuoi = u.noi.replace(/\s+/g, ' '); if (L.chu.bad) note.push(`Bộ chữ vẽ tay chưa có ký tự “${L.chu.bad}”. Đổi sang kiểu chữ khác.`); else { const z = u.co / 100; dung('chu', 'chu ' + chuoi, [Object.assign({}, u, { mask: u.mask ? u.mask.id : 0 }), d.hoa.bat], F => { F.lay(L.chu.F, Rv * z, { xoay: u.xoay * RAD, dx: u.dx * co / 90, dy: u.dy * co / 90 }); F.khoet((x, y) => bk(Math.atan2(y, x)) - .9 - Math.hypot(x, y)); lungChu(F, u.lung, u.cao + CHIM); }, u.lung === 'phang' ? 0 : u.lung === 'vat' ? .45 : .34); if (L.chu.F.thin) net.push([`Chữ “${chuoi.slice(0, 16)}”`, L.chu.F.thin * Rv * z]); } }
    let cham = false; if (L.chu && L.chu.F && d.vien.bat) { const F = L.chu.F, u = d.chu, z = u.co / 100, lim = d.vien.kieu === 'goc' || d.vien.ke ? .768 : .79, a = u.xoay * RAD, dx = u.dx * co / 90 / Rv, dy = u.dy * co / 90 / Rv; for (let i = 0; i < F.S.length && !cham; i += 3) if (F.S[i] > 0) { const x = ((i % F.n) - F.n / 2) / F.k * z, y = (F.n / 2 - (i / F.n | 0)) / F.k * z; cham = Math.hypot(x * Math.cos(a) - y * Math.sin(a) + dx, x * Math.sin(a) + y * Math.cos(a) + dy) > lim; } }
    return { parts: out, net, note, cham, ranh: !!ranh };
  }
  // miếng thử nhỏ để dò độ hở rãnh trượt trước khi in cả mặt
  function thu(d) { const t = d.nen.day, D = luoiDay(t), rh = d.nhan.cao, h = rh + 5, n = tam(chia([[-15, -h - 1], [15, -h - 1], [15, h - 1], [-15, h - 1]], 1.5), t, .4, ranhTruot(rh / 2, rh, D, d.nhan.truot)), k = H.join([phap(duoiEn(0, rh, -3.5, D)), phap(khoi6(-CO - 3, CO + 3, 0, rh, -6, -3))]); return { tam: phap(n, 30), luoi: doi(k, (x, y, z) => [x, -z, y]) }; }

  // ---------- Các món cần in ----------
  const cm = v => String(v).replace('.', '-'), dung4 = (x, y, z) => [x, -z, y]; // nhẫn và khối liền in đứng theo trục quả
  function mon(d) { // danh sách món theo bản vẽ, chưa dựng hình
    const L = []; if (d.nhan.bat && d.nhan.cach === 'lien') { for (const s of d.nai) L.push({ id: `lien-${cm(s.cm)}`, loai: 'lien', s, ten: `Mặt liền nhẫn, nải ${String(s.cm).replace('.', ',')} cm`, file: `mat-lien-nhan-nai-${cm(s.cm)}cm` }); return L; }
    for (const co of [...new Set(d.nai.map(s => s.co))].sort((a, b) => b - a)) L.push({ id: `mat-${co}`, loai: 'mat', co, s: d.nai.find(s => s.co === co), nai: d.nai.filter(s => s.co === co).map(s => s.cm), ten: `Mặt chữ ${co} mm`, file: `mat-${co}mm` });
    if (d.nhan.bat) { for (const s of d.nai) L.push({ id: `nhan-${cm(s.cm)}`, loai: 'nhan', s, ten: `Nhẫn nải ${String(s.cm).replace('.', ',')} cm`, file: `nhan-nai-${cm(s.cm)}cm` }); if (d.nhan.cach === 'truot') L.push({ id: 'thu', loai: 'thu', ten: 'Miếng thử rãnh trượt', file: 'mieng-thu-ranh-truot', khong: true }); } return L;
  }
  function dungMon(d, x, q) { // một món đúng chiều in, đáy ở z = 0. ve: ma trận đưa món về hệ của mặt (cột trước)
    const note = []; let parts = [], ve = null, net = []; const giua = (P, doi1) => { const b = H.bounds(P.map(p => p.m)), cx = (b.lo[0] + b.hi[0]) / 2, cy = (b.lo[1] + b.hi[1]) / 2, z = b.lo[2]; for (const p of P) p.m = H.turn(p.m, 0, -z, -cx, -cy); return doi1(cx, cy, z); };
    if (x.loai === 'mat') { const m = mat(d, x.co, q); parts = m.parts; net = m.net; x.cham = m.cham; note.push(...m.note); ve = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }
    else if (x.loai === 'nhan' || x.loai === 'lien') { const n = nhan(d, x.s); if (n.loi) note.push(n.loi); if (x.loai === 'lien') { const m = mat(d, x.s.co, q); parts = m.parts; net = m.net; x.cham = m.cham; note.push(...m.note); } if (n.m) parts.push({ nhom: 'nhan', mau: 'nhan', ten: 'nhan', m: n.m }); if (!parts.length) return { parts, note, net, loi: n.loi }; for (const p of parts) p.m = doi(p.m, dung4); ve = giua(parts, (cx, cy, z) => [1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, cx, z, -cy, 1]); if (n.m) net.push(['Thành nhẫn', d.nhan.day]); x.nhan = n; }
    else if (x.loai === 'thu') { const m = thu(d); parts = [{ nhom: 'nen', mau: 'nen', ten: 'tam thu', m: H.turn(m.tam, 0, 0, 0, d.nhan.cao / 2 + 4) }, { nhom: 'nhan', mau: 'nhan', ten: 'luoi thu', m: H.turn(m.luoi, 0, 0, 0, -d.nhan.cao / 2 - 9) }]; ve = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }
    return { parts, note, net, ve };
  }
  return { GOC, GAN, MAY, BANG, BO, HINH, VIEN, datTen, tenGoc, coMacDinh, chuan, lay, nhua, soCuon, mauCua: (d, k) => d.cuon[soCuon(d, k)], chep, doNai, goiNai, moNai, datNai, nai, cho, nhan, mat, mon, dungMon, bao, duCho, phap, lat, thu, lop };
})();
if (typeof module !== 'undefined') module.exports = Treo;
