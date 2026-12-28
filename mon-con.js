// Món Móc khóa thú: chọn con, chữ trên bụng, màu nhựa, cỡ.
/* global XM, Con, ANH_MAU */
(function () {
  'use strict';
  const { h, nghe, doi, thay, hienTab, gat, K, nghePhu, mau, boMau, chonPhong, oChu, theChon, soVN } = XM; let d = null;
  const anh1 = id => ANH_MAU[id] || '', xeNay = () => Object.keys(Con.XE).find(k => Con.XE[k].tl === d.tl) || '';
  const chonXe = () => theChon({ ten: 'Dùng cho xe nào', ds: Object.keys(Con.XE).map(k => [k, Con.XE[k].ten, Con.XE[k].ta]), lay: xeNay, dat: k => { d.tl = Con.XE[k].tl; }, veLai: false });
  const chonCon = b => { const cu = d; if (cu.con === b.con) return; const chuGoc = Con.lay('con-' + cu.con).chu.noi, giu = cu.chu.noi !== chuGoc; thay(Object.assign({}, b.d, { tl: cu.tl, chu: giu ? cu.chu : b.d.chu }), { giuMay: true }); }; // đã gõ chữ riêng thì đổi con vẫn giữ chữ
  function oKem() { const a = h('textarea', { rows: 1, spellcheck: false, placeholder: 'Anh Tuấn\nChị Lan', oninput: () => doi(() => { d.them = a.value.slice(0, 400); }, 'chu-kem') }); nghe(() => { if (document.activeElement !== a) a.value = d.them; a.rows = Math.max(3, Math.min(8, a.value.split('\n').length)); }); return XM.nhom('In kèm chữ khác', !!d.them, h('label', null, h('span', { class: 'ten' }, 'Mỗi dòng một chữ'), a), nghePhu(() => { const n = Con.chuKhac(d).length; return n ? `Lấy file ra ${n + 1} con cùng màu, chung một bàn vẫn chỉ đổi nhựa hai lần.` : 'Ví dụ danh sách tên khách. Tối đa 11 dòng.'; })); }
  const bang = {
    mau: () => [h('h2', null, 'Chọn con'), Object.keys(Con.NHOM).map(k => [h('h3', null, Con.NHOM[k]), h('div', { class: 'mau' }, Con.BO.filter(b => b.nhom === k).map(b => h('button', { type: 'button', 'aria-pressed': String(d.con === b.con), onclick: () => chonCon(b) }, h('img', { src: anh1(b.id), alt: '', loading: 'lazy' }), h('span', null, h('b', null, b.d.ten), h('small', null, b.ta)))))])],
    chu: () => { const t = d.chu; return [h('div', { class: 'dau2' }, h('h2', null, 'Chữ trên bụng'), gat({ ten: 'Hiện', lay: () => t.bat, dat: v => { t.bat = v; } })), oChu(t, 'Gõ chữ, Enter để xuống dòng', ['Phúc', 'Lộc', 'Thọ', 'Tài', 'An', 'Từ Từ', 'Né Nắng']), chonPhong(t), K(() => d.chu, 'co', 'Cỡ chữ', 50, 130, 1, '%', { goi: () => XM.kq && XM.kq.tin && XM.kq.tin.cham ? 'Chữ to quá có thể tràn khỏi bụng.' : 'Chữ tự phóng vừa khít bụng. Chữ ngắn thì to, dễ đọc.' }), oKem()]; },
    nhua: () => [h('h2', null, 'Màu và cỡ'), boMau(Con.BANG, id => { d.cuon = Con.BANG[id].cuon.slice(); d.gan = Object.assign({}, Con.GAN); }), mau('than', 'Thân'), mau('sang', 'Chữ và mặt'), mau('toi', 'Mắt mũi'), h('h3', null, 'Treo cho xe nào'), chonXe(), K(() => d, 'tl', 'Cỡ', 70, 150, 1, '%', { goi: () => d.tl < 80 ? 'Nhỏ hơn 80 % thì mắt mũi bắt đầu mất nét.' : 'Lỗ móc luôn giữ 4,2 mm, vừa khoen chìa khóa.' }), h('p', { class: 'mo' }, 'Ba màu nằm ba tầng riêng nên cả bàn chỉ đổi nhựa hai lần, in bao nhiêu con cũng vậy.')],
  };
  const phan = n => ({ khoa: n, nhom: n, f: p => p.nhom === n }), chonCua = k => k === 'chu' ? phan('sang') : k === 'nhua' ? phan('than') : null, goi1 = f => p => p.nhom === f;
  XM.dangKy({
    id: 'con', ten: 'Móc khóa thú', chuan: Con.chuan, datTen: Con.datTen, tenGoc: Con.tenGoc, macDinh: () => Con.lay('con-doi'), nap: x => { d = x; }, soCuon: Con.soCuon, bang, chonCua,
    muc: { mau: { ten: 'Chọn con', nhom: () => true, nhin: [0, 1.5], anh: anh1('con-doi') }, chu: { ten: 'Chữ', nhom: goi1('sang'), nhin: [0, 1.25] }, nhua: { ten: 'Màu, cỡ', nhom: goi1('than'), nhin: [.3, .95] } },
    goc: [['truoc', 'Mặt trước'], ['nghieng', 'Nhìn nghiêng'], ['treo', 'Treo thử']], huong: { truoc: { y: 0, p: 1.32 }, nghieng: { y: .5, p: .72 }, treo: { y: .4, p: .14 } }, canh: k => k === 'nghieng' ? 'truoc' : k,
    goi: gan => Object.assign({}, d, { chu: gan(d.chu), themChu: Con.chuKhac(d).map(noi => Object.assign({}, gan(Object.assign({}, d.chu, { noi, bat: true })), { goc: noi })) }),
    soDo: (kq, k) => (kq && kq.tin && kq.tin.rong ? `${soVN(kq.tin.rong, 0)} × ${soVN(kq.tin.dai, 0)} mm` : '') + (k ? `, ${soVN(k.L[0].gram, 1)} g, ${k.L[0].mau} màu` : ''),
    cham(p) { if (p.nhom === 'khoen') return null; return { tab: p.nhom === 'sang' ? 'chu' : 'nhua', chon: phan(p.nhom) }; },
    chip(c) { const o = (ten, dv, nhip, min, max, lay, dat) => ({ ten, dv, nhip, min, max, buoc: 1, lay, dat }); return c.nhom === 'sang' ? { ten: 'Chữ ' + (d.chu.noi.replace(/\s+/g, ' ').slice(0, 14) || 'trống'), khoa: 'chu' + d.chu.noi, o: o('cỡ chữ', '%', 5, 50, 130, () => d.chu.co, v => { d.chu.co = v; }), bat: { lay: () => d.chu.bat, dat: v => { d.chu.bat = v; } } } : c.nhom === 'than' ? { ten: Con.LOAI[d.con].ten, khoa: 'than' + d.con, o: o('cỡ', '%', 5, 70, 150, () => d.tl, v => { d.tl = v; }) } : null; },
    khiVao: () => { XM.napKhoen(); }, khiMo: k => { if (k !== 'nhua' && XM.goc !== 'truoc') XM.xemGoc('truoc'); },
    anh: (w, hh) => XM.anhCanh('truoc', w, hh, 0, 1.45),
    phuMon: () => 'In ngửa, không cần chống đỡ', xepKin: Con.xepKin, giupIn: { nhiet: true },
    mo: 'Móc in nằm ngửa, bình thường không cần chống đỡ.',
  });
})();
