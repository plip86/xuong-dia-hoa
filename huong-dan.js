// Bài "Cách xài" của từng món. Mỗi đoạn: { k: phần đang chỉnh (mở đúng chỗ khi bấm từ phần đó), ten, bai: [chữ | { buoc: [...] } | { bang: [[muốn gì, làm gì]] }] }
var HuongDan = (function () {
  'use strict';
  // Chữ ở hai đầu thanh kéo: tên thanh → [kéo hết trái, kéo hết phải]. Dùng chung cho mọi món.
  const NHO = ['nhỏ', 'to'], MONG = ['mỏng', 'dày'], NOI = ['mỏng', 'nổi cao'], IT = ['ít', 'nhiều'], THAP = ['thấp', 'cao'], NGAN = ['ngắn', 'dài'], CHAT = ['chặt', 'lỏng'];
  const HAI = {
    'Bề rộng phần giữa': ['gọn', 'gần kín lòng'], 'Độ cao phần giữa': THAP, 'Hạt to nhỏ': ['hạt nhỏ', 'hạt to'], 'Số tua mỗi lớp': ['thưa', 'dày'], 'Số lớp': IT, 'Chiều dài': NGAN, 'Độ nổi': NOI, 'Bề ngang tua': ['mảnh', 'to'], 'Đầu tua': NHO, 'Độ cong': ['cong bên này', 'cong bên kia'], 'Dài ngắn lộn xộn': ['đều nhau', 'cái dài cái ngắn'], 'Gương dày': MONG, 'Bề rộng': NHO, 'Số tia mặt trời': IT, 'Số chim Lạc': IT, 'Số cánh': ['thưa', 'dày'], 'Số tầng': IT, 'Ngưỡng tách nét': ['lấy ít nét', 'lấy nhiều nét'], 'Phóng ảnh': NHO,
    'Lòng đĩa rộng': ['lòng nhỏ, cánh dài', 'lòng to, cánh ngắn'], 'Vành cao': ['vành mỏng', 'vành cao'], 'Đáy dày': ['mỏng, nhẹ', 'dày, chắc'], 'Cỡ chữ': NHO, 'Sang phải': ['qua trái', 'qua phải'], 'Lên trên': ['xuống dưới', 'lên trên'], 'Bán kính vòng chữ': ['sát tâm', 'ra ngoài'], 'Lặp lại': ['một lần', 'nhiều lần'],
    'Đường kính dải': ['ôm sát chữ', 'nở ra cánh'], 'Bề rộng dải': ['hẹp', 'rộng'], 'Nét đậm': ['nét mảnh', 'nét đậm'], 'Cỡ dấu': NHO, 'Vòng cánh thứ': ['ngoài cùng', 'trong cùng'], 'Vị trí dọc cánh': ['gần gốc', 'gần đầu'], 'Cách tâm': ['ngay giữa', 'sát mép lòng'], 'Cỡ chữ trong dấu': NHO, 'Viền dày': ['mảnh', 'dày'],
    'Chiều cao đế': THAP, 'Mặt đế': ['thu vô', 'rộng ra'], 'Lá dày': MONG, 'Lá rộng': NHO, 'Chân đế': ['chân nhỏ', 'chân rộng'], 'Thành đế phình ra': ['lõm vào', 'phình ra'], 'Eo thắt': ['thắt nhỏ', 'không thắt'], 'Số múi': IT, 'Số thùy lá': IT, 'Múi sâu': ['phẳng', 'múi rõ'], 'Số lá đài': IT, 'Lá đài dài': NGAN, 'Lá đài rộng': ['thon', 'bầu'], 'Dải cao': ['hẹp', 'cao'], 'Số giọt mỗi cánh': ['không có', 'nhiều'],
    'Độ nổi hoa văn': NOI, 'Độ nổi viền': NOI, 'Nền dày': MONG, 'Độ hở lòng nhẫn': ['ôm khít chuối', 'rộng rãi'], 'Độ hở rãnh trượt': CHAT, 'Thành nhẫn dày': ['mảnh', 'chắc'], 'Nhẫn cao': THAP, 'Ngàm nằm trên tâm mặt': ['ngay giữa', 'lên cao'], 'Đẩy mặt ra xa chuối': ['sát nải', 'xa nải'], 'Bề ngang nải': ['nải nhỏ', 'nải to'],
    'Bề ngang móc': NHO, 'Lỗ xỏ khoen': NHO, 'Thành quanh lỗ': ['mảnh', 'chắc'], 'Khắc sâu': ['cạn', 'sâu'], 'Cỡ': NHO, 'Bo vuông góc': ['bo tròn', 'vuông cạnh'], 'Khe giữa các mảnh': CHAT, 'Thành thân dày': ['nhẹ', 'chắc'], 'Vành miệng dày': ['mảnh', 'chắc'], 'Lỗ rộng': NHO, 'To nhỏ': NHO, 'Phóng to, thu nhỏ': NHO, 'Chuỗi xu quanh cổ': ['không có', 'kín cổ'],
    'Bệ cao': THAP, 'Bệ rộng': ['gọn', 'rộng'], 'Lông ngực': ['ít', 'xù'], 'Mập ốm': ['ốm', 'mập'], 'Quay đầu': ['ngoảnh đi', 'ngoảnh về mình'], 'Râu dài': NGAN, 'Sừng cuộn': ['cong nhẹ', 'cuộn tròn'], 'Sừng to': NHO, 'Thỏi vàng trên lưng': ['không có', 'to'], 'Cỡ xu và thỏi': NHO, 'Núi cao': THAP, 'Rải dày hay thưa': ['thưa', 'dày'],
    'Đường kính mặt': NHO, 'Mặt đi kèm': NHO, 'Dây to': ['mảnh', 'to'], 'Nơ to': NHO, 'Số sợi': IT, 'Tua dài': NGAN, 'Tua to': NHO, 'Chữ nổi cao': NOI, 'Lên xuống': ['xuống thấp', 'lên cao'], 'Mặt to': NHO, 'Bề ngang bụng': NHO, 'Cỡ từng món': NHO, 'Số lỗ': IT, 'Xếp dày hay thưa': ['thưa', 'dày'], 'Đống cao': THAP,
    'Bụng phình cao hay thấp': ['phình dưới thấp', 'phình trên cao'], 'Cao thân': THAP, 'Cao tới eo': THAP, 'Cao vành miệng': THAP, 'Cao miệng': THAP, 'Dẹt trước sau': ['dẹt', 'tròn đều'], 'Eo thắt so với bụng': ['eo nhỏ', 'eo to'], 'Miệng xòe': ['chụm', 'xòe'], 'Mặt vải lượn': ['êm', 'lượn nhiều'], 'Nếp kéo dài xuống': NGAN, 'Nếp nhăn sâu': ['phẳng', 'nhăn sâu'], 'Số nếp': IT, 'Số sóng trên vành': IT, 'Vành lượn ra vào': ['tròn đều', 'lượn nhiều'], 'Vành nhấp nhô': ['bằng', 'nhấp nhô'], 'Vải phồng mềm': ['xẹp', 'phồng'], 'Đáy rộng': ['chụm', 'rộng'],
  };
  // Khoảng còn đẹp của thanh kéo, theo món rồi "phần/tên thanh": hàm(mức gốc) → [từ, tới]. Bật "Cho kéo quá tay" thì mở hết.
  const quanh = (a, b) => g => [g - a, g + (b === undefined ? a : b)], tu = (a, b) => () => [a, b];
  const DEP = { hoa: {
    'mat/Bề rộng phần giữa': quanh(24), 'mat/Độ cao phần giữa': tu(.8, 5), 'mat/Hạt to nhỏ': quanh(35), 'mat/Số tua mỗi lớp': tu(12, 60), 'mat/Chiều dài': tu(50, 100), 'mat/Bề ngang tua': tu(.84, 1.6), 'mat/Đầu tua': tu(1.2, 3.2), 'mat/Độ cong': tu(-45, 45), 'mat/Dài ngắn lộn xộn': tu(0, 60), 'mat/Độ nổi': tu(.6, 2.4), 'mat/Bề rộng': tu(60, 100), 'mat/Lòng đĩa rộng': quanh(12, 10), 'mat/Vành cao': tu(3, 14), 'mat/Đáy dày': tu(1.6, 4),
    'chu/Cỡ chữ': (g, o) => o.dv === '%' ? [50, 130] : [6, 20], 'chu/Độ nổi': tu(.6, 3), 'chu/Sang phải': tu(-25, 25), 'chu/Lên trên': tu(-25, 25), 'chu/Bán kính vòng chữ': quanh(30, 25), 'chu/Lặp lại': tu(1, 6),
    'trien/Bề rộng dải': tu(6, 20), 'trien/Độ nổi': tu(.6, 2), 'trien/Nét đậm': tu(80, 170), 'trien/Cỡ dấu': quanh(12, 24), 'trien/Vị trí dọc cánh': tu(40, 85), 'trien/Cỡ chữ trong dấu': tu(60, 115), 'trien/Viền dày': tu(0, 2.4),
    'de/Chiều cao đế': g => [Math.max(4, g * .4), g * 2], 'de/Mặt đế': quanh(20), 'de/Lá dày': tu(1.2, 3.6), 'de/Lá rộng': tu(105, 160), 'de/Chân đế': quanh(30), 'de/Thành đế phình ra': tu(-30, 60), 'de/Eo thắt': g => [Math.min(g, 45), 100], 'de/Múi sâu': tu(0, 60), 'de/Lá đài dài': tu(35, 90), 'de/Lá đài rộng': tu(75, 130), 'de/Dải cao': tu(5, 20), 'de/Độ nổi': tu(.4, 1.4),
  } };
  const LO = { ten: 'Lỡ tay thì sao', bai: [{ bang: [
    ['Lùi một bước', 'Bấm mũi tên hoàn tác ở trên, hoặc Ctrl+Z.'],
    ['Đưa một thanh kéo về như cũ', 'Bấm nút tròn nhỏ hiện cạnh con số. Nút này chỉ hiện khi số đã khác bản gốc.'],
    ['Đưa một phần về như cũ', 'Bấm "Đặt lại phần này" ở đầu bảng chỉnh.'],
    ['Đưa cả mẫu về như lúc mới chọn', 'Bấm "Về mẫu gốc" ở thanh trên cùng. Bấm nhầm vẫn hoàn tác được.'],
  ] }] };
  const FILE = { ten: 'Lấy file đem in', bai: [{ buoc: [
    'Nhìn chữ ở góc trên bên phải. "In được, không cần chống đỡ" là ổn. Nếu báo chỗ hẫng thì bấm vào đó để xem chỗ nào và cách sửa.',
    'Bấm "Lấy file in", chọn số lượng.',
    'Tải 3MF cho Bambu Studio, Orca hoặc Creality Print. Lúc mở nhớ chọn "Open as project" để giữ màu và thông số cài sẵn.',
  ] }, 'Sửa tới đâu app tự lưu tới đó. Bản đang làm nằm ở mục "Làm tiếp" ngoài màn chọn món.'] };
  return {
    hoa: [
      { ten: 'Làm một cái đĩa trong một phút', bai: [{ buoc: [
        'Tab Mẫu: chọn Sen, Mai hoặc Đào rồi bấm mẫu ưng nhất.',
        'Kéo "Đường kính" cho đúng cỡ. Chiều cao tự đổi theo.',
        'Tab Chữ: gõ chữ của mình, chọn kiểu chữ.',
        'Chọn một bộ màu có sẵn, hoặc đổi màu từng phần.',
        'Bấm "Lấy file in".',
      ] }, 'Bấm thẳng vào cánh, chữ hay lòng đĩa trên hình thì app mở đúng phần đó để chỉnh.'] },
      LO,
      { k: 'mau', ten: 'Mẫu và cỡ đĩa', bai: ['Mẫu nào cũng là bản đã cân sẵn. Chọn mẫu gần giống ý mình rồi sửa nhẹ thì đẹp hơn là kéo từ mẫu khác hẳn sang.', { bang: [
        ['Đường kính', 'Phóng to, thu nhỏ cả bông. Để ý cỡ bàn in của máy ghi ngay bên dưới.'],
        ['Chiều cao hoa', 'Kéo trái thì hoa xòe thấp, thành đĩa cạn. Kéo phải thì hoa khép cao, thành tô sâu.'],
        ['Gieo mẫu ngẫu nhiên', 'App tự trộn ra một bông mới. Không ưng thì bấm tiếp, hoặc hoàn tác.'],
      ] }] },
      { k: 'canh', ten: 'Cánh', bai: ['Đĩa sen có hai kiểu cánh. "Cánh chạm nổi" là cánh dày, mép bo, vân khắc: bấm một dáng có sẵn rồi kéo vài thanh là xong, kéo kiểu gì cũng đẹp. "Tự nắn từng cánh" cho sửa từng vòng, từng đường cong, nhiều thanh hơn và dễ méo hơn.', { bang: [
        ['Muốn hoa khép như nụ, hay xòe rộng', 'Thanh "Hoa nở", rồi "Hoa cao".'],
        ['Muốn mũi cánh tròn hay nhọn', 'Thanh "Mũi cánh". Muốn mũi vểnh ra ngoài thì kéo "Mũi hất ra".'],
        ['Muốn cánh trơn bóng, không vân', 'Bấm dáng "Trơn bóng", hoặc kéo "Vân khắc" hết về bên trái.'],
        ['Muốn hoa dày cánh hơn', 'Tăng "Số cánh mỗi tầng", hoặc chọn ba tầng.'],
        ['Muốn mép cánh cứng hơn', 'Chỉnh sâu, "Cánh dày".'],
        ['Cánh tự nắn: kéo các nút tròn', 'Hình nhìn thẳng nắn bề ngang, đầu cánh. Hình nhìn nghiêng nắn độ dốc, độ cong, cánh vươn xa hay cao.'],
        ['Cánh tự nắn: thanh kéo không đi xa hơn được', 'App chặn ở khoảng còn đẹp. Muốn đi tiếp thì bật "Cho kéo quá tay" trong Chỉnh sâu, hoặc gõ thẳng số vào ô.'],
      ] }] },
      { k: 'treo', ten: 'Mặt treo phía trước', bai: ['Mặt tròn có chữ, treo ngay giữa phía trước đĩa sen. Mặt và nhẫn treo in rời, nằm sẵn trong file in.', { bang: [
        ['Đổi chữ', 'Gõ thẳng vào ô chữ, hoặc bấm Phúc, Lộc, Thọ có sẵn. Gõ chữ nào cũng được, Enter để xuống dòng.'],
        ['Ráp vào đĩa', 'Tròng nhẫn vào đầu cánh chính giữa phía trước, hơi lắc nhẹ cho qua cái mỏ đầu cánh, đẩy xuống tới khi khít. Úp lưng mặt vào lưỡi nhẫn rồi kéo mặt xuống là ăn rãnh.'],
        ['Mặt trượt vào nhẫn chặt quá hoặc lỏng quá', 'Chỉnh sâu, "Rãnh trượt hở". Mỗi lần đổi 0,05 mm là thấy khác.'],
        ['Đổi cỡ đĩa hay dáng cánh', 'Nhẫn tự nặn lại theo đầu cánh mới, nhớ in lại nhẫn. Đĩa thấp thì rãnh sau lưng mặt cũng đổi chỗ, in lại luôn cái mặt.'],
        ['Mặt cao hay thấp', 'Mặt tự nằm ngang giữa thân hoa. Muốn đổi thì Chỉnh sâu, "Treo cao hay thấp". Mặt to gần bằng chiều cao đĩa thì bị đội lên, thu nhỏ "Cỡ mặt" lại.'],
        ['Không muốn treo nữa', 'Tắt nút "Treo mặt" ở đầu phần này.'],
      ] }] },
      { k: 'mat', ten: 'Mặt hoa', bai: ['Phần giữa đĩa: để trơn, nhụy hoa, trống đồng, chữ Thọ, song hỷ, hoặc ảnh của mình.', { bang: [
        ['Muốn lòng đĩa rộng để bày đồ', 'Kéo "Đường kính lòng đĩa" ngay đầu tab Mặt hoa.'],
        ['Muốn hoa văn giữa lòng to ra', 'Kéo "Đường kính hoa văn". Lòng đĩa giữ nguyên cỡ, to hơn lòng thì hoa văn trải lên chân cánh.'],
        ['Muốn đĩa cứng hơn', 'Chỉnh sâu, "Đáy dày".'],
        ['Muốn có vành tròn quanh lòng', 'Ở "Mép lòng đĩa" bấm "Có vành tròn", rồi kéo "Vành cao". Bấm "Cánh mọc thẳng lên" là hết vành.'],
        ['Có chữ lớn ở giữa', 'Chọn mặt trơn hoặc mặt có gương, tua nhụy ngắn lại cho đỡ rối.'],
      ] }] },
      { k: 'chu', ten: 'Chữ', bai: [{ bang: [
        ['Chữ lớn giữa lòng', 'Bấm "Thêm chữ giữa lòng". Bấm Enter để xuống dòng.'],
        ['Chữ chạy vòng quanh', 'Bấm "Thêm chữ chạy vòng". "Bán kính vòng chữ" là chữ nằm gần hay xa tâm.'],
        ['Chữ mỏng quá, in mất nét', 'Tăng cỡ chữ, bật "Chữ đậm", hoặc đổi kiểu chữ.'],
        ['Mặt đĩa phẳng, chữ khác màu', 'Chỉnh sâu, "Cách làm chữ", chọn Khảm phẳng. Cần máy in nhiều màu.'],
      ] }] },
      { k: 'trien', ten: 'Triện', bai: [{ bang: [
        ['Dải viền', 'Vòng hoa văn quanh lòng đĩa. "Đường kính dải" kéo to nhỏ. Lòng đĩa giữ nguyên cỡ, kéo to hơn lòng thì dải nằm lên cánh. "Bề rộng dải" làm dải dày hơn.'],
        ['Dấu triện', 'Con dấu đóng trên từng cánh, trong lòng, hoặc dưới đáy. Dưới đáy hợp để khắc tên shop.'],
      ] }] },
      { k: 'de', ten: 'Đế', bai: ['Không đế là đĩa nằm sát bàn. Vành và múi hoa nhấc đĩa lên một chút. Chân cao hợp để bày trái cây. Lá sen là tấm lá lót dưới hoa. Đài lá là mấy lá xanh ôm dưới cánh.', { bang: [
        ['Muốn đế khác màu mà không tốn nhựa đổi màu', 'Bật "Tách rời để in riêng rồi ghép", in hai phần rồi chấm keo.'],
        ['Mặt dưới', 'Phẳng lì. Muốn khắc tên shop thì vào Triện, thêm dấu, chọn "Dưới đáy".'],
      ] }] },
      FILE,
    ],
    treo: [
      { ten: 'Làm một mặt treo', bai: [{ buoc: [
        'Tab Mẫu: chọn mặt chữ, hoặc nạp file STL của mình.',
        'Tab Chữ: gõ chữ khác nếu muốn.',
        'Tab Nhẫn: chọn cỡ nải và cách gắn. Nhẫn tự khớp theo cỡ nải và cỡ mặt.',
        'Bấm "Lấy file in", chọn số mặt và số nhẫn.',
      ] }, 'In mặt nền đỏ cho sạch: Interface shells bật, Only one wall on top surfaces để Not apply (Orca thì bỏ tick). Hai ô này nằm trong "Thông số in" của màn lấy file.'] },
      LO,
      { k: 'nhan', ten: 'Nhẫn và cỡ nải', bai: [{ bang: [['Rãnh trượt', 'Đẩy nhẫn vào rãnh sau mặt là dính, tháo ra được.'], ['Dán keo', 'Nhẫn có đế phẳng, chấm keo vào lưng mặt.']] }] },
      FILE,
    ],
    tui: [
      { ten: 'Làm một túi tài lộc', bai: [{ buoc: ['Tab Mẫu: chọn túi vải, chum hoặc hồ lô.', 'Tab Mặt chữ: đổi chữ, hoặc nạp logo của mình.', 'Tab Dây, nơ và tab Nắp vàng: đổi kiểu nơ, tua, đống vàng.', 'Tab Cỡ, ráp: chọn cỡ và cách in.', 'Bấm "Lấy file in". Túi chia thành vài mảnh, in xong ráp lại theo tờ hướng dẫn kèm trong file ZIP.'] }] },
      LO, FILE,
    ],
    thu: [
      { ten: 'Làm một con móc khóa', bai: [{ buoc: ['Tab Chọn con: bấm con ưng ý. Lọc theo nhóm, theo 12 con giáp hoặc gõ tên vào ô tìm.', 'Tab Màu, cỡ: đổi màu cho khớp cuộn nhựa đang có.', 'Bấm "Lắc thử" dưới hình để coi khớp chạy.', 'Bấm "Lấy file in", in Miếng thử khe khớp trước, rồi bấm "Đầy một bàn".'] }] },
      { k: 'dau', ten: 'Tự ráp con khác', bai: ['Con nào chưa có sẵn thì chọn con gần giống rồi đổi từng phần.', { bang: [['Đầu, tai', 'Tai, sừng, mào, bờm và dáng đầu.'], ['Mặt', 'Mõm, mỏ, mắt, miệng, hoa văn.'], ['Tay, chân', 'Bàn tay thú, cánh, vây, càng, móng guốc, hai đầu phụ. Thêm nơ, tim, sao, đồng xu.'], ['Đuôi', 'Kiểu đuôi, số đốt, chóp đuôi, xen màu. Một con có tối đa năm chuỗi đuôi.'], ['Màu từng chỗ', 'Nằm cuối mỗi mục, chọn cuộn nhựa cho riêng chỗ đó.']] }, 'Bí ý tưởng thì bấm "Trộn đại một con" vài lần.'] },
      { k: 'co', ten: 'Khe khớp và cỡ', bai: ['Khe khớp là khoảng hở để mấy đốt không dính nhau. Mặc định 0,45 mm.', { bang: [['Khớp dính, bẻ mới ra', 'Tăng khe lên 0,5 hoặc 0,55.'], ['Khớp lỏng lẻo', 'Giảm khe xuống 0,4.'], ['Muốn con to hơn, nhỏ hơn', 'Kéo thanh Cỡ ở đây. Phóng to thu nhỏ trong phần mềm cắt lớp thì khe đổi theo.']] }] },
      FILE,
    ],
    duong: [
      { ten: 'Làm một con dê vàng', bai: [{ buoc: ['Tab Mẫu: chọn một con hoặc ba con.', 'Tab Con dê: đổi dáng, hướng đầu, sừng và lông.', 'Tab Đồ đeo và Núi vàng: thêm bớt xu, thỏi vàng.', 'Tab Bệ, chữ: sửa chữ trên biển, khắc tên shop dưới đáy.', 'Bấm "Lấy file in".'] }, 'In nhựa silk gold, in chậm thì mặt mới bóng.'] },
      LO, FILE,
    ],
    hai: HAI, dep: DEP,
  };
})();
if (typeof module !== 'undefined') module.exports = HuongDan;
