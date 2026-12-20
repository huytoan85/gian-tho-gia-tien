// Nội dung tĩnh của Gian Thờ Gia Tiên: danh mục, cẩm nang, trợ lý, checklist.
// Mọi câu về phong tục viết theo hướng "nhiều nhà thường làm", không hứa tài lộc, may mắn.

const NHOM = [
  { id: 'nhang', ten: 'Nhang & trầm', icon: '🪔', mo: 'Nhang sạch, nhang không khói, nhang vòng, nụ trầm, trầm miếng', kw: ['nhang trầm', 'nhang sạch', 'nhang không khói', 'nhang vòng', 'nhang thảo mộc', 'nụ trầm hương', 'trầm hương miếng'] },
  { id: 'xong', ten: 'Xông trầm', icon: '🌫️', mo: 'Thác khói, lư xông, đế đốt nụ trầm', kw: ['thác khói trầm', 'lư xông trầm'] },
  { id: 'bat-huong', ten: 'Bát hương & bộ đồ thờ', icon: '🏺', mo: 'Bát hương, bộ đồ thờ sứ, đồng; mâm bồng, lọ hoa, chén nước', kw: ['bát hương', 'bộ đồ thờ', 'mâm bồng thờ', 'lọ hoa thờ', 'chén nước thờ', 'bài vị thờ'] },
  { id: 'den', ten: 'Đèn & nến thờ', icon: '🕯️', mo: 'Đèn thờ điện, đèn dầu, nến thờ, chân nến', kw: ['đèn thờ', 'nến thờ', 'đèn dầu thờ'] },
  { id: 'ban-tho', ten: 'Bàn thờ & kệ', icon: '🪵', mo: 'Bàn thờ treo, kệ thờ, bàn thờ Thần Tài, đôn kê', kw: ['bàn thờ treo', 'kệ thờ', 'bàn thờ thần tài', 'đôn kê bát hương'] },
  { id: 'hoa-qua', ten: 'Hoa, quả & trang trí', icon: '🪷', mo: 'Hoa sen giả, quả giả, đèn lồng, tranh chữ', kw: ['hoa sen giả thờ', 'quả giả trang trí bàn thờ'] },
  { id: 'bao-sai', ten: 'Lau dọn, bao sái', icon: '🧽', mo: 'Nước bao sái, khăn bao sái, chổi, khăn lau', kw: ['nước bao sái', 'khăn bao sái'] },
  { id: 'phat', ten: 'Tượng Phật, chuông mõ', icon: '🔔', mo: 'Tượng Phật, chuông, mõ, chuỗi hạt', kw: ['tượng phật', 'chuông mõ'] },
  { id: 'le', ten: 'Đồ lễ theo mùa', icon: '🧧', mo: 'Đồ cúng ông Công ông Táo, vàng mã, sách văn khấn', kw: ['đồ cúng ông công ông táo', 'sách văn khấn'] },
];

// Lối vào theo nhu cầu: mỗi lối là một bộ lọc nhóm + chữ khóa tên sản phẩm
const NHU_CAU = [
  { id: 'it-khoi', ten: 'Nhà có trẻ nhỏ, người già', mo: 'Nhang ít khói, không khói, đèn điện thay nến', nhom: ['nhang', 'den'], tu: /không khói|ít khói|sạch|điện|led/i },
  { id: 'chung-cu', ten: 'Căn hộ chung cư nhỏ', mo: 'Bàn thờ treo, kệ gọn, nhang ngắn', nhom: ['ban-tho', 'nhang'], tu: /treo|gọn|nhỏ|mini|ngắn|20 ?cm|30 ?cm/i },
  { id: 'ban-moi', ten: 'Lập bàn thờ mới', mo: 'Đủ bộ từ bát hương tới đèn, lọ hoa', nhom: ['bat-huong', 'den', 'ban-tho', 'hoa-qua'], tu: /bộ|combo|set/i },
  { id: 'than-tai', ten: 'Bàn thờ Thần Tài', mo: 'Bàn thờ, bộ đồ thờ Thần Tài Thổ Địa', nhom: ['ban-tho', 'bat-huong'], tu: /thần tài|thổ địa/i },
  { id: 'don-tet', ten: 'Chuẩn bị Tết', mo: 'Bao sái, thay chân nhang, đồ lễ cuối năm', nhom: ['bao-sai', 'le', 'nhang'], tu: /bao sái|táo|tết|cá chép|khăn/i },
  { id: 'thien', ten: 'Xông trầm, ngồi thiền', mo: 'Nụ trầm, thác khói, trầm miếng', nhom: ['xong', 'nhang'], tu: /nụ|thác|xông|miếng|trầm/i },
];

