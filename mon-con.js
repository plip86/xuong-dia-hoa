// Món Thú có khớp: chọn con trong bộ sưu tập, gán cuộn nhựa, cỡ, và nghịch thử khớp ngay trên màn hình.
/* global XM, Con */
(function () {
  'use strict';
  const { h, nghe, thay, doi, doi2, K, nghePhu, mau, nhom, soVN, ve, HINH, hienTab } = XM; let d = null, loc = '', tim = '', phanRap = 'dau', timRap = '';
  const anh1 = id => Con.ANH[id] ? 'thu/anh/' + Con.ANH[id] : '', bo = v => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
  const chonCon = b => { if (d.con === b.con) return; thay(Object.assign({}, b.d, { tl: d.tl }), { giuMay: true, giuCho: true }); };
  // Bộ sưu tập: lọc theo nhóm, gõ tên để tìm; ảnh chỉ tải khi cuộn tới
  function boSuuTap() {
    const L = Con.BO.map(b => ({ b, k: bo(b.d.ten + ' ' + b.ta + ' ' + Con.NHOM[b.nhom]), e: h('button', { type: 'button', onclick: () => chonCon(b) }, h('img', { src: anh1(b.con), alt: '', loading: 'lazy', decoding: 'async', width: 270, height: 360 }), h('span', null, h('b', null, b.d.ten), h('small', null, b.ta))) })), N = ['', ...Object.keys(Con.NHOM).filter(k => L.some(x => x.b.nhom === k))], dem = h('p', { class: 'mo', role: 'status' }), luoi = h('div', { class: 'mau thu' }, L.map(x => x.e));
    const B = N.map(k => h('button', { type: 'button', onclick: () => { loc = k; tim = o.value = ''; loc1(); } }, k ? Con.NHOM[k] : 'Tất cả')), o = h('input', { type: 'search', placeholder: 'Tìm tên, ví dụ: mèo, Tết', 'aria-label': 'Tìm thú', value: tim, autocomplete: 'off', oninput: () => { tim = o.value; loc1(); } });
    const loc1 = () => { const q = bo(tim.trim()); let n = 0; for (const x of L) { const hien = q ? x.k.includes(q) : !loc || x.b.nhom === loc; x.e.hidden = !hien; if (hien) n++; } B.forEach((b, i) => b.setAttribute('aria-pressed', String(!q && N[i] === loc))); dem.textContent = n ? '' : 'Không có con nào tên vậy. Thử từ khác hoặc bấm Tất cả.'; dem.hidden = !!n; }; loc1();
    nghe(() => { for (const x of L) x.e.setAttribute('aria-pressed', String(d.con === x.b.con)); }); if (loc) setTimeout(() => { const b = B[N.indexOf(loc)]; if (b && b.parentNode) b.parentNode.scrollLeft = b.offsetLeft - b.parentNode.offsetLeft - 60; }); return [h('div', { class: 'locthu', role: 'group', 'aria-label': 'Lọc theo nhóm' }, B), L.length > 20 ? o : null, dem, luoi];
  }
  // Tự ráp: đổi từng bộ phận, phần nào không đụng tới thì giữ nguyên hình và màu
  const datRap = e => { if (d.con === Con.TU) { doi(() => Object.assign(d, e)); hienTab(true); } else thay(Object.assign({}, d, e, { ten: '', tenTheo: 'con-' + Con.TU }), { giuMay: true, giuCho: true }); };
  function tuRap() {
    const bo1 = Con.boCua(d), P = [['dau', 'Đầu'], ['minh', 'Mình'], ['non', 'Nón'], ['duoi', 'Đuôi']].filter(p => p[0] !== 'duoi' || bo1 && Con.BP[bo1[0]].duoi); if (!P.some(p => p[0] === phanRap)) phanRap = 'dau';
    const dang = bo1 ? bo1[{ minh: 0, dau: 1, non: 2, duoi: 3 }[phanRap]] : null, coTim = phanRap === 'dau' || phanRap === 'minh', dem = h('p', { class: 'mo', role: 'status' }), L = Con.DSBO[phanRap].map(id => { const b = Con.BP[id], ten = b.ten + (b.ta ? ' ' + b.ta : ''); return { k: bo(ten), e: h('button', { type: 'button', title: ten, 'aria-label': ten, 'aria-pressed': String(id === dang), onclick: () => { if (id !== dang) datRap(Con.doiBo(d, phanRap, id)); } }, h('img', { src: anh1(id), alt: '', loading: 'lazy', decoding: 'async', width: 168, height: 168 }), phanRap === 'dau' ? null : h('span', null, b.ten)) }; });
    const o = h('input', { type: 'search', placeholder: phanRap === 'dau' ? 'Tìm đầu, ví dụ: thỏ, mếu' : 'Tìm mình, ví dụ: áo, bánh', 'aria-label': 'Tìm bộ phận', value: coTim ? timRap : '', autocomplete: 'off', oninput: () => { timRap = o.value; loc2(); } }), loc2 = () => { const q = coTim ? bo(timRap.trim()) : ''; let n = 0; for (const x of L) { x.e.hidden = !!q && !x.k.includes(q); if (!x.e.hidden) n++; } dem.textContent = n ? '' : 'Không có. Thử từ khác.'; dem.hidden = !!n; }; loc2();
    return [h('div', { class: 'dautab' }, h('h2', null, 'Tự ráp'), h('button', { type: 'button', class: 'nut vang', onclick: () => datRap(Con.ngauNhien(Math.random)) }, 'Trộn đại một con')), bo1 ? null : h('p', { class: 'mo' }, 'Con này nặn liền khối, không tháo ra được. Chọn một cái đầu là bắt đầu ráp con mới.'),
      h('div', { class: 'locthu', role: 'group', 'aria-label': 'Bộ phận' }, P.map(p => h('button', { type: 'button', 'aria-pressed': String(p[0] === phanRap), onclick: () => { phanRap = p[0]; timRap = ''; hienTab(); } }, p[1]))),
      coTim ? o : null, dem, h('div', { class: 'bopham' + (phanRap === 'dau' ? '' : ' coten') }, phanRap === 'non' ? h('button', { type: 'button', class: 'khongco', 'aria-pressed': String(dang === ''), onclick: () => { if (dang) datRap(Con.doiBo(d, 'non', '')); } }, 'Không nón') : null, L.map(x => x.e))];
  }
  const bang = {
    mau: () => [h('h2', null, 'Chọn con'), boSuuTap()],
    rap: tuRap,
    nhua: () => { const C = Con.loai(d), N = Con.nhomVai(d), tat = N.flatMap(n => n.vai); return [h('h2', null, 'Màu và cỡ'),
      h('div', { class: 'bangmau' }, h('button', { type: 'button', onclick: () => doi2(() => { d.cuon = C.cuon.slice(); d.gan = Con.ganGoc(d); }) }, h('i', null, C.cuon.map(c => h('u', { style: 'background:' + c }))), 'Màu gốc'), h('button', { type: 'button', onclick: () => doi2(() => { for (const k in d.gan) d.gan[k] = 0; }) }, h('i', null, h('u', { style: 'background:' + d.cuon[0] })), 'In một màu')),
      nghePhu(() => new Set(tat.map(k => d.gan[k])).size === 1 ? 'Một màu thì khỏi đổi nhựa, in nhanh nhất, nhưng mắt mũi chìm vào màu thân. In xong lấy bút sơn chấm mắt.' : ''),
      N.map(n => mau(n.vai, n.ten)),
      K(() => d, 'tl', 'Cỡ', 100, 150, 1, '%', { goi: () => d.tl > 100 ? 'Phóng to thì khe khớp rộng theo, lắc lỏng hơn một chút.' : 'Đừng thu nhỏ dưới 100 % trong phần mềm cắt lớp, khe khớp hẹp lại là dính.' })]; },
  };
  // Nghịch thử: cho các khớp đung đưa
  let luot = 0; function nghich() { const so = ++luot, t0 = performance.now(), dat = t => { const k = XM.khung, q = XM.kq; if (!k || !q || !q.tin.khung || !k.canh) return; const M = Con.tuThe(q.tin.khung, q.tin.dung, t); for (const x of k.canh.L) if (M[x.vat]) x.M = M[x.vat]; k.bongHong = true; k.veLai(); }; const buoc = () => { if (so !== luot) return; if (XM.man !== 've' || XM.mon.id !== 'con' || XM.goc !== 'nghich') { if (XM.mon && XM.mon.id === 'con') dat(-1); return; } dat(((performance.now() - t0) / 2600) % 1); requestAnimationFrame(buoc); }; buoc(); }
  const phan = n => ({ khoa: n, nhom: n, f: p => p.nhom === n }), het = () => true;
  XM.dangKy({
    id: 'con', ten: 'Thú có khớp', chuan: Con.chuan, datTen: Con.datTen, tenGoc: Con.tenGoc, lay: Con.lay, macDinh: () => Con.lay(Con.BO[0].id), nap: x => { d = x; }, soCuon: Con.soCuon, bang, chonCua: () => null,
    muc: { mau: { ten: 'Chọn con', nhom: het, nhin: [0, 1.5], anh: anh1(Con.BO[0].con) }, rap: { ten: 'Tự ráp', nhom: het, nhin: [0, 1.5], anh: anh1(Con.DSBO.dau[0]) || anh1(Con.BO[1].con) }, nhua: { ten: 'Màu, cỡ', nhom: het, nhin: [.5, .8], anh: anh1(Con.BO[0].con) } },
    goc: [['truoc', 'Mặt trước'], ['nghieng', 'Nhìn nghiêng'], ['nghich', 'Nghịch thử']], huong: { truoc: { y: 0, p: 1.36 }, nghieng: { y: .55, p: .74 }, nghich: { y: .1, p: 1.2, k: 1.14 } }, canh: () => 'truoc',
    goi: () => d,
    soDo: (kq, k) => (kq && kq.tin && kq.tin.rong ? `${soVN(kq.tin.rong, 0)} × ${soVN(kq.tin.dai, 0)} mm` : '') + (k ? `, ${soVN(k.L[0].gram, 1)} g, ${k.L[0].mau} màu` : ''),
    cham(p) { return { tab: 'nhua', chon: phan(p.nhom) }; },
    chip(c) { return { ten: Con.tenVai(d)[c.nhom] || Con.loai(d).ten, khoa: c.nhom + d.con, o: { ten: 'cỡ', dv: '%', nhip: 5, min: 100, max: 150, buoc: 1, lay: () => d.tl, dat: v => { d.tl = v; } } }; },
    khiXem: k => { if (k === 'nghich') nghich(); },
    anh: (w, hh) => { const k = XM.khung, q = XM.kq; if (XM.goc === 'nghich' && k && k.canh && q && q.tin.khung) { const M = Con.tuThe(q.tin.khung, q.tin.dung, -1); for (const x of k.canh.L) if (M[x.vat]) x.M = M[x.vat]; } return XM.anhCanh('truoc', w, hh, 0, 1.45); },
    phuMon: v => v.loai === 'thu' ? 'In trước một miếng, lắc được mới in nguyên con' : 'In một lượt, khớp lắc được ngay', xepKin: Con.xepKin, giupIn: { nhiet: true },
    mo: 'Lưới đã nặn sẵn cho in không cần chống đỡ.',
  });
})();
