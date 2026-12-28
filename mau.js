// Bản vẽ mẫu, giá trị mặc định, chỉnh bản vẽ về đúng khuôn và bốc mẫu ngẫu nhiên.
// Mọi số đo là mm hoặc % như ghi ở từng ô chỉnh. Vòng 0 là vòng cánh ngoài cùng.
var Mau = (function () {
  'use strict';
  const chep = o => JSON.parse(JSON.stringify(o));
  const VAN = { kieu: 'sen', so: 12, rong: 1, cao: .6, chim: false, mat: 'trong', tu: 5, den: 94, phong: 100 };
  const VONG = { n: 9, xoay: 0, goc: 8, nang: 0, vuon: 100, cao: 60, a0: 40, a1: 48, phinh: 36, uon: 0, rong: 100, nhon: 52, bung: 46, eo: 52, that: 25, vai: 35, khum: 34, mep: 0, gon: 0, gonSo: 3, ranh: .5, xoan: 0, lom: 0, lomRong: 40, day0: 5, day1: 3, tn: 0, suong: 0, van: VAN, giua: { rong: 0, cao: 0 }, vien: { rong: 0, cao: 0, hai: false }, mau2: { kieu: 'khong', muc: 30 } };
  const DE = { kieu: 'khong', cao: 8, rong: 100, chan: 92, cong: 0, eo: 45, mui: 0, muiSau: 40, vien: 'khong', vienRong: 6, vienNoi: .8, vuon: 60, roi: false };
  const MAT = { kieu: 'nhuy', rong: 98, cao: 1.4, nen: false, nenCao: .8, tam: 'guong', tamRong: 62, tamCao: 1.6, hat: true, hatTo: 100, hatKieu: 'noi', so: 40, lop: 3, dai: 96, manh: .92, phan: 1.9, lech: 40, cong: 18, so2: 14, tang: 3, chim: 6, nguong: 50, phong: 100, bong: false };
  const CHU = { bat: true, noi: 'Phúc', phong: 'tay', dam: false, kieu: 'giua', co: 100, cao: 1.4, xoay: 0, dx: 0, dy: 0, cach: 'noi', lung: 'tron', o: 70, lap: 1, nguoc: false };
  const VIEN = { bat: true, kieu: 'hoi-van', o: 98, rong: 6.5, cao: 1, ke: true, dam: 100 };
  const TRIEN = { bat: true, noi: 'Phúc', net: '', phong: 'tay', dam: false, noi0: 'canh', hinh: 'vuong', kieu: 'am', rong: 20, cao: 1, co: 100, xoay: 0, goc: 0, xa: 60, vien: 0, vienDoi: false, vong: 1, doc: 60, moi: true };
  const MAY = { dau: .4, line: .42, lop: .2, goc: 42, dap: true, nhua: 'PETG', may: 'a1', bx: 256, by: 256, bz: 256 };
  // Màu đi theo cuộn nhựa: cuon là danh sách màu nhựa, gan cho biết phần nào dùng cuộn số mấy (đếm từ 0)
  const GAN = { canh: 0, canhb: 1, cot: 0, long: 0, guong: 1, nhuy: 1, phan: 1, hat: 1, hoavan: 1, trienvien: 1, chu: 2, trien: 2, de: 3, devien: 1 }; // khóa có thêm số (canh1, chu0) thì đè lên khóa chung
  const GOC = { loai: 'sen', ten: 'Đĩa hoa', D: 200, H: 52, long: 48, day: 2.4, thanh: 8, hat: 1, may: MAY, de: DE, mat: MAT, chu: [], vien: [], trien: [], vong: [VONG], cuon: ['#efa0bd', '#ecb93a', '#b3201a', '#3c8a4c'], gan: GAN };
  // Trộn phần chỉnh vào phần gốc, chỉ nhận đúng khóa và đúng kiểu dữ liệu
  const tron = (goc, sua) => { const o = {}; for (const k in goc) { const a = goc[k], b = sua ? sua[k] : undefined; if (Array.isArray(a)) o[k] = Array.isArray(b) ? chep(b) : chep(a); else if (a && typeof a === 'object') o[k] = tron(a, b && typeof b === 'object' ? b : {}); else o[k] = b === undefined || b === null || typeof b !== typeof a || (typeof b === 'number' && !isFinite(b)) ? a : b; } return o; };
  const anh = a => a && a.w > 0 && a.h > 0 && a.w <= 600 && a.h <= 600 && typeof a.b64 === 'string' ? { id: String(a.id || a.b64.length + a.b64.slice(40, 60)), w: a.w | 0, h: a.h | 0, b64: a.b64 } : undefined;
  function chuan(d) { // bản vẽ bất kỳ (mẫu, file người dùng mở) → bản vẽ đủ khóa
    d = d || {}; const o = tron(GOC, d); o.vong = (Array.isArray(d.vong) && d.vong.length ? d.vong : [{}]).slice(0, 5).map(v => { const r = tron(VONG, v); r.n = Math.max(3, Math.min(24, Math.round(r.n))); const a = v && v.van && anh(v.van.anh); if (a) r.van.anh = a; return r; });
    const list = (L, G) => (Array.isArray(L) ? L : []).slice(0, 8).map(t => tron(G, t)); o.chu = list(d.chu, CHU); o.vien = list(d.vien, VIEN); o.trien = list(d.trien, TRIEN); const m = d.mat && anh(d.mat.anh); if (m) o.mat.anh = m;
    const hop = x => typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x); o.cuon = (Array.isArray(d.cuon) ? d.cuon : []).filter(hop).slice(0, 8).map(x => x.toLowerCase()); if (!o.cuon.length) o.cuon = GOC.cuon.slice(); const G = d.gan || {}; o.gan = {}; for (const k in GAN) o.gan[k] = GAN[k]; for (const k in G) if (/^[a-z]+\d?b?$/.test(k) && Number.isInteger(G[k])) o.gan[k] = G[k]; for (const k in o.gan) o.gan[k] = Math.max(0, Math.min(o.cuon.length - 1, o.gan[k])); if (!LOAI[o.loai]) o.loai = 'sen'; return o;
  }
  // Khóa màu của một phần (canh0, canh1b, chu2, guong…) → số cuộn nhựa, màu
  const ho = k => { const m = /^canh\d+(b?)$/.exec(k); return m ? (m[1] ? 'canhb' : 'canh') : k.replace(/\d+$/, ''); };
  const soCuon = (d, k) => { const g = d.gan[k] !== undefined ? d.gan[k] : d.gan[ho(k)]; return g === undefined ? 0 : Math.min(g, d.cuon.length - 1); }, mauCua = (d, k) => d.cuon[soCuon(d, k)];
  const V = o => tron(VONG, o), van = (kieu, o) => Object.assign({}, VAN, { kieu }, o);
  const LOAI = { sen: { ten: 'Hoa sen', dia: 'Đĩa hoa sen' }, mai: { ten: 'Hoa mai', dia: 'Đĩa hoa mai' }, dao: { ten: 'Hoa đào', dia: 'Đĩa hoa đào' } };

  // ---------- Bộ nhựa ----------
  const BANG = {
    'sen-hong': { ten: 'Sen hồng', cuon: ['#ef9dbb', '#ecb93a', '#b3201a', '#3c8a4c'], gan: { hat: 3 } },
    'sen-trang': { ten: 'Sen trắng', cuon: ['#f5f4ec', '#df6d98', '#e0ac31', '#7fa03a'], gan: { canhb: 1, guong: 3, nhuy: 2, phan: 2, hat: 2, hoavan: 2, trienvien: 2, chu: 3, trien: 3, de: 3, devien: 2 } },
    'sen-do': { ten: 'Sơn son', cuon: ['#ad241c', '#e3ad33'], gan: { chu: 0, trien: 1, de: 0 } },
    'sen-tim': { ten: 'Sen tím', cuon: ['#b594d2', '#ecb93a', '#5b3a86', '#3c8a4c'], gan: { canhb: 2, hat: 3 } },
    'mai-vang': { ten: 'Mai vàng', cuon: ['#f6c21c', '#c43f1c', '#6d8f2c'], gan: { guong: 2, hat: 2, chu: 1, trien: 1, de: 2 } },
    'mai-do': { ten: 'Mai tứ quý', cuon: ['#c5271e', '#f3bd1b', '#2f6b2c'], gan: { guong: 2, hat: 2, chu: 1, trien: 1, de: 2 } },
    'mai-trang': { ten: 'Mai trắng', cuon: ['#f7f7f1', '#c99a22', '#86a03c', '#b3201a'], gan: { guong: 2, hat: 2, chu: 3, trien: 3, de: 2 } },
    'dao-phai': { ten: 'Đào phai', cuon: ['#f6b3c6', '#cf3f6b', '#eebf45', '#6f8f45'], gan: { canhb: 1, cot: 0, guong: 2, nhuy: 1, phan: 2, hat: 2, hoavan: 1, trienvien: 1, chu: 1, trien: 1, de: 3, devien: 2 } },
    'dao-bich': { ten: 'Đào bích', cuon: ['#cb2a5f', '#f1c545', '#5d7f3c', '#8f1440'], gan: { canhb: 3, chu: 1, trien: 1, de: 2 } },
    'hy': { ten: 'Đỏ vàng', cuon: ['#c4262b', '#efc348'], gan: { chu: 1, trien: 1, de: 0 } },
    'men-ngoc': { ten: 'Men ngọc', cuon: ['#9fcab0'], gan: {} },
    'men-lam': { ten: 'Men lam', cuon: ['#f0f2f3', '#1f4e8c'], gan: { guong: 0, chu: 1, trien: 1, de: 0 } },
    'mot-mau': { ten: 'Một màu ngà', cuon: ['#e6e1d5'], gan: {} },
  };
  const nhua = (id, cuon, gan) => ({ cuon: cuon || BANG[id].cuon.slice(), gan: Object.assign({}, GAN, BANG[id].gan, gan) });

  // ---------- Bộ mẫu ----------
  const sen0 = { loai: 'sen', D: 200, H: 56, long: 48, thanh: 8 }, S1 = { n: 9, goc: 8, cao: 62, a0: 42, a1: 46 }, S2 = { n: 9, xoay: 50, goc: 2, nang: .6, vuon: 82, cao: 100, a0: 52, a1: 70, rong: 102, khum: 42 };
  const mai0 = { loai: 'mai', D: 200, H: 32, long: 26, thanh: 0 }, M1 = { n: 5, goc: -14, cao: 100, a0: 0, a1: 40, phinh: 46, rong: 97, nhon: 0, bung: 60, eo: 34, that: 50, vai: 36, khum: 26, ranh: 0, gon: .8, van: van('quat', { so: 14, cao: .5 }) }, NHUYMAI = { tam: 'cum', tamRong: 22, tamCao: 2.4, so: 22, lop: 2, dai: 62, cong: 30 };
  const dao0 = { loai: 'dao', D: 190, H: 36, long: 24, thanh: 0 }, D1 = { n: 5, goc: -12, cao: 100, a0: 0, a1: 45, phinh: 44, rong: 112, nhon: 0, bung: 58, eo: 36, that: 40, vai: 30, khum: 28, ranh: .8, xoan: 5, lom: 6, lomRong: 34, van: van('quat', { so: 12, cao: .5 }) }, NHUYDAO = { tam: 'sao', tamRong: 60, tamCao: 1, so: 16, lop: 2, dai: 80, cong: 40, phan: 2.4 };
  const BO = [
    { id: 'sen-phuc', ta: 'Hai tầng cánh, gương vàng, chữ Phúc vẽ tay', d: { ...sen0, ten: 'Sen Phúc', chu: [{}], vong: [V(S1), V(S2)], ...nhua('sen-hong') } },
    { id: 'sen-ba-tang', ta: 'Ba tầng cánh nở trên lá sen', d: { ...sen0, ten: 'Sen ba tầng', D: 220, H: 64, long: 42, mat: { tamRong: 72 }, de: { kieu: 'la-sen', cao: 1.6, rong: 134, mui: 9 }, vong: [V({ n: 10, goc: 10, cao: 50, a0: 40, a1: 42, rong: 96 }), V({ n: 10, xoay: 50, goc: 5, nang: .6, vuon: 88, cao: 78, a0: 47, a1: 58, rong: 98 }), V({ n: 10, goc: 0, nang: 1.2, vuon: 70, cao: 100, a0: 56, a1: 78, rong: 104, khum: 44 })], ...nhua('sen-hong') } },
    { id: 'sen-guong', ta: 'Gương sen đầy hạt, đầu cánh nhuộm đậm', d: { ...sen0, ten: 'Sen gương hạt', H: 60, mat: { tamRong: 70, tamCao: 2.4, hatTo: 120, so: 44 }, vong: [V({ ...S1, n: 8, mau2: { kieu: 'dau', muc: 34 } }), V({ ...S2, n: 8, mau2: { kieu: 'dau', muc: 34 } })], ...nhua('sen-trang') } },
    { id: 'sen-trong-dong', ta: 'Mặt trống đồng, chim Lạc, cánh sơn son', d: { ...sen0, ten: 'Sen trống đồng', D: 230, H: 50, long: 56, mat: { kieu: 'trong', cao: 1, rong: 97 }, vong: [V({ n: 12, goc: 8, cao: 62, a0: 44, a1: 48, rong: 98, nhon: 62, van: van('gon', { so: 7, cao: .6 }) }), V({ n: 12, xoay: 50, goc: 2, nang: .6, vuon: 86, cao: 100, a0: 52, a1: 70, rong: 98, nhon: 62, khum: 40, van: van('gon', { so: 7, cao: .6 }) })], ...nhua('sen-do') } },
    { id: 'sen-dai', ta: 'Đài cao bày lễ, chữ Lộc, thành đế hồi văn', d: { ...sen0, ten: 'Đài sen Lộc', D: 190, H: 50, chu: [{ noi: 'Lộc' }], de: { kieu: 'cao', cao: 44, rong: 101, chan: 98, eo: 58 }, vong: [V({ ...S1, a0: 46, a1: 50, cao: 66 }), V(S2)], ...nhua('sen-hong', ['#dd5a82', '#ecb93a', '#a51c1c'], { hat: 1, de: 2 }) } },
    { id: 'sen-tho', ta: 'Chữ Thọ tròn, triện viền cánh sen, một màu men', d: { ...sen0, ten: 'Sen Thọ men ngọc', D: 210, H: 40, long: 58, mat: { kieu: 'tho', cao: 1.4, rong: 62 }, vien: [{ kieu: 'canh-sen', o: 98, rong: 7, cao: 1.2 }], vong: [V({ n: 16, goc: 6, cao: 100, a0: 44, a1: 50, rong: 100, nhon: 44, khum: 40, van: van('la', { so: 8, cao: .6 }), giua: { rong: 1.8, cao: .7 }, vien: { rong: 1.6, cao: .5, hai: false } })], ...nhua('men-ngoc') } },
    { id: 'mai-vang', ta: 'Năm cánh tròn, nhụy đỏ', d: { ...mai0, ten: 'Mai vàng', mat: NHUYMAI, vong: [V(M1)], ...nhua('mai-vang') } },
    { id: 'mai-loc', ta: 'Dấu triện Lộc trên từng cánh, viền mép nổi', d: { ...mai0, ten: 'Mai Tài Lộc', D: 210, mat: NHUYMAI, trien: [{ noi: 'Lộc', noi0: 'canh', rong: 25, doc: 66 }], vong: [V({ ...M1, vien: { rong: 2.4, cao: .8, hai: false } })], ...nhua('mai-vang') } },
    { id: 'mai-kep', ta: 'Hai tầng mười cánh, mép lượn sóng', d: { ...mai0, ten: 'Mai kép', D: 210, H: 40, mat: { ...NHUYMAI, tamRong: 26, so: 26, dai: 50 }, vong: [V({ ...M1, cao: 74, gon: 1.4, gonSo: 4 }), V({ ...M1, xoay: 50, goc: -12, nang: 1.4, vuon: 76, cao: 100, a0: 14, a1: 56, khum: 32, gon: 1.4, gonSo: 4 })], ...nhua('mai-vang') } },
    { id: 'mai-tu-quy', ta: 'Cánh đỏ, hạt đen, gân lá', d: { ...mai0, ten: 'Mai tứ quý', H: 34, mat: { tam: 'cum', tamRong: 34, tamCao: 3.4, so: 14, lop: 1, dai: 56, cong: 10, phan: 2.6 }, vong: [V({ ...M1, rong: 104, van: van('la', { so: 9, cao: .5 }), giua: { rong: 2, cao: .7 } })], ...nhua('mai-do') } },
    { id: 'dao-phai', ta: 'Cánh khía đầu, hơi xoắn, gốc hồng đậm', d: { ...dao0, ten: 'Đào phai', mat: NHUYDAO, vong: [V({ ...D1, mau2: { kieu: 'goc', muc: 34 } })], ...nhua('dao-phai', null, { cot: 1 }) } },
    { id: 'dao-bich', ta: 'Hai tầng cánh dày, đế múi', d: { ...dao0, ten: 'Đào bích kép', D: 200, H: 44, mat: { ...NHUYDAO, tamRong: 52, so: 18, dai: 58 }, de: { kieu: 'mui', cao: 6, mui: 5, rong: 108, chan: 102 }, vong: [V({ ...D1, cao: 74 }), V({ ...D1, xoay: 50, goc: -11, nang: 1.4, vuon: 76, cao: 100, a0: 14, a1: 60, khum: 34 })], ...nhua('dao-bich') } },
    { id: 'dao-xuan', ta: 'Lòng rộng, chữ Xuân và lời chúc chạy vòng', d: { ...dao0, ten: 'Đào chúc xuân', D: 220, H: 34, long: 54, thanh: 6, mat: { kieu: 'tron' }, chu: [{ noi: 'Xuân', co: 62 }, { noi: 'Vạn Sự Như Ý', kieu: 'vong', o: 66, co: 8.5, cao: 1, lung: 'phang' }], vien: [{ kieu: 'hoa-nho', o: 98, rong: 6, ke: true }], vong: [V({ ...D1, n: 5, goc: 4, cao: 100, a0: 36, a1: 46, phinh: 34, rong: 104, bung: 50, eo: 74, that: 10, khum: 24, xoan: 3 })], ...nhua('dao-phai') } },
    { id: 'dao-hy', ta: 'Song hỷ cho đám cưới, vân mây viền ngoài', d: { ...dao0, ten: 'Đào song hỷ', D: 210, H: 32, long: 52, thanh: 6, mat: { kieu: 'hy', cao: 1.2, rong: 74 }, vien: [{ kieu: 'may', o: 98, rong: 7 }], vong: [V({ ...D1, n: 8, goc: 4, cao: 100, a0: 38, a1: 46, phinh: 34, rong: 104, bung: 50, eo: 70, that: 10, khum: 28, xoan: 0, lom: 4 })], ...nhua('hy') } },
  ];
  const lay = id => chuan(chep((BO.find(b => b.id === id) || BO[0]).d));

  // ---------- Bốc ngẫu nhiên: vẫn giữ dáng từng loài hoa ----------
  function ngau(loai, seed, rng) {
    const r = rng(seed), a = (x, y) => x + (y - x) * r(), n = (x, y) => Math.round(a(x, y)), c = L => L[Math.floor(r() * L.length)], co = p => r() < p, d = { loai, hat: n(1, 9999), may: MAY }; const VT = loai === 'sen' ? ['sen', 'sen', 'la', 'gon', 'quat', 'mang', 'tram', 'vay'] : ['quat', 'quat', 'la', 'nep', 'mang', 'gon'], vt = c(VT), vv = van(vt, { so: vt === 'gon' ? n(5, 9) : vt === 'vay' || vt === 'tram' ? n(6, 10) : n(9, 16), cao: Math.round(a(.4, .8) * 5) / 5, chim: co(.15) });
    const m2 = co(.4) ? { kieu: c(['dau', 'goc', 'vien', 'haimat']), muc: n(20, 42) } : { kieu: 'khong', muc: 30 }, vien = co(.25) ? { rong: 2, cao: .6, hai: false } : { rong: 0, cao: 0, hai: false }, giua = vt === 'la' ? { rong: 1.8, cao: .7 } : { rong: 0, cao: 0 };
    if (loai === 'sen') { const t = c([1, 2, 2, 2, 3]), cn = c([8, 9, 10, 12, 16]), nh = n(38, 74); Object.assign(d, { D: n(17, 23) * 10, long: n(42, 56), thanh: n(5, 9) }); d.H = Math.round(d.D * a(.2, .3)); d.vong = [{ ...S1, n: cn, a0: n(40, 48), a1: n(42, 54), cao: t === 1 ? 100 : t === 2 ? n(58, 72) : 50, nhon: nh, rong: n(94, 104) }]; if (t > 2) d.vong.push({ ...S2, n: cn, goc: 5, vuon: 88, cao: 78, a0: 47, a1: 58, nhon: nh, khum: 36 }); if (t > 1) d.vong.push({ ...S2, n: cn, xoay: t > 2 ? 0 : 50, vuon: t > 2 ? 70 : n(78, 88), a1: n(62, 84), nhon: nh, uon: co(.2) ? -n(8, 24) : 0 }); Object.assign(d, nhua(c(['sen-hong', 'sen-hong', 'sen-trang', 'sen-do', 'sen-tim', 'men-ngoc', 'men-lam']))); }
    else { const mai = loai === 'mai', t = c([1, 1, 2]), B = mai ? M1 : D1, rongLong = co(.35); Object.assign(d, { D: n(17, 22) * 10, long: rongLong ? n(46, 56) : n(24, 28), thanh: rongLong ? 6 : 0 }); d.H = Math.round(d.D * (t > 1 ? a(.19, .24) : a(.15, .2))); const sua = rongLong ? { goc: 4, a0: 36, a1: 46, phinh: 34, bung: 50, eo: 72, that: 10, khum: n(20, 30) } : { khum: n(20, 34) }; d.vong = [{ ...B, ...sua, cao: t > 1 ? 74 : 100, gon: Math.round(a(0, 1.6) * 5) / 5, xoan: mai ? 0 : n(0, 8), lom: mai ? 0 : n(3, 9), rong: n(96, 112) }]; if (t > 1) d.vong.push({ ...d.vong[0], xoay: 50, goc: rongLong ? 1 : -11, nang: 1.4, vuon: 77, cao: 100, a0: rongLong ? 50 : 14, a1: 58 }); Object.assign(d, nhua(c(mai ? ['mai-vang', 'mai-vang', 'mai-do', 'mai-trang'] : ['dao-phai', 'dao-bich', 'dao-phai']))); if (!rongLong) d.mat = mai ? { ...NHUYMAI, so: n(16, 28), dai: n(48, 70) } : { ...NHUYDAO, so: n(12, 20), dai: n(60, 86) }; }
    for (const v of d.vong) Object.assign(v, { van: chep(vv), mau2: chep(m2), vien: chep(vien), giua: chep(giua), tn: 0 });
    if (d.long > 40) { const k = c(['nhuy', 'nhuy', 'trong', 'mai-may', 'xoay', 'tho', 'tron']); d.mat = k === 'nhuy' ? { so: n(28, 52), tamRong: n(52, 74), hatKieu: co(.3) ? 'lo' : 'noi' } : k === 'mai-may' ? { kieu: k, nen: true, cao: 1.4 } : k === 'trong' ? { kieu: k, nen: true, cao: 1 } : { kieu: k, cao: 1, rong: k === 'tho' ? 66 : 92, so2: n(6, 10), nen: co(.4) }; if (k === 'nhuy' || k === 'mai-may' || k === 'tron') if (co(.75)) d.chu = [{ noi: c(['Phúc', 'Lộc', 'Thọ', 'Tài', 'An', 'Xuân', 'Tâm', 'Đức']), co: k === 'mai-may' ? 78 : k === 'tron' ? 72 : 100 }]; if (k === 'tho' || k === 'tron') d.vien = [{ kieu: c(['hoi-van', 'canh-sen', 'may', 'day-leo', 'hoa-nho', 'chu-t', 'song']), o: 98, rong: 6.5 }]; }
    const e = c(['khong', 'khong', 'vanh', 'mui', loai === 'sen' ? 'la-sen' : 'dai', 'cao']); d.de = e === 'vanh' ? { kieu: e, cao: 8, rong: 101, chan: 104, vien: co(.5) ? c(['hoi-van', 'rang', 'song']) : 'khong', vienRong: 5 } : e === 'mui' ? { kieu: e, cao: 6, mui: d.vong[0].n, rong: 107, chan: 104 } : e === 'la-sen' ? { kieu: e, cao: 1.6, rong: 134, mui: 9 } : e === 'cao' ? { kieu: e, cao: n(32, 46), rong: 101, chan: n(92, 104), eo: n(50, 66) } : { kieu: e }; d.ten = LOAI[loai].dia + ' ' + d.hat; return chuan(d);
  }
  return { GOC, VONG, VAN, DE, MAT, CHU, VIEN, TRIEN, MAY, GAN, LOAI, BANG, BO, chuan, lay, ngau, chep, tron, nhua, ho, soCuon, mauCua };
})();
if (typeof module !== 'undefined') module.exports = Mau;