const MUC_GIA = [['Dưới 50k', 0, 50000], ['50–150k', 50000, 150000], ['150–400k', 150000, 400000], ['400k–1 triệu', 400000, 1000000], ['Trên 1 triệu', 1000000, 1e12]];

// Từ điển nhanh: giải thích bằng lời thường (hiện ở bộ lọc và cẩm nang)
const TU_DIEN = [
  ['Nhang sạch', 'Nhang làm từ bột gỗ, bột thảo mộc và keo tự nhiên (thường là bột bời lời), không tẩm hương liệu hóa chất. Mùi dịu, khói nhẹ hơn nhang thường.'],
  ['Nhang không khói', 'Gọi vậy nhưng vẫn có ít khói. Hợp phòng kín, nhà có trẻ nhỏ, người già, người hay ho.'],
  ['Nụ trầm', 'Bột trầm nặn thành hình nón, đốt trên đĩa hoặc thác khói. Không cần cắm bát hương, hợp để xông phòng, ngồi thiền.'],
  ['Trầm miếng', 'Gỗ trầm nguyên miếng, đốt nhỏ trên than hoặc lò xông điện. Giá chênh rất lớn theo loại trầm.'],
  ['Nhang vòng', 'Nhang cuộn tròn, cháy lâu nhiều giờ, hay dùng ở đình chùa, cửa hàng.'],
  ['Thác khói', 'Đế gốm có rãnh, đốt nụ trầm "chảy ngược" cho khói chảy xuống như thác nước. Dùng để trang trí, xông phòng.'],
  ['Bao sái', 'Lau dọn bàn thờ, đồ thờ, thường làm trước 23 tháng Chạp hoặc trước ngày giỗ.'],
  ['Mâm bồng', 'Đĩa có chân cao để bày quả, bánh trên bàn thờ.'],
];

