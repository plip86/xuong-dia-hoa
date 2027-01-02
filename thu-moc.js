// Móc khóa thú flexi: bản vẽ, danh sách con, và phần dựng khối chạy ở luồng phụ bằng máy nặn thu.wasm.
// Mỗi con là một bộ tham số d.p (mm theo cỡ gốc 100 %), sáu vai màu m1..m6 gán vào cuộn nhựa. Tên tham số và danh sách con nằm ở thu-ds.js.
var ThuMoc = (function () {
  'use strict';
  const node = typeof module !== 'undefined', H = node ? require('./hinh.js') : Hinh, T0 = node ? require('./treo.js') : Treo, DS = node ? require('./thu-ds.js') : THU_MOC_DS, { clamp } = H, chep = x => JSON.parse(JSON.stringify(x));
  // ---------- Máy nặn ----------
  let X = null, dang = null, goc = ''; if (!node) try { goc = new URL('.', self.location.href).href; } catch (e) { goc = ''; }
  const TEP = 'thu.wasm?v=eeb169eb', nap = buf => X ? Promise.resolve() : dang || (dang = (async () => { const b = buf || (node ? require('fs').readFileSync(__dirname + '/' + TEP) : await (async () => { const r = await fetch(goc + TEP); if (!r.ok) throw new Error('Không tải được máy nặn, mã ' + r.status); return r.arrayBuffer(); })()), x = (await WebAssembly.instantiate(b, {})).instance.exports; if (x.so() !== DS.tham.length) throw new Error('Máy nặn khác bản với trang, tải lại trang giúp'); X = x; })().catch(e => { dang = null; throw e; }));
  const F32 = () => new Float32Array(X.memory.buffer), I32 = () => new Int32Array(X.memory.buffer), U8 = () => new Uint8Array(X.memory.buffer);

  // ---------- Tham số ----------
  const P0 = Object.fromEntries(DS.tham), VAI = ['', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6'], TENVAI = { m1: 'long chinh', m2: 'phan sang', m3: 'mat den', m4: 'dom mat', m5: 'mau phu', m6: 'mau nhan' };
  const laMau = k => /^c[A-Z]/.test(k), KIEU = { tai: 10, dinh: 15, mom: 12, mat: 4, mieng: 3, van: 14, tay: 6, chan: 6, bung: 2, duoi: 4, chop: 4, duoiMau: 2, bom: 4, vanMinh: 4, hinh: 3, no: 2, may: 2, maHong: 1, rau: 1, rang: 1, canhXen: 1, rauDe: 1, luoi: 1 }; // tham số chọn kiểu: số lớn nhất
  const KHOANG = { A: [10, 15], B: [8.6, 12], C: [10, 13.5], ma: [.5, 1.4], tl: [1, 1], taiTo: [.55, 1.4], taiCao: [-3, 1.5], momTo: [.7, 1.25], matX: [4.2, 7.6], matY: [-1.5, 9], matTo: [.7, 1.2], soDuoi: [1, 7], duoiTo: [.75, 1.2], khe: [.3, .6], to: [1, 1], maX: [0, 11], maY: [-5, 1], cuoi: [.5, 1.1] };
  const MAY = Object.assign({}, T0.MAY, { lop: .16, nhua: 'PLA' }), NHOM = { rung: 'Rừng', cung: 'Thú cưng', trai: 'Nông trại', chim: 'Chim', nuoc: 'Dưới nước', than: 'Rồng, kỳ lân…' }, GIAP = ['chuot', 'trau', 'cop', 'meo', 'rong', 'ran', 'ngua', 'detailoc', 'khi', 'ga', 'cunvang', 'heo'];
  // Sáu vai màu gộp lại theo cuộn nhựa trùng nhau
  const gopMau = M => { const cuon = [], gan = {}; M.forEach((m, i) => { const c = '#' + m; let j = cuon.indexOf(c); if (j < 0) { j = cuon.length; cuon.push(c); } gan['m' + (i + 1)] = j; }); return { cuon, gan }; };
  const LOAI = {}; for (const [id, ten, nhom, mau, p] of DS.con) LOAI[id] = { id, ten, nhom, p: Object.assign({}, P0, p), ...gopMau(mau) };
  const DAU = DS.con[0][0], GOC = { mon: 'thu', con: DAU, ten: '', tenTheo: '', tl: 100, khe: .45, p: P0, cuon: [], gan: {}, may: MAY };
  const BO = DS.con.map(([id, ten, nhom]) => ({ id: 'thu-' + id, con: id, nhom, d: { ten, con: id, p: LOAI[id].p, cuon: LOAI[id].cuon, gan: LOAI[id].gan } }));
  // Vai màu nào thật sự có mặt trên con này
  const DUNG = { cTai: p => p.tai > 0, cMang: p => p.tai === 4 || p.tai === 7 || p.dinh === 8, cVanhTai: p => p.tai > 0 && p.tai !== 4 && p.tai !== 7, cDinh: p => p.dinh > 0 && p.dinh !== 10 && p.dinh !== 8, cBom: p => p.bom > 0 || p.van === 12, cMom: p => [1, 2, 6, 7, 8, 11, 12].includes(p.mom) || p.rauDe > 0, cMui: p => [1, 3, 4, 5, 7, 12].includes(p.mom) || [1, 5].includes(p.chan), cVan: p => p.van > 0 && ![2, 7, 11, 12, 13].includes(p.van), cVan2: p => [2, 3, 7, 8, 11, 12, 13].includes(p.van), cVanh: p => p.mat === 2 || p.mat === 4, cMa: p => p.maHong > 0 || p.luoi > 0, cMay: p => p.may > 0, cNet: p => p.mieng > 0, cTat: p => p.tay === 0 || p.tay === 4 || p.chan === 0 || p.chan === 3, cDem: p => p.tay === 0 || p.chan === 0, cBung: p => p.bung > 0, cCanh: p => p.tay === 1 || p.tay === 2, cDuoi2: p => p.duoiMau > 0 || p.canhXen > 0 || p.chop === 2, cChop: () => true, cNguc: () => true, cGiua: () => true, cHong: () => true, cChanSau: p => p.chan === 0, cVanMinh: p => p.vanMinh > 0 && p.vanMinh < 4, cNo: p => p.no > 0, cHinh: p => p.hinh > 0 };
  const vaiDung = p => { const S = new Set(['m1', 'm3', 'm4']); for (const k in DUNG) if (DUNG[k](p)) S.add('m' + p[k]); return S; };
  const datTen = d => { const b = BO.find(x => x.id === d.tenTheo); if (!b) d.tenTheo = ''; else d.ten = b.d.ten; return d; }, tenGoc = () => BO[0].id;
  function chuan(d) {
    d = d || {}; const o = chep(GOC); if (d.may && typeof d.may === 'object') for (const k in o.may) if (typeof d.may[k] === typeof o.may[k]) o.may[k] = d.may[k]; o.con = LOAI[d.con] ? d.con : DAU; const L = LOAI[o.con]; if (typeof d.ten === 'string') o.ten = d.ten.slice(0, 60); o.tenTheo = typeof d.tenTheo === 'string' ? d.tenTheo : ''; if (isFinite(d.tl)) o.tl = clamp(Math.round(d.tl), 80, 160); if (isFinite(d.khe)) o.khe = clamp(Math.round(d.khe * 100) / 100, .3, .6);
    o.p = Object.assign({}, L.p); for (const k in P0) { if (!d.p || !isFinite(d.p[k]) || d.p[k] === null) continue; const v = +d.p[k], K = KHOANG[k]; o.p[k] = laMau(k) ? clamp(Math.round(v), 1, 6) : k in KIEU ? clamp(Math.round(v), 0, KIEU[k]) : K ? clamp(v, K[0], K[1]) : o.p[k]; } o.p.soDuoi = Math.round(o.p.soDuoi); o.p.khe = P0.khe;
    const C = Array.isArray(d.cuon) ? d.cuon.filter(x => typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x)).slice(0, 8).map(x => x.toLowerCase()) : []; o.cuon = C.length ? C : L.cuon.slice(); for (const k of VAI.slice(1)) o.gan[k] = clamp(d.gan && Number.isInteger(d.gan[k]) ? d.gan[k] : C.length ? 0 : L.gan[k], 0, o.cuon.length - 1); if (!o.ten && !o.tenTheo) o.tenTheo = 'thu-' + o.con; return datTen(o);
  }
  const lay = id => { const b = BO.find(x => x.id === id) || BO[0]; return chuan(Object.assign({}, b.d, { tenTheo: b.id })); }, soCuon = (d, k) => Math.min(d.gan[k] === undefined ? 0 : d.gan[k], d.cuon.length - 1);
  // Trộn đại: đầu một con, tay chân con khác, đuôi con khác nữa, màu theo con cho cái đầu
  const PHAN = { dau: ['A', 'B', 'C', 'ma', 'tai', 'taiTo', 'taiCao', 'dinh', 'mom', 'momTo', 'mat', 'matX', 'matY', 'matTo', 'mieng', 'van', 'maHong', 'may', 'rau', 'bom', 'cNet', 'rang', 'rauDe', 'luoi', 'maX', 'maY', 'cuoi', 'cTai', 'cMom', 'cMui', 'cVan', 'cVan2', 'cDinh', 'cMang', 'cVanh', 'cMa', 'cMay', 'cVanhTai', 'cBom'], minh: ['tay', 'chan', 'bung', 'vanMinh', 'canhXen', 'cTat', 'cDem', 'cBung', 'cCanh', 'cNguc', 'cChanSau', 'cGiua', 'cHong', 'cVanMinh'], duoi: ['duoi', 'soDuoi', 'duoiMau', 'duoiTo', 'chop', 'cChop', 'cDuoi2'] };
  function tron(rnd) { const c = L => L[Math.floor(rnd() * L.length)], ids = Object.keys(LOAI).filter(k => k !== 'ran'), a = LOAI[c(ids)], b = LOAI[c(ids)], e = LOAI[c(ids)], p = Object.assign({}, a.p); for (const k of PHAN.minh) p[k] = b.p[k]; for (const k of PHAN.duoi) p[k] = e.p[k]; p.no = rnd() < .25 ? 1 : 0; p.hinh = p.bung !== 2 && rnd() < .3 ? 1 + Math.floor(rnd() * 2) : 0; return { con: a.id, ten: a.ten + ' ' + ['lai', 'phép thuật', 'vui vẻ', 'bí ẩn', 'tinh nghịch'][Math.floor(rnd() * 5)], tenTheo: '', p, cuon: a.cuon.slice(), gan: Object.assign({}, a.gan) }; }

  // ---------- Dựng ----------
  // Mỗi đốt giữ lại theo dấu vân tay của tham số có ảnh hưởng tới nó: đổi mắt thì chỉ nặn lại đầu
  const KD = PHAN.dau.concat('no', 'cNo'), KN = KD.concat('tay', 'cTat', 'cDem', 'bung', 'cBung', 'cCanh', 'cNguc', 'canhXen', 'cDuoi2', 'vanMinh', 'cVanMinh'), KB = ['B', 'bung', 'cBung', 'cGiua', 'hinh', 'cHinh', 'vanMinh', 'cVanMinh'], KH = ['B', 'chan', 'cTat', 'cDem', 'cMui', 'cHong', 'cChanSau', 'bung', 'cBung', 'vanMinh', 'cVanMinh'], KU = ['B', 'duoi', 'soDuoi', 'duoiMau', 'duoiTo', 'chop', 'cChop', 'cDuoi2'], KHOA = [KD, KN, KB, KH];
  const khoTho = new Map(); let KHO_MAX = 40; const giu = (k, v) => { khoTho.delete(k); khoTho.set(k, v); while (khoTho.size > KHO_MAX) khoTho.delete(khoTho.keys().next().value); return v; };
  function lay1(i, h, sai) { // nặn đốt i rồi chép ra khỏi bộ nhớ máy nặn. sai > 0: kèm lưới gọn để xuất file
    let k = X.luoi(i, h, sai ? 0 : 1, 2) >> 2, I = I32(); const F = F32(), U = U8(), nv = I[k + 3], nq = I[k + 5], so = I[k + 6], v0 = I[k] >> 2, n0 = I[k + 1] >> 2, a0 = I[k + 2], q0 = I[k + 4] >> 2, r = { V: F.slice(v0, v0 + nv * 3), Nn: F.slice(n0, n0 + nv * 3), A: sai || !a0 ? new Uint8Array(nv).fill(230) : U.slice(a0, a0 + nv), Q: I.slice(q0, q0 + nq * 5), nq, so };
    if (sai) { k = X.gon(sai) >> 2; I = I32(); const G = F32(), nt = I[k + 3], t0 = I[k + 2] >> 2; r.gon = { V: G.slice(I[k] >> 2, (I[k] >> 2) + I[k + 1] * 3), T: I.slice(t0, t0 + nt * 4), nt }; } return r;
  }
  const khop = i => { const k = X.dot(i) >> 2, F = F32(); return { y: F[k], z: F[k + 1], tren: F[k + 2], duoi: F[k + 3], dx: F[k + 4] }; };
  function dungThu(d, h, sai) { // → { L: [{ r, khop }], S }
    const S = d.tl / 100, khe = d.khe / S, duoi = '|' + h.toFixed(3) + (sai ? 'g' + sai.toFixed(4) : '') + '|' + khe.toFixed(4); X.dau(); const p = X.cap(DS.tham.length * 4), F = F32(); DS.tham.forEach(([k], i) => { F[(p >> 2) + i] = k === 'khe' ? khe : d.p[k]; }); const n = X.thu(p), L = [];
    for (let i = 0; i < n; i++) { const key = (i < 4 ? i : 'u' + i) + ':' + (KHOA[i] || KU).map(k => d.p[k]).join(',') + duoi, co = khoTho.get(key); L.push({ r: giu(key, co || lay1(i, h, sai)), khop: khop(i) }); } return { L, S };
  }
  function dungMieng(d, h, sai) { const S = d.tl / 100, key = 'mieng|' + S + '|' + h + '|' + sai, co = khoTho.get(key); if (co) return { L: giu(key, co), S }; X.dau(); const n = X.mieng(S), L = []; for (let i = 0; i < n; i++) L.push({ r: lay1(i, h, sai), khop: khop(i) }); return { L: giu(key, L), S }; }

  // ---------- Cử động ----------
  const I4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], nhan = (a, b) => { const o = []; for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o.push(a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]); return o; };
  const quayZ = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, p[0] - c * p[0] + s * p[1], p[1] - s * p[0] - c * p[1], 0, 1]; };
  function tuThe(K, t) { const o = {}; let M = I4; K.forEach((k, i) => { if (i) { const g = t < 0 ? 0 : Math.sin((t - i * .085) * H.TAU) * (i === 1 ? 7 : 14); M = nhan(M, quayZ([0, k[0]], g * H.RAD)); } o['d' + i] = M; }); return o; }
  // Xếp kín bàn thành hàng thẳng. b: hộp bao một con; thap: chừa góc trái phía sau cho Prime tower
  function xepKin(b, bx, by, thap) { const le = 4, khe = 2.4, D = b.x + khe, A = b.y + khe, m = Math.floor((by - 2 * le + khe) / A), k = Math.floor((bx - 2 * le + khe) / D), L = []; for (let j = 0; j < m; j++) for (let i = 0; i < k; i++) { const x = (i - (k - 1) / 2) * D, y = (j - (m - 1) / 2) * A; if (thap && x - b.x / 2 < -bx / 2 + 56 && y + b.y / 2 > by / 2 - 44) continue; L.push({ x, y }); } return L; }
  const DAT = '<metadata key="brim_type" value="no_brim"/><metadata key="enable_support" value="0"/><metadata key="wall_loops" value="3"/><metadata key="sparse_infill_density" value="15%"/>'; // cài sẵn trong 3MF: khớp in liền nên không viền, không chống đỡ
  return { nap, get X() { return X; }, DS, P0, KIEU, KHOANG, VAI, TENVAI, NHOM, GIAP, LOAI, GOC, BO, PHAN, vaiDung, DUNG, gopMau, chuan, lay, datTen, tenGoc, soCuon, tron, dungThu, dungMieng, tuThe, xepKin, DAT, khoTho };
})();
if (typeof module !== 'undefined') module.exports = ThuMoc;
