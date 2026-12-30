// Thú có khớp: mỗi con ráp từ vài bộ phận nặn sẵn (đầu, mình, nón, đuôi), lưới nạp về khi cần. mm, y lên trên, z ra phía người xem.
// Danh sách con và tên file lưới nằm ở con-ds.js. Màu tính theo vai m1..m8, mỗi con tự nối vai vào cuộn nhựa.
var Con = (function () {
  'use strict';
  const node = typeof module !== 'undefined', H = node ? require('./hinh.js') : Hinh, T0 = node ? require('./treo.js') : Treo, DS = node ? require('./con-ds.js') : THU_DS;
  const { clamp } = H, VAI = 8, chep = x => JSON.parse(JSON.stringify(x));
  const LOAI = {}; for (const c of DS.con) LOAI[c[0]] = { ten: c[1], ta: c[2], nhom: c[3], bo: c[4], cuon: c[5].map(x => '#' + x), mau: c[6], gan: c[7] || null };
  const DAU = DS.con[0][0], GOC = { mon: 'con', con: DAU, tl: 100, ten: '', tenTheo: '', cuon: [], gan: {}, may: chep(T0.GOC.may) }; GOC.may.lop = .2;
  const ganGoc = id => { const o = {}, g = LOAI[id].gan; for (let i = 1; i <= VAI; i++) o['m' + i] = g ? g[i - 1] === undefined ? 0 : g[i - 1] : i - 1; return o; };
  const BO = DS.con.map(c => ({ id: 'con-' + c[0], con: c[0], nhom: c[3], ta: c[2], d: { ten: c[1], con: c[0] } })), tenCon = k => LOAI[k].ten;
  const datTen = d => { const b = BO.find(x => x.id === d.tenTheo); if (b && b.con !== d.con) d.tenTheo = 'con-' + d.con; return H.datTen(d, BO, () => '', () => tenCon(d.con)); }, tenGoc = d => 'con-' + d.con;
  function chuan(d) {
    d = d || {}; const o = chep(GOC), la = !LOAI[d.con]; if (!la) o.con = d.con; if (d.may && typeof d.may === 'object') for (const k in o.may) if (typeof d.may[k] === typeof o.may[k]) o.may[k] = d.may[k];
    if (typeof d.ten === 'string' && !la) o.ten = d.ten; if (typeof d.tenTheo === 'string') o.tenTheo = d.tenTheo; if (isFinite(d.tl) && !la) o.tl = clamp(Math.round(d.tl), 100, 150);
    const C = !la && Array.isArray(d.cuon) ? d.cuon.filter(x => typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x)).slice(0, 8).map(x => x.toLowerCase()) : []; o.cuon = C.length ? C : LOAI[o.con].cuon.slice(); const g = ganGoc(o.con); for (const k in g) { const v = !la && d.gan && Number.isInteger(d.gan[k]) ? d.gan[k] : g[k]; o.gan[k] = clamp(v, 0, o.cuon.length - 1); } if (la) { o.ten = tenCon(o.con); o.tenTheo = 'con-' + o.con; } else o.tenTheo = H.tenTheoCu(d, o, BO); return datTen(o);
  }
  const lay = id => chuan((BO.find(b => b.id === id) || BO[0]).d);

  // ---------- Nạp và mở gói lưới ----------
  const kho = new Map(); let goc = node ? '' : new URL('.', self.location.href).href;
  function moGoi(buf) {
    const u = new Uint8Array(buf), v = new DataView(buf); if (String.fromCharCode(u[0], u[1], u[2], u[3]) !== 'THU1') throw new Error('Gói lưới hỏng'); const n = v.getUint32(4, true), J = JSON.parse(new TextDecoder().decode(u.subarray(8, 8 + n))); let o = 8 + n; const vi = () => { let r = 0, s = 0, b; do { b = u[o++]; r |= (b & 127) << s; s += 7; } while (b > 127); return r; }, K = [];
    for (const [manh, mau, nv, nt, ngoai] of J.khoi) { const idx = new Uint32Array(nt * 3), pos = new Float32Array(nv * 3); let h = 0; for (let i = 0; i < idx.length; i++) { const c = vi(); if (c) idx[i] = h - c; else idx[i] = h++; } const a = [0, 0, 0]; for (let i = 0; i < pos.length; i++) { const q = vi(), k = i % 3; a[k] += q & 1 ? -(q + 1) / 2 : q / 2; pos[i] = a[k] * J.buoc + J.lo[k]; } K.push({ manh, mau, pos, idx, ngoai }); }
    return { manh: J.manh.map(m => ({ ten: m[0], cha: m[1], khop: m[2], truc: m[3], the: m[4] || [0, 0] })), moc: J.moc, dung: !!J.dung, khoi: K };
  }
  // Mặt để xem: chỉ lấy mặt ngoài, pháp tuyến mượt qua chỗ giáp màu, giữ gãy ở cạnh gắt hơn 42 độ
  function matXem(G) {
    const nay = G.manh.map(() => new Map()), Q = 500, cos = Math.cos(42 * H.RAD); for (const k of G.khoi) { const nt = k.ngoai; k.fn = new Float32Array(nt * 3); for (let t = 0; t < nt; t++) { const a = k.idx[t * 3] * 3, b = k.idx[t * 3 + 1] * 3, c = k.idx[t * 3 + 2] * 3, P = k.pos, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; k.fn[t * 3] = uy * vz - uz * vy; k.fn[t * 3 + 1] = uz * vx - ux * vz; k.fn[t * 3 + 2] = ux * vy - uy * vx; } }
    const ma = (k, i) => { const P = k.pos; return ((Math.round(P[i * 3] * Q) + 65536) * 131072 + Math.round(P[i * 3 + 1] * Q) + 65536) * 65536 + Math.round(P[i * 3 + 2] * Q); };
    let so = 0; for (const k of G.khoi) { const nv = k.pos.length / 3; k.nut = new Int32Array(nv).fill(-1); for (let i = 0; i < k.ngoai * 3; i++) { const v = k.idx[i]; if (k.nut[v] < 0) { const m = ma(k, v); let q = nay[k.manh].get(m); if (q === undefined) { q = so++; nay[k.manh].set(m, q); } k.nut[v] = q; } } }
    const dem = new Int32Array(so + 1); for (const k of G.khoi) for (let i = 0; i < k.ngoai * 3; i++) dem[k.nut[k.idx[i]] + 1]++; for (let i = 0; i < so; i++) dem[i + 1] += dem[i]; const w = dem.slice(), F = new Float32Array(dem[so] * 3); for (const k of G.khoi) for (let i = 0; i < k.ngoai * 3; i++) { const q = w[k.nut[k.idx[i]]]++, t = (i / 3 | 0) * 3; F[q * 3] = k.fn[t]; F[q * 3 + 1] = k.fn[t + 1]; F[q * 3 + 2] = k.fn[t + 2]; }
    for (const k of G.khoi) { const n3 = k.ngoai * 3, idx = new Uint32Array(n3), P = [], N = [], dau = new Map(); for (let i = 0; i < n3; i++) { const v = k.idx[i], t = (i / 3 | 0) * 3, fx = k.fn[t], fy = k.fn[t + 1], fz = k.fn[t + 2], fl = Math.hypot(fx, fy, fz) || 1e-12, q = k.nut[v]; let x = 0, y = 0, z = 0; for (let j = dem[q]; j < dem[q + 1]; j++) { const gx = F[j * 3], gy = F[j * 3 + 1], gz = F[j * 3 + 2], gl = Math.hypot(gx, gy, gz) || 1e-12; if ((gx * fx + gy * fy + gz * fz) > cos * gl * fl) { x += gx; y += gy; z += gz; } } const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; const m = v * 262144 + ((x * 31 + 32) | 0) * 4096 + ((y * 31 + 32) | 0) * 64 + ((z * 31 + 32) | 0); let e = dau.get(m); if (e === undefined) { e = P.length / 3; dau.set(m, e); P.push(k.pos[v * 3], k.pos[v * 3 + 1], k.pos[v * 3 + 2]); N.push(x, y, z); } idx[i] = e; } k.ve = { pos: Float32Array.from(P), nor: Float32Array.from(N), idx }; k.fn = k.nut = null; }
    return G;
  }
  const taiGoi = async ten => { let g = kho.get(ten); if (!g) { g = (async () => { const f = DS.goi[ten]; if (!f) throw new Error('Thiếu bộ phận ' + ten); const r = await fetch(goc + 'thu/' + f); if (!r.ok) throw new Error('Không tải được lưới, mã ' + r.status); return matXem(moGoi(await r.arrayBuffer())); })(); kho.set(ten, g); g.catch(() => kho.delete(ten)); if (kho.size > 24) kho.delete(kho.keys().next().value); } g = await g; g.xong = true; san.set(ten, g); if (san.size > 24) san.delete(san.keys().next().value); return g; }, san = new Map();
  const nap = d => Promise.all([...LOAI[d.con].bo, 'thu'].map(b => taiGoi(b[0] === '@' ? b.slice(1).split('@')[0] : b)));

  // ---------- Ráp ----------
  // Gói đầu tiên quyết định khung khớp; các gói sau gắn thêm vào mảnh cùng tên
  function rap(id) { const L = LOAI[id].bo.map(b => san.get(b)), manh = [], so = new Map(); L.forEach(G => G.manh.forEach(m => { if (!so.has(m.ten)) { so.set(m.ten, manh.length); manh.push({ ten: m.ten, cha: m.cha < 0 ? null : G.manh[m.cha].ten, khop: m.khop, truc: m.truc, the: m.the }); } })); for (const m of manh) m.cha = m.cha === null ? -1 : so.get(m.cha); const khoi = L.flatMap(G => G.khoi.map(k => ({ manh: so.get(G.manh[k.manh].ten), mau: k.mau, k }))); return { manh, khoi, dung: L.some(G => G.dung), moc: L.reduce((v, G) => G.moc || v, null) }; }
  const thu = (m, t) => t === 1 ? m : { pos: m.pos.map(v => v * t), nor: m.nor, idx: m.idx };
  function dungMon(d, x) { const t = d.tl / 100; if (x.loai === 'thu') { const G = san.get('thu'); return { manh: ['thu'], parts: G.khoi.map(k => ({ manh: 'thu', nhom: 'm1', mau: 'm1', ten: 'mieng thu', m: thu(k, t), ve: thu(k.ve, t) })) }; } const R = rap(d.con), C = LOAI[d.con].mau; return { khung: R.manh.map(m => ({ ten: m.ten, cha: m.cha, khop: m.khop.map(v => v * t), truc: m.truc, the: m.the })), dung: R.dung, parts: R.khoi.map(o => ({ manh: R.manh[o.manh].ten, nhom: 'm' + o.mau, mau: 'm' + o.mau, ten: R.manh[o.manh].ten + ' ' + (C[o.mau - 1] || o.mau), m: thu(o.k, t), ve: thu(o.k.ve, t) })) }; }
  function mon(d) { return [{ id: 'con-0', loai: 'con', ten: d.ten, file: '' }, { id: 'thu', loai: 'thu', ten: 'Miếng thử khớp', file: 'mieng-thu-khop', khong: true }]; }

  // ---------- Cử động ----------
  const I4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], nhan = (a, b) => { const o = []; for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o.push(a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]); return o; };
  const quay = (p, v, a) => { const l = Math.hypot(v[0], v[1], v[2]) || 1, x = v[0] / l, y = v[1] / l, z = v[2] / l, c = Math.cos(a), s = Math.sin(a), k = 1 - c, m = [c + x * x * k, y * x * k + z * s, z * x * k - y * s, 0, x * y * k - z * s, c + y * y * k, z * y * k + x * s, 0, x * z * k + y * s, y * z * k - x * s, c + z * z * k, 0, 0, 0, 0, 1]; for (let i = 0; i < 3; i++) m[12 + i] = p[i] - (m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2]); return m; };
  function dat(khung, dung, goc) { const M = {}, L = []; khung.forEach((m, i) => { const g = goc(m, i); L.push(m.cha < 0 ? (dung ? [1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0, 0, 0, 1] : I4) : nhan(L[m.cha], nhan(quay(m.khop, [0, 0, 1], g[0] * H.RAD), quay(m.khop, [m.truc[1], -m.truc[0], 0], g[1] * H.RAD)))); M[m.ten] = L[i]; }); return M; }
  // t < 0: đứng yên. Con in đứng thì ngả ra trước mặt người xem và để chân rũ xuống như lúc treo
  function tuThe(khung, dung, t) { const sau = []; khung.forEach(m => sau.push(m.cha < 0 ? 0 : sau[m.cha] + 1)); return dat(khung, dung, (m, i) => { const song = t < 0 ? 0 : Math.sin((t - sau[i] * .11) * H.TAU); if (dung) return [m.the[0] + song * 9, m.the[1]]; if (t < 0 || m.cha < 0) return [0, 0]; const nhanh = khung.some((q, j) => j !== i && sau[j] === sau[i]); return [nhanh ? (m.khop[0] < 0 ? -1 : 1) * 10 * (1 + song) * (sau[i] % 2 ? 1 : -1) : song * 13, 0]; }); }
  const tuTheAnh = (id, the) => { const R = rap(id); return dat(R.manh, R.dung, (m, i) => (the && the[i]) || m.the); }, mocCua = id => rap(id).moc;

  // Xếp kín bàn thành hàng thẳng. b: hộp bao một con; thap: chừa góc trái phía sau cho Prime tower
  function xepKin(b, bx, by, thap) { const le = 4, khe = 2.4, D = b.x + khe, A = b.y + khe, m = Math.floor((by - 2 * le + khe) / A), k = Math.floor((bx - 2 * le + khe) / D), L = []; for (let j = 0; j < m; j++) for (let i = 0; i < k; i++) { const x = (i - (k - 1) / 2) * D, y = (j - (m - 1) / 2) * A; if (thap && x - b.x / 2 < -bx / 2 + 56 && y + b.y / 2 > by / 2 - 44) continue; L.push({ x, y }); } return L; }
  const DAT = '<metadata key="brim_type" value="no_brim"/><metadata key="enable_support" value="0"/><metadata key="wall_loops" value="3"/><metadata key="sparse_infill_density" value="15%"/>'; // cài sẵn trong 3MF
  return { LOAI, NHOM: DS.nhom, GOC, BO, ANH: DS.anh, chuan, lay, datTen, tenGoc, ganGoc, nap, moGoi, matXem, dungMon, mon, tuThe, tuTheAnh, mocCua, soCuon: T0.soCuon, xepKin, DAT, datSan: (ten, g) => san.set(ten, g) };
})();
if (typeof module !== 'undefined') module.exports = Con;