// Cẩm nang: mỗi bài gắn với nhóm sản phẩm để hiện "món nên xem" bên dưới
const CAM_NANG = [
  { id: 'chon-nhang-sach', ten: 'Chọn nhang sạch: 6 điều nên xem trước khi mua', nhom: ['nhang'], doc: 4, than: [
    ['Nhìn nhãn', 'Nhãn ghi rõ thành phần (bột gỗ, bột trầm, thảo mộc, keo bời lời), nơi sản xuất, ngày làm. Không ghi gì là dấu hiệu nên cân nhắc.'],
    ['Nhìn chân nhang', 'Chân tre màu tự nhiên dễ đoán chất lượng hơn chân nhuộm đỏ đậm. Màu nhuộm không xấu, nhưng có thể che đi tăm tre kém.'],
    ['Ngửi', 'Mùi dịu, gần mùi gỗ, thảo mộc. Mùi hắc, gắt, thơm nồng ngay khi chưa đốt thường là có hương liệu tổng hợp.'],
    ['Đốt thử một nén', 'Khói nhẹ, không cay mắt, tàn cong và giữ được trên nén là dấu hiệu tốt. Đây là dấu hiệu tham khảo, không phải phép thử tuyệt đối.'],
    ['Chọn độ dài hợp bát hương', 'Bàn thờ treo, căn hộ thấp trần nên chọn nhang 20–30 cm; bàn thờ lớn chọn 38–40 cm.'],
    ['Xem đánh giá có ảnh', 'Trên trang này, thẻ sản phẩm có ghi số đánh giá kèm ảnh. Ảnh khách thật nói nhiều hơn ảnh shop.'],
  ] },
  { id: 'phan-biet-trau', ten: 'Nhang trầm, nụ trầm, trầm miếng, nhang không khói khác nhau thế nào', nhom: ['nhang', 'xong'], doc: 3, than: TU_DIEN.slice(0, 6) },
  { id: 'bay-ban-tho', ten: 'Bày bàn thờ gia tiên cơ bản cho nhà mới', nhom: ['bat-huong', 'den', 'ban-tho', 'hoa-qua'], doc: 5, than: [
    ['Chỗ đặt', 'Nơi sạch, cao ráo, yên tĩnh; tránh đối diện nhà vệ sinh, cửa ra vào thẳng. Căn hộ nhỏ có thể dùng bàn thờ treo.'],
    ['Bát hương ở giữa', 'Bát hương đặt chính giữa, phía trong. Nhà thờ nhiều vị thường có bát hương lớn ở giữa, bát nhỏ hai bên.'],
    ['Đèn hoặc nến hai bên', 'Một cặp đèn hoặc chân nến đặt cân hai bên bát hương.'],
    ['Hoa, quả', 'Nhiều nhà theo câu "đông bình tây quả": lọ hoa một bên, mâm quả một bên. Mỗi vùng, mỗi nhà có thể khác, nên hỏi người lớn trong nhà.'],
    ['Nước sạch', 'Một chén hoặc bộ ba chén nước, thay hằng ngày hoặc vào ngày rằm, mùng một.'],
    ['Đồ cần có, đồ nên có', 'Xem mục "Danh sách sắm bàn thờ" để tích dần, trang tự lưu trên máy của bạn.'],
  ] },
  { id: 'bao-sai', ten: 'Bao sái bàn thờ cuối năm: làm khi nào, cần gì', nhom: ['bao-sai'], doc: 4, than: [
    ['Khi nào', 'Nhiều nhà làm trước hoặc đúng ngày 23 tháng Chạp. Năm nay 23 tháng Chạp là thứ Bảy, 30/01/2027.'],
    ['Cần chuẩn bị', 'Khăn sạch mới, nước ấm, chậu nhỏ; nhiều nhà dùng thêm nước bao sái, rượu gừng hoặc nước ngũ vị hương.'],
    ['Lau đồ thờ', 'Lau từ trên xuống, đồ đồng lau khô ngay để không xỉn. Đặt lại đúng vị trí cũ.'],
    ['Rút chân nhang', 'Rút bớt chân nhang, nhiều nhà để lại số lẻ (3, 5, 7 chân), đốt chân nhang cũ rồi thả tro xuống sông hoặc gốc cây.'],
    ['Bát hương', 'Hạn chế xê dịch bát hương. Nếu phải nhấc lên lau, đặt lại đúng chỗ.'],
    ['An toàn', 'Tắt đèn, nến trước khi lau; để khăn ướt xa ổ điện của đèn thờ.'],
  ] },
  { id: 'ong-cong-ong-tao', ten: 'Sắm lễ ông Công ông Táo 2027', nhom: ['le', 'nhang', 'bao-sai'], doc: 3, than: [
    ['Ngày', '23 tháng Chạp, tức thứ Bảy 30/01/2027. Nhiều nhà cúng trước 12 giờ trưa.'],
    ['Đồ lễ thường có', 'Mũ ông Công ông Táo (hai mũ nam, một mũ nữ), cá chép (sống hoặc giấy), hương, hoa, quả, trầu cau, mâm cỗ mặn hoặc chay.'],
    ['Cá chép', 'Nhiều nhà thả cá chép sống sau lễ. Xin thả ở ao hồ sạch, bỏ túi ni lông vào thùng rác.'],
    ['Đồ chay', 'Nếu cúng mâm chay, xem các mâm cỗ ở Bếp Chay Bình An.'],
  ] },
  { id: 'giao-thua', ten: 'Chuẩn bị cúng tất niên, giao thừa 2027', nhom: ['le', 'nhang', 'den'], doc: 3, than: [
    ['Tháng Chạp thiếu', 'Năm nay tháng Chạp chỉ có 29 ngày: tất niên chiều 29 tháng Chạp, giao thừa đêm thứ Sáu 05/02/2027, mùng Một Tết là thứ Bảy 06/02/2027.'],
    ['Hai lễ giao thừa', 'Nhiều nhà cúng ngoài trời (lễ tiễn năm cũ) và trong nhà (cúng gia tiên). Chuẩn bị hương, đèn, hoa quả, mâm cỗ.'],
    ['Nhang cho cả tuần Tết', 'Tính trước số nhang cần dùng bằng "Máy tính nhang" ở trang này, tránh hết nhang giữa Tết khi cửa hàng nghỉ.'],
  ] },
  { id: 'an-toan', ten: 'Thắp hương an toàn trong nhà', nhom: ['nhang', 'den', 'xong'], doc: 2, than: [
    ['Không để lửa không người trông', 'Thắp nhang, nến xong không ra khỏi nhà ngay. Nhà có trẻ nhỏ nên ưu tiên đèn điện.'],
    ['Phòng kín', 'Mở hé cửa khi đốt nhang trong phòng kín. Người hay ho, hen suyễn nên dùng nhang ít khói, đốt ít nén.'],
    ['Đồ dễ cháy', 'Để rèm, giấy, hoa giả cách xa đầu nhang và nến ít nhất một gang tay.'],
    ['Đèn thờ điện', 'Dùng loại có nhãn, dây điện gọn, không cắm chung ổ với bếp điện.'],
  ] },
];

// Trợ lý sắm đồ thờ: 4 câu, mỗi lựa chọn cộng điểm vào nhóm và chữ khóa
const TRO_LY = [
  { hoi: 'Bạn đang cần gì?', meo: 'Chọn một ý gần nhất, có thể bỏ qua.', chon: [
    ['Thay nhang, đèn dùng hằng ngày', { nhom: ['nhang', 'den'] }],
    ['Lập bàn thờ mới', { nhom: ['bat-huong', 'den', 'ban-tho', 'hoa-qua'], tu: 'bộ|combo|set' }],
    ['Chuẩn bị Tết, ông Công ông Táo', { nhom: ['bao-sai', 'le', 'nhang'] }],
    ['Bàn thờ Thần Tài', { nhom: ['ban-tho', 'bat-huong'], tu: 'thần tài' }],
    ['Xông trầm cho thơm nhà, ngồi thiền', { nhom: ['xong', 'nhang'], tu: 'nụ|trầm' }],
  ] },
  { hoi: 'Trong nhà có ai nhạy với khói?', meo: 'Trẻ nhỏ, người già, người hay ho, phòng kín.', chon: [
    ['Có, cần ít khói', { tu: 'không khói|ít khói|sạch|điện|led' }],
    ['Không sao', {}],
  ] },
  { hoi: 'Nhà bạn thuộc kiểu nào?', meo: 'Để gợi ý cỡ đồ cho vừa.', chon: [
    ['Căn hộ, phòng nhỏ', { tu: 'treo|mini|nhỏ|gọn' }],
    ['Nhà ống, nhà phố', {}],
    ['Nhà rộng, có phòng thờ riêng', { tu: 'lớn|cao cấp|đồng' }],
  ] },
  { hoi: 'Ngân sách cho lần sắm này?', meo: 'Trang sẽ ưu tiên món trong khoảng này.', chon: [
    ['Dưới 150k', { gia: [0, 150000] }],
    ['150k – 500k', { gia: [150000, 500000] }],
    ['500k – 2 triệu', { gia: [500000, 2000000] }],
    ['Không giới hạn', {}],
  ] },
];

// Danh sách sắm bàn thờ: 2 tầng, mỗi món trỏ tới nhóm và chữ khóa để tìm sản phẩm hợp
const CHECKLIST = [
  { tang: 'Cần có', mon: [
    ['Bát hương', 'bat-huong', 'bát hương'], ['Nhang (đủ dùng 1–2 tháng)', 'nhang', 'nhang'], ['Đèn thờ hoặc chân nến (1 cặp)', 'den', 'đèn|nến'],
    ['Lọ hoa', 'bat-huong', 'lọ hoa'], ['Chén nước hoặc bộ đài', 'bat-huong', 'chén|đài'], ['Khăn lau, khăn bao sái', 'bao-sai', 'khăn'] ] },
  { tang: 'Nên có', mon: [
    ['Mâm bồng bày quả', 'bat-huong', 'mâm bồng'], ['Đôn kê bát hương', 'ban-tho', 'đôn'], ['Nước bao sái', 'bao-sai', 'nước'],
    ['Hoa sen giả (khi không có hoa tươi)', 'hoa-qua', 'hoa'], ['Nụ trầm hoặc thác khói', 'xong', 'nụ|thác'], ['Sách văn khấn', 'le', 'sách'] ] },
];

// "Chọn thế nào": hiện đầu mỗi trang nhóm, như người bán lâu năm dặn khách
const CACH_CHON = {
  nhang: [['Ít khói hay thơm đậm?', 'Phòng kín, nhà có trẻ nhỏ chọn nhang không khói hoặc nhang sạch. Phòng thờ rộng, thoáng thì nhang trầm thơm đậm hơn.'], ['Độ dài', 'Bàn thờ treo, trần thấp: 20–30 cm. Bàn thờ lớn: 38–40 cm. Xem kỹ phân loại trước khi đặt.'], ['Tính theo nén', 'So giá theo số nén chứ không theo hộp: hộp rẻ có khi ít nén hơn.'], ['Xem đánh giá có ảnh', 'Ảnh khách đốt thật cho thấy khói, tàn, màu chân nhang.']],
  xong: [['Nụ trầm hợp thác khói', 'Thác khói cần nụ trầm loại "chảy ngược" (có lỗ ở đáy), nụ thường không tạo dòng khói chảy.'], ['Đặt chỗ kín gió', 'Có gió, khói tản, không ra dòng thác.'], ['An toàn', 'Đặt trên mặt phẳng không cháy, xa rèm và giấy.']],
  'bat-huong': [['Cỡ bát hương theo bàn thờ', 'Đo mặt bàn thờ trước. Bàn thờ treo nhỏ thường dùng bát 12–16 cm.'], ['Sứ hay đồng', 'Sứ (thường là gốm Bát Tràng) giá mềm, dễ lau; đồng bền, nặng, cần lau khô để không xỉn.'], ['Mua theo bộ', 'Bộ đồ thờ cùng men, cùng kiểu nhìn đồng đều hơn mua lẻ từng món.']],
  den: [['Đèn điện hay nến', 'Đèn điện an toàn hơn cho nhà có trẻ nhỏ, để được lâu. Nến, đèn dầu cho không khí ấm, nhưng phải có người trông.'], ['Xem nguồn điện', 'Đèn cắm điện hay dùng pin; dây có đủ dài tới ổ cắm không.'], ['Ánh sáng dịu', 'Ánh vàng ấm dễ chịu hơn ánh trắng gắt trên bàn thờ.']],
  'ban-tho': [['Đo chỗ đặt trước', 'Đo rộng, sâu, cao của tường hoặc góc định đặt. Bàn thờ treo cần tường chịu lực.'], ['Chất gỗ', 'Gỗ tự nhiên bền hơn gỗ ép, nhưng nặng và đắt hơn. Xem phần mô tả và ảnh khách.'], ['Phí giao', 'Hàng to nặng, phí giao và thời gian giao có thể cao. Xem kỹ trước khi đặt.']],
  'hoa-qua': [['Khi nào dùng hoa giả', 'Hoa giả hợp khi không thay hoa tươi thường xuyên. Nhiều nhà vẫn ưu tiên hoa tươi ngày rằm, mùng một.'], ['Chất liệu', 'Lụa, vải cao cấp nhìn tự nhiên hơn nhựa cứng; nhớ lau bụi định kỳ.']],
  'bao-sai': [['Nước bao sái', 'Thường làm từ rượu, gừng, ngũ vị hương hoặc nước thơm thảo mộc. Đọc thành phần trên nhãn.'], ['Khăn', 'Dùng khăn mới, sạch, chỉ dành để lau đồ thờ.']],
  phat: [['Chọn tượng', 'Xem kích thước thật (chiều cao), chất liệu và ảnh khách, vì ảnh shop dễ đẹp hơn thực tế.'], ['Chuông, mõ', 'Nghe thử nếu có video; tiếng chuông trong, ngân dài là tốt.']],
  le: [['Mua sớm', 'Đồ lễ ông Công ông Táo, Tết giao chậm vào cuối năm. Nên đặt trước 15 tháng Chạp.'], ['Sách văn khấn', 'Chọn sách có ghi tác giả, nhà xuất bản rõ ràng.']],
};
