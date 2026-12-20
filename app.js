// Gian Thờ Gia Tiên: web tĩnh, đọc SP, LICH, CAP_NHAT (du-lieu.js) và nội dung (noi-dung.js)
const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const VND = n => Math.round(n).toLocaleString('vi-VN') + 'đ';
const gon = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + 'tr' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(n);
const sao1 = n => n.toFixed(1).replace('.', ',');
const so = n => n.toLocaleString('vi-VN');
const I = t => `<svg class="i" aria-hidden="true"><use href="#i-${t}"/></svg>`;
const khongDau = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
const kho = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } };
const ghi = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { } };
{
  const admNhom = kho('gtAdminNhom', null);
  if (Array.isArray(admNhom) && admNhom.length) NHOM.splice(0, NHOM.length, ...admNhom);
  const admSP = kho('gtAdminSP', null);
  if (Array.isArray(admSP) && admSP.length) SP.splice(0, SP.length, ...admSP);
}
const SPI = Object.fromEntries(SP.map(s => [s.id, s]));
const NH = Object.fromEntries(NHOM.map(n => [n.id, n]));
const dem = id => SP.filter(s => s.nhom === id).length;
SP.forEach(s => { s.tim = khongDau(s.ten + ' ' + s.tg + ' ' + (NH[s.nhom]?.ten || '')); });
const NGAN_MAC_DINH = { nhang: 'Nhang, trầm', 'bat-huong': 'Bát hương, đồ thờ', den: 'Đèn, nến', 'ban-tho': 'Bàn thờ, kệ', xong: 'Xông trầm', 'bao-sai': 'Bao sái', 'hoa-qua': 'Hoa, trang trí', phat: 'Chuông mõ, tượng', le: 'Đồ lễ, văn khấn' };
const NGAN = Object.fromEntries(NHOM.map(n => [n.id, n.ngan || NGAN_MAC_DINH[n.id] || n.ten]));
const THU_TU = NHOM.map(n => n.id);
const GIAI = { 'Tốt nhất nhóm': 'Điểm cao nhất', 'Đáng tiền nhất': 'Đáng tiền', 'Ít khói tốt nhất': 'Ít khói' };
const giai = g => GIAI[g] || g;
let gio = kho('gtGio', []).filter(i => SPI[i]), ss = [], tick = kho('gtTick', {});
function trackEvent(type, payload) {
  try {
    const data = kho('gtAnalytics', { visits: [], clicks: [] });
    if (!Array.isArray(data.visits)) data.visits = [];
    if (!Array.isArray(data.clicks)) data.clicks = [];
    if (type === 'visit') {
      data.visits.push(payload);
      if (data.visits.length > 2000) data.visits = data.visits.slice(-2000);
    } else if (type === 'click') {
      data.clicks.push(payload);
      if (data.clicks.length > 2000) data.clicks = data.clicks.slice(-2000);
    }
    ghi('gtAnalytics', data);
  } catch { }
  try {
    const body = JSON.stringify({ type, payload });
    if (navigator.sendBeacon) navigator.sendBeacon('/api/track', new Blob([body], { type: 'application/json' }));
    else fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => { });
  } catch { }
}
const toast = t => { $('.toast')?.remove(); const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 2200); };
const homNay = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const conNgay = d => Math.round((new Date(d + 'T00:00:00') - homNay()) / 864e5);
const ngayVN = d => { const x = new Date(d + 'T00:00:00'); return ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'][x.getDay()] + ', ' + x.getDate() + '/' + (x.getMonth() + 1) + '/' + x.getFullYear(); };
const leToi = () => LICH.find(l => l.lon && conNgay(l.d) >= 0);
const baiLe = l => '#/cam-nang/' + (l.kit === 'ong-tao' ? 'ong-cong-ong-tao' : l.kit === 'tet' ? 'giao-thua' : 'bay-ban-tho');

// Ảnh sản phẩm: lấy bản vừa khung của Shopee, hỏng thì lùi về ảnh nhỏ gốc
const goc = u => u.replace(/_tn$/, '');
const anh = (u, w, alt = '', lop = '') => `<img ${lop ? `class="${lop}"` : ''} loading="lazy" decoding="async" src="${E(goc(u))}@resize_w${w}_nl.webp" data-goc="${E(goc(u))}" alt="${E(alt)}">`;
document.addEventListener('error', e => { const t = e.target; if (t.tagName === 'IMG' && t.dataset.goc && !t.dataset.lui) { t.dataset.lui = 1; t.src = t.dataset.goc + '_tn'; } }, true);

const giaTu = s => `${s.giaMax > s.gia * 1.05 ? '<small>Từ</small> ' : ''}${VND(s.gia)}`;
const nutLuu = s => `<button class="luu ${gio.includes(s.id) ? 'on' : ''}" data-luu="${s.id}" aria-pressed="${gio.includes(s.id)}" aria-label="Lưu ${E(s.tg)}">${I('tim2')}</button>`;
function the(s) {
  const g = s.giai[0], hai = s.anhs.find(a => goc(a) !== s.anh);
  return `<article class="the">
  <a class="khung" href="#/sp/${s.id}" tabindex="-1" aria-hidden="true">${anh(s.anh, 450)}${hai ? anh(hai, 450, '', 'hai') : ''}${g ? `<span class="nhan">${E(giai(g))}</span>` : ''}</a>
  ${nutLuu(s)}
  <div class="tt"><h3><a href="#/sp/${s.id}">${E(s.tg)}</a></h3>
  <p class="meta"><span class="sao">★</span> ${sao1(s.sao)} <span>(${gon(s.dg)})</span><span class="cham"></span>Bán ${gon(s.ban)}/tháng</p>
  <p class="gia">${giaTu(s)}${s.giam ? `<em>-${s.giam}%</em>` : ''}</p>
  <div class="hang"><a class="mua" href="${E(s.link)}" data-sp-id="${E(s.id)}" data-click-src="card" target="_blank" rel="noopener sponsored">Mua trên Shopee</a><button data-ss="${s.id}" class="ssn ${ss.includes(s.id) ? 'on' : ''}" aria-label="So sánh ${E(s.tg)}" title="So sánh">${I('so')}</button></div></div></article>`;
}
const luoi = (ds, lop = '') => ds.length ? `<div class="luoi ${lop}">${ds.map(the).join('')}</div>` : '<p class="trong">Chưa có món phù hợp. Bạn thử bỏ bớt bộ lọc.</p>';
const khoi = (t, noi, link, chu, phu) => `<section class="w khoi"><div class="dau"><div><h2>${t}</h2>${phu ? `<p>${phu}</p>` : ''}</div>${link ? `<a class="them" href="${link}">${chu || 'Xem tất cả'}${I('phai')}</a>` : ''}</div>${noi}</section>`;
const theoDiem = ds => [...ds].sort((a, b) => b.diem - a.diem);
const noiBat = id => SP.filter(s => s.nhom === id && s.nb >= 0).sort((a, b) => a.nb - b.nb);
const duong = (...m) => `<nav class="duong" aria-label="Đường dẫn"><a href="#/">Trang chủ</a>${m.map(([t, l]) => l ? `<a href="${l}">${E(t)}</a>` : `<span>${E(t)}</span>`).join('')}</nav>`;
const tieuDe = (t, p = '') => `<div class="w td">${duong([t])}<h1>${E(t)}</h1>${p ? `<p>${p}</p>` : ''}</div>`;

let tabNB = 'nhang';
const cumTab = () => `<div class="tab" role="tablist">${THU_TU.map(i => `<button role="tab" aria-selected="${i === tabNB}" data-tab="${i}">${NGAN[i]}</button>`).join('')}</div><div id="tabNoi">${luoi(noiBat(tabNB))}</div>`;
const diemD = s => `<div class="bd">${[['Số sao', s.d.sao, 30], ['Số đánh giá', s.d.dg, 20], ['Đánh giá có ảnh', s.d.anh, 15], ['Lượng bán', s.d.ban, 15], ['Uy tín shop', s.d.shop, 20]].map(([t, v, m]) => `<div><span>${t}</span><i><u style="width:${v / m * 100}%"></u></i><span>${v}/${m}</span></div>`).join('')}</div>`;

function trangChu() {
  const le = leToi(), giamSau = SP.filter(s => s.giam >= 35 && s.sao >= 4.8 && s.dg >= 300 && s.nb >= 0).sort((a, b) => b.giam - a.giam).slice(0, 12), vd = SPI['17583113277'] || theoDiem(SP)[0];
  const NHU3 = [['chung-cu', 'n-ban-tho', 'Bàn thờ treo, kệ gọn, nhang ngắn'], ['thien', 'xong-tram', 'Nụ trầm, thác khói, trầm miếng'], ['don-tet', 'giao-thua', 'Bao sái, nhang và đồ lễ cuối năm']];
  return `<section class="bia"><picture><source media="(max-width:760px)" srcset="anh/bia-dt.webp"><img src="anh/bia.webp" alt="Bàn thờ gỗ sồi với bát hương sứ trắng, đôi đèn hoa sen, bình sen hồng và mâm quả trong nắng sớm" fetchpriority="high"></picture>
  <div class="w"><div class="loi"><h1>Đồ thờ đẹp cho gian thờ nhà mình</h1><p>${SP.length} món nhang trầm, bát hương, đèn và bàn thờ, lọc kỹ từ ${so(SO_QUET)} sản phẩm bán chạy trên Shopee.</p>
  <div class="nuts"><a class="nut" href="#/tat-ca">Xem sản phẩm</a><a class="nut vien" href="#/tro-ly">Chọn giúp tôi</a></div></div></div></section>
  <section class="w cam-ket"><div>${I('khien')}<p><b>Từ 4,5 sao trở lên</b>Có ít nhất 20 người mua đánh giá</p></div><div>${I('can')}<p><b>Chấm điểm công khai</b>Hoa hồng không tính vào điểm</p></div><div>${I('hop')}<p><b>Đặt hàng trên Shopee</b>Thanh toán, đổi trả theo Shopee</p></div></section>`
    + khoi('Danh mục', `<div class="muc">${THU_TU.map(i => `<a href="#/nhom/${i}" class="m-${i}"><img loading="lazy" src="anh/n-${i}.webp" onerror="this.onerror=null;this.src='anh/bia.webp'" alt=""><span><b>${NGAN[i]}</b><small>${dem(i)} món</small></span></a>`).join('')}</div>`)
    + khoi('Món nổi bật', cumTab(), null, null, 'Chọn theo đánh giá của người mua và ảnh sản phẩm rõ ràng.')
    + (le ? `<section class="le"><img loading="lazy" src="anh/${le.kit === 'ong-tao' ? 'bao-sai-tet' : 'giao-thua'}.webp" alt=""><div class="w"><div class="loi"><p class="dem">${conNgay(le.d) ? `<b>${conNgay(le.d)}</b>ngày nữa` : 'Hôm nay'}</p><h2>${E(le.ten)}</h2><p>${ngayVN(le.d)}, tức ${E(le.am)} âm lịch. ${E(le.y)}</p><div class="nuts"><a class="nut" href="${baiLe(le)}">Cần sắm những gì</a><a class="nut vien" href="#/lich">Xem lịch cúng 2027</a></div></div></div></section>` : '')
    + khoi('Đang giảm nhiều', `<div class="truot"><button class="mt t" data-truot="-1" aria-label="Lùi">${I('trai')}</button><div class="ray">${giamSau.map(the).join('')}</div><button class="mt p" data-truot="1" aria-label="Tiến">${I('phai')}</button></div>`, null, null, `Từ 4,8 sao, trên 300 đánh giá. Mức giảm Shopee ghi ngày ${E(CAP_NHAT)}, có thể đã thay đổi.`)
    + `<section class="hoi"><div class="w"><div><h2>Chưa biết chọn món nào?</h2><p>Trả lời 4 câu ngắn, trang gợi ý món vừa nhà và vừa túi tiền.</p></div><div class="lc"><p><b>${E(TRO_LY[0].hoi)}</b></p>${TRO_LY[0].chon.map(([t], i) => `<button data-tl0="${i}">${E(t)}${I('phai')}</button>`).join('')}</div></div></section>`
    + khoi('Chọn theo nhu cầu', `<div class="nhu">${NHU3.map(([i, a, mo]) => `<a href="#/nhu-cau/${i}"><img loading="lazy" src="anh/${a}.webp" alt=""><b>${E(NHU_CAU.find(x => x.id === i).ten)}</b><span>${mo}</span></a>`).join('')}</div><div class="chips giua">${NHU_CAU.filter(n => !NHU3.some(x => x[0] === n.id)).map(n => `<a class="chip" href="#/nhu-cau/${n.id}">${E(n.ten)}</a>`).join('')}</div>`)
    + `<section class="w khoi diem2"><div><h2>Điểm Gia Tiên được chấm thế nào</h2><p>Mỗi món có điểm từ 0 tới 100, tính từ số liệu công khai trên Shopee. Hoa hồng không được tính vào điểm. Trang không cầm sản phẩm trên tay nên không ghi "đã dùng thử".</p><a class="them" href="#/cach-cham">Xem cách tính đầy đủ${I('phai')}</a></div>
  <a class="vd" href="#/sp/${vd.id}">${anh(vd.anh, 450, vd.tg)}<div><p>${E(vd.tg)}</p><p class="to"><b>${vd.diem}</b>/100</p>${diemD(vd)}</div></a></section>`
    + khoi('Cẩm nang thờ cúng', `<div class="cam"><a class="lon" href="#/cam-nang/bay-ban-tho"><img loading="lazy" src="anh/n-bat-huong.webp" alt=""><b>${E(CAM_NANG.find(b => b.id === 'bay-ban-tho').ten)}</b><span>5 phút đọc</span></a><div>${CAM_NANG.filter(b => b.id !== 'bay-ban-tho').map(b => `<a href="#/cam-nang/${b.id}"><b>${E(b.ten)}</b><span>${b.doc} phút đọc</span></a>`).join('')}</div></div>`)
    + khoi('Tiện ích', `<div class="cong"><a href="#/danh-sach">${I('ds')}<b>Danh sách sắm bàn thờ</b><span>Tích dần món đã có, tự lưu trên máy</span></a><a href="#/may-tinh">${I('may')}<b>Máy tính nhang</b><span>Cần mấy hộp cho cả tháng, cả Tết</span></a><a href="#/lich">${I('lich')}<b>Lịch cúng 2027</b><span>Rằm, mùng Một, lễ lớn, có nhắc trên điện thoại</span></a><a href="#/so-sanh">${I('so')}<b>So sánh sản phẩm</b><span>Đặt 2 đến 3 món cạnh nhau</span></a></div>`);
}

let boLoc = { gia: null, mall: false, xep: 'noi' }, hien = 24;
const XEP = [['noi', 'Nổi bật'], ['diem', 'Điểm Gia Tiên'], ['ban', 'Bán chạy'], ['dg', 'Nhiều đánh giá'], ['re', 'Giá thấp trước'], ['cao', 'Giá cao trước']];
const SO_SANH = {
  ban: (a, b) => b.ban - a.ban, re: (a, b) => a.gia - b.gia, cao: (a, b) => b.gia - a.gia, dg: (a, b) => b.dg - a.dg, diem: (a, b) => b.diem - a.diem,
  noi: (a, b) => (b.nb >= 0) - (a.nb >= 0) || (a.nb >= 0 ? a.nb % 8 - b.nb % 8 || a.nb - b.nb : b.diem - a.diem)
};
function trangDS(ten, ds, { mo = '', them = '', nhom = '' } = {}) {
  const x = ds.filter(s => (!boLoc.gia || (s.gia >= boLoc.gia[0] && s.gia < boLoc.gia[1])) && (!boLoc.mall || s.mall)).sort(SO_SANH[boLoc.xep]);
  const dung = a => !!(boLoc.gia && boLoc.gia[0] === a);
  return `<div class="dmuc ${nhom ? 'co-anh' : ''}"><div class="w"><div>${duong([ten])}<h1>${E(ten)}</h1>${mo ? `<p>${mo}</p>` : ''}</div>${nhom ? `<img src="anh/n-${nhom}.webp" onerror="this.onerror=null;this.src='anh/bia.webp'" alt="">` : ''}</div></div>
  <div class="w ban"><aside><h3>Danh mục</h3><ul class="dmc"><li><a href="#/tat-ca">Tất cả<span>${SP.length}</span></a></li>${THU_TU.map(i => `<li><a href="#/nhom/${i}" ${i === nhom ? 'class="on"' : ''}>${NGAN[i]}<span>${dem(i)}</span></a></li>`).join('')}</ul></aside>
  <div><div class="thanh"><div class="chips">${MUC_GIA.map(([t, a], i) => `<button class="chip ${dung(a) ? 'on' : ''}" aria-pressed="${dung(a)}" data-gia="${i}">${t}</button>`).join('')}<button class="chip ${boLoc.mall ? 'on' : ''}" aria-pressed="${boLoc.mall}" data-mall>Shopee Mall</button>${boLoc.gia || boLoc.mall ? '<button class="chip xoa" data-xoaloc>Bỏ lọc</button>' : ''}</div>
  <div class="xep"><span>${so(x.length)} món</span><label>Xếp theo <select id="xep">${XEP.map(([k, t]) => `<option value="${k}" ${boLoc.xep === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div></div>
  ${luoi(x.slice(0, hien), 'ba')}${x.length > hien ? `<p class="giua"><button class="nut vien" data-them>Xem thêm ${Math.min(24, x.length - hien)} món</button></p>` : ''}${them}</div></div>`;
}
const cachChon = b => CACH_CHON[b] ? `<section class="cach"><h2>Cách chọn ${NGAN[b].toLowerCase()}</h2><div>${CACH_CHON[b].map(([t, p]) => `<div><h3>${E(t)}</h3><p>${E(p)}</p></div>`).join('')}</div></section>` : '';

function trangSP(id) {
  const s = SPI[id]; if (!s) return tieuDe('Không tìm thấy món này', 'Món có thể đã được bỏ khỏi trang sau lần cập nhật. <a href="#/tat-ca">Xem các món khác</a>');
  const cung = theoDiem(SP.filter(o => o.nhom === s.nhom && o.id !== s.id));
  const re = cung.find(o => o.gia < s.gia * 0.75 && o.diem >= s.diem - 8), hon = cung.find(o => o !== re && o.diem > s.diem + 2);
  const ha = [...new Set([s.anh, ...s.anhs.map(goc)])].slice(0, 6), goiY = [...new Set([...noiBat(s.nhom).filter(o => o.id !== s.id), ...cung])].slice(0, 8);
  const pl = (s.pl || '').split(/\||:/).map(x => x.trim()).filter(Boolean);
  return `<div class="w ct">${duong([NGAN[s.nhom], '#/nhom/' + s.nhom], [s.tg])}<div class="ct2"><div class="xem"><div class="lon">${anh(ha[0], 900, s.tg).replace('loading="lazy"', 'id="anhLon"')}${nutLuu(s)}</div>${ha.length > 1 ? `<div class="nho">${ha.map((a, i) => `<button data-xem="${E(a)}" class="${i ? '' : 'on'}" aria-label="Ảnh ${i + 1}">${anh(a, 450)}</button>`).join('')}</div>` : ''}</div>
  <div class="tin">${s.giai.length || s.mall ? `<p class="nhans">${s.giai.map(g => `<span>${E(giai(g))}</span>`).join('')}${s.mall ? '<span class="mall">Shopee Mall</span>' : ''}</p>` : ''}<h1>${E(s.tg)}</h1>
  <p class="meta"><span class="sao">★</span> <b>${sao1(s.sao)}</b><span class="cham"></span>${so(s.dg)} đánh giá<span class="cham"></span>Đã bán ${gon(s.daban)}</p>
  <p class="gia">${s.giaMax > s.gia * 1.05 ? `${VND(s.gia)} – ${VND(s.giaMax)}` : VND(s.gia)}${s.giam ? `<em>-${s.giam}%</em>` : ''}</p>
  <p class="ngay">Giá Shopee ngày ${E(CAP_NHAT)}. Giá lúc thanh toán mới là giá cuối.</p>
  <div class="muaL"><a class="nut" href="${E(s.link)}" data-sp-id="${E(s.id)}" data-click-src="detail" target="_blank" rel="noopener sponsored">Mua trên Shopee</a><button class="nut vien ssn ${ss.includes(s.id) ? 'on' : ''}" data-ss="${s.id}">${I('so')}So sánh</button></div>
  <p class="ngay">Đây là liên kết tiếp thị: trang có thể nhận hoa hồng, giá bạn trả không đổi.</p>
  <dl><dt>Người bán</dt><dd>${E(s.shop || 'Xem trên Shopee')}</dd>${s.noi ? `<dt>Gửi từ</dt><dd>${E(s.noi)}</dd>` : ''}${pl.length > 1 ? `<dt>Phân loại</dt><dd>${pl.slice(1, 9).map(E).join(', ')}${pl.length > 9 ? ' và loại khác' : ''}</dd>` : ''}<dt>Tên trên Shopee</dt><dd>${E(s.ten)}</dd></dl>
  </div></div>
  <div class="ba-o"><section><h2>Điểm Gia Tiên <b>${s.diem}</b><small>/100</small></h2>${diemD(s)}<a class="them" href="#/cach-cham">Cách tính điểm${I('phai')}</a></section>
  <section><h2>Điểm mạnh</h2><ul class="uu">${s.uu.map(u => `<li>${E(u)}</li>`).join('')}</ul></section>
  <section><h2>Nên lưu ý</h2><ul class="uu nh">${(s.nh.length ? s.nh : ['Xem kỹ phân loại, kích thước và ảnh người mua trước khi đặt']).map(u => `<li>${E(u)}</li>`).join('')}</ul></section></div>
  ${re || hon ? `<div class="khac">${[[re, re && `Rẻ hơn ${Math.round((1 - re.gia / s.gia) * 100)}%`], [hon, 'Điểm cao hơn']].filter(x => x[0]).map(([o, t]) => `<a href="#/sp/${o.id}">${anh(o.anh, 450)}<div><small>${t}</small><b>${E(o.tg)}</b><span>${giaTu(o)}, điểm ${o.diem}</span></div></a>`).join('')}</div>` : ''}</div>`
    + khoi('Món cùng nhóm', luoi(goiY), '#/nhom/' + s.nhom, 'Cả nhóm')
    + `<div class="muaD"><div><b>${giaTu(s)}</b><small>${E(s.tg)}</small></div><a class="nut" href="${E(s.link)}" data-sp-id="${E(s.id)}" data-click-src="sticky" target="_blank" rel="noopener sponsored">Mua trên Shopee</a></div>`;
}

const goiMoi = () => luoi(THU_TU.slice(0, 4).map(i => noiBat(i)[0]));
function trangSS() {
  const ds = ss.map(i => SPI[i]).filter(Boolean);
  if (ds.length < 2) return tieuDe('So sánh sản phẩm', 'Bấm nút mũi tên hai chiều trên 2 đến 3 món để đặt chúng cạnh nhau.') + `<div class="w">${goiMoi()}</div>`;
  const H = [['Ảnh', s => `<a href="#/sp/${s.id}">${anh(s.anh, 450, s.tg)}</a>`], ['Tên', s => `<a href="#/sp/${s.id}"><b>${E(s.tg)}</b></a>`], ['Điểm Gia Tiên', s => `<b class="cam-chu">${s.diem}</b>/100`], ['Giá', s => VND(s.gia) + (s.giaMax > s.gia * 1.05 ? ' – ' + VND(s.giaMax) : '')],
    ['Số sao', s => sao1(s.sao) + ' (' + so(s.dg) + ' đánh giá)'], ['Đánh giá có ảnh', s => so(s.dgAnh)], ['Bán mỗi tháng', s => gon(s.ban)], ['Người bán', s => E(s.shop) + (s.mall ? ' (Mall)' : '')], ['Điểm mạnh', s => s.uu.map(E).join('<br>')], ['Lưu ý', s => s.nh.map(E).join('<br>') || 'Chưa có'], ['', s => `<a class="nut" href="${E(s.link)}" data-sp-id="${E(s.id)}" data-click-src="compare" target="_blank" rel="noopener sponsored">Mua trên Shopee</a>`]];
  return tieuDe('So sánh ' + ds.length + ' món') + `<div class="w"><div class="cuon"><table class="ss">${H.map(([t, f]) => `<tr><th>${t}</th>${ds.map(s => `<td>${f(s)}</td>`).join('')}</tr>`).join('')}</table></div><p><button class="nut vien" data-xoass>Xoá so sánh</button></p></div>`;
}

let tl = { b: 0, tl: [] };
function trangTL() {
  if (tl.b < TRO_LY.length) {
    const q = TRO_LY[tl.b];
    return `<div class="w quiz"><div class="buoc">${TRO_LY.map((_, i) => `<i class="${i <= tl.b ? 'on' : ''}"></i>`).join('')}</div><p class="ngay">Câu ${tl.b + 1} trên ${TRO_LY.length}</p><h1>${E(q.hoi)}</h1><p>${E(q.meo)}</p>
    <div class="lc">${q.chon.map(([t], i) => `<button data-tl="${i}">${E(t)}${I('phai')}</button>`).join('')}</div><div class="nuts">${tl.b ? '<button class="chip" data-tlb>Quay lại</button>' : ''}<button class="chip" data-tl="-1">Bỏ qua câu này</button></div></div>`;
  }
  const r = tl.tl.reduce((a, o) => ({ nhom: o.nhom || a.nhom, tu: [...a.tu, o.tu].filter(Boolean), gia: o.gia || a.gia }), { nhom: null, tu: [], gia: null });
  const hop = s => !r.gia || (s.gia >= r.gia[0] && s.gia < r.gia[1]), khop = s => r.tu.filter(t => new RegExp(t, 'i').test(s.ten)).length;
  const cot = (r.nhom || ['nhang', 'den', 'bat-huong']).map(n => {
    const x = theoDiem(SP.filter(s => s.nhom === n && hop(s))).sort((a, b) => khop(b) - khop(a) || (b.nb >= 0) - (a.nb >= 0)).slice(0, 4);
    return x.length ? khoi(NGAN[n], luoi(x), '#/nhom/' + n, 'Xem thêm') : '';
  }).join('');
  return tieuDe('Gợi ý cho nhà bạn', 'Món hợp câu trả lời nhất đứng trước, sau đó xét theo Điểm Gia Tiên.') + `<div class="w nuts"><button class="nut" data-luutl>Lưu cả danh sách</button><button class="nut vien" data-tllai>Làm lại</button></div>${cot}`;
}

function trangDSach() {
  const all = CHECKLIST.flatMap(t => t.mon), xong = all.filter(m => tick[m[0]]).length;
  return tieuDe('Danh sách sắm bàn thờ', 'Tích món đã có. Trang tự lưu trên máy của bạn.') + `<div class="w hep"><div class="tiendo"><b>${xong}/${all.length} món</b><i><u style="width:${xong / all.length * 100}%"></u></i></div>
  ${CHECKLIST.map(t => `<h2>${t.tang}</h2><ul class="ds">${t.mon.map(([ten, n, tu]) => `<li><label><input type="checkbox" data-tick="${E(ten)}" ${tick[ten] ? 'checked' : ''}><span>${E(ten)}</span></label><a class="them" href="#/tim/${encodeURIComponent(tu)}/${n}">Xem món${I('phai')}</a></li>`).join('')}</ul>`).join('')}</div>`;
}

function trangMT() {
  return tieuDe('Máy tính nhang', 'Tính số nhang cho một khoảng thời gian, để khỏi hết nhang giữa Tết.') + `<div class="w hep mt2">${[['Số bát hương thắp mỗi lần', 1], ['Số nén mỗi bát mỗi lần', 3], ['Số lần thắp mỗi ngày', 1], ['Số ngày', 30], ['Số nén mỗi hộp (xem trên nhãn)', 100]].map(([t, v], i) => `<label><span>${t}</span><input id="mt${i + 1}" type="number" inputmode="numeric" value="${v}" min="1"></label>`).join('')}<p id="mtKq" aria-live="polite"></p><a class="nut" href="#/nhom/nhang">Xem nhang</a></div>`;
}

function trangLich() {
  const ds = LICH.filter(l => conNgay(l.d) >= 0);
  return tieuDe('Lịch cúng 2027', 'Rằm, mùng Một và các lễ lớn, tính theo âm lịch Việt Nam.') + `<div class="w hep"><div class="icsH"><button class="nut" data-ics>Thêm vào lịch điện thoại</button><p class="ngay">Tải một tệp lịch, máy nhắc lúc 19 giờ tối hôm trước. Nên mở bằng Safari hoặc Chrome.</p></div>
  <div class="lichL">${ds.map(l => { const x = new Date(l.d + 'T00:00:00'); return `<div class="${l.lon ? 'lon' : ''}"><time datetime="${l.d}"><b>${x.getDate()}</b>Tháng ${x.getMonth() + 1}</time><div><h3>${E(l.ten)}</h3><p>${ngayVN(l.d)}, ${E(l.am)} âm lịch. ${E(l.y)}</p></div><span>${conNgay(l.d) === 0 ? 'Hôm nay' : 'Còn ' + conNgay(l.d) + ' ngày'}</span></div>`; }).join('')}</div></div>`;
}

const ANH_BAI = { 'chon-nhang-sach': 'n-nhang', 'phan-biet-trau': 'xong-tram', 'bay-ban-tho': 'bia', 'bao-sai': 'bao-sai-tet', 'ong-cong-ong-tao': 'n-le', 'giao-thua': 'giao-thua', 'an-toan': 'n-den' };
function trangBai(id) {
  const b = CAM_NANG.find(x => x.id === id); if (!b) return tieuDe('Cẩm nang thờ cúng') + `<div class="w hep"><div class="cam mot"><div>${CAM_NANG.map(b => `<a href="#/cam-nang/${b.id}"><b>${E(b.ten)}</b><span>${b.doc} phút đọc</span></a>`).join('')}</div></div></div>`;
  const ds = b.nhom.flatMap(n => noiBat(n).slice(0, Math.ceil(8 / b.nhom.length))).slice(0, 8);
  return `<article class="w bai">${duong(['Cẩm nang', '#/cam-nang'], [b.ten])}<h1>${E(b.ten)}</h1><p class="ngay">${b.doc} phút đọc</p><img src="anh/${ANH_BAI[b.id]}.webp" alt="">${b.than.map(([t, p]) => `<h2>${E(t)}</h2><p>${E(p)}</p>`).join('')}<p class="ngay">Phong tục mỗi vùng, mỗi nhà có thể khác. Bài viết tổng hợp cách nhiều nhà thường làm, không thay lời người lớn trong gia đình.</p></article>` + khoi('Món nên xem', luoi(ds));
}

function trangGio() {
  const ds = gio.map(i => SPI[i]).filter(Boolean), tong = ds.reduce((a, s) => a + s.gia, 0);
  return ds.length ? tieuDe('Món đã lưu', `${ds.length} món, tạm tính <b>${VND(tong)}</b> theo giá thấp nhất mỗi món. Danh sách lưu ngay trên máy của bạn.`) + `<div class="w"><p class="chep"><button class="nut" data-chep>Chép danh sách gửi Zalo</button></p>${luoi(ds)}</div>`
    : tieuDe('Món đã lưu', 'Chưa có món nào. Bấm hình trái tim trên sản phẩm để lưu lại.') + `<div class="w">${goiMoi()}</div>`;
}

function trangCach() {
  return tieuDe('Cách chấm Điểm Gia Tiên', `Điểm 0 đến 100, tính hoàn toàn từ số liệu công khai trên Shopee, lấy ngày ${E(CAP_NHAT)}.`) + `<div class="w hep chu"><div class="cuon"><table class="ss doc"><tr><th>Số sao</th><td><b>30 điểm.</b> Từ 4,0 sao trở xuống được 0, đủ 5,0 sao được 30.</td></tr><tr><th>Số đánh giá</th><td><b>20 điểm.</b> Càng nhiều người đánh giá càng đáng tin. Từ 10.000 đánh giá được điểm tối đa.</td></tr>
  <tr><th>Đánh giá có ảnh</th><td><b>15 điểm.</b> Tỉ lệ đánh giá kèm ảnh người mua. Từ 30% được điểm tối đa.</td></tr><tr><th>Lượng bán</th><td><b>15 điểm.</b> Lượng bán 30 ngày gần nhất.</td></tr><tr><th>Uy tín shop</th><td><b>20 điểm.</b> Shop Mall 20, shop yêu thích 14, shop thường 8.</td></tr></table></div>
  <h2>Không tính vào điểm</h2><p>Hoa hồng tiếp thị liên kết, quảng cáo, lời nhờ của shop. Trang không cầm sản phẩm trên tay nên không ghi "đã dùng thử".</p>
  <h2>Lọc trước khi chấm</h2><p>Từ ${so(SO_QUET)} sản phẩm bán chạy, chỉ giữ món từ 4,5 sao, có ít nhất 20 đánh giá, bỏ món trùng và món lạc nhóm.</p>
  <h2>Mục "Nổi bật"</h2><p>Do trang chọn tay trong các món đã qua lọc, ưu tiên ảnh sản phẩm rõ ràng và nhiều kiểu khác nhau. Muốn xem thuần theo điểm, chọn xếp theo "Điểm Gia Tiên".</p>
  <h2>Nhật ký cập nhật</h2><ul>${NHAT_KY.map(([d, t]) => `<li><b>${E(d)}</b>: ${E(t)}</li>`).join('')}</ul></div>`;
}

const timMon = v => { const t = khongDau(v).split(/\s+/).filter(Boolean); return SP.filter(s => t.every(x => s.tim.includes(x))); };
function route() {
  const [a, b, c] = location.hash.slice(2).split('/').map(x => { try { return decodeURIComponent(x) } catch { return x } });
  if (a === 'admin') { location.href = 'admin.html'; return; }
  $$('#dm a,.day a').forEach(x => { const on = x.getAttribute('href') === '#/' + (a ? a + (b ? '/' + b : '') : ''); x.classList.toggle('on', on); on ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'); });
  let html; const nc = a === 'nhu-cau' && NHU_CAU.find(x => x.id === b);
  if (a === 'nhom' && NH[b]) html = trangDS(NH[b].ten.replace(' & ', ' và '), SP.filter(s => s.nhom === b), { mo: E(NH[b].mo), them: cachChon(b), nhom: b });
  else if (a === 'tat-ca') html = trangDS('Tất cả sản phẩm', SP, { mo: `Cập nhật ngày ${E(CAP_NHAT)}` });
  else if (nc) html = trangDS(nc.ten, SP.filter(s => nc.nhom.includes(s.nhom) && nc.tu.test(s.ten)), { mo: E(nc.mo) });
  else if (a === 'tim' && b) { const hop = new Set(b.split('|').flatMap(timMon)); html = trangDS(`Kết quả cho “${b.replace(/\|/g, ', ')}”`, SP.filter(s => (!c || s.nhom === c) && hop.has(s))); }
  else if (a === 'sp') html = trangSP(b);
  else if (a === 'so-sanh') html = trangSS();
  else if (a === 'tro-ly') html = trangTL();
  else if (a === 'danh-sach') html = trangDSach();
  else if (a === 'may-tinh') html = trangMT();
  else if (a === 'lich') html = trangLich();
  else if (a === 'cam-nang') html = trangBai(b);
  else if (a === 'gio') html = trangGio();
  else if (a === 'cach-cham') html = trangCach();
  else html = trangChu();
  $('#noi').innerHTML = html; document.body.classList.toggle('co-mua', a === 'sp' && !!SPI[b]);
  document.title = (a && $('#noi h1') ? $('#noi h1').textContent + ' · ' : '') + 'Gian Thờ Gia Tiên' + (a ? '' : ' · Nhang trầm, đồ thờ chọn lọc, chấm điểm theo đánh giá thật');
  capNhat(); if (a === 'may-tinh') tinhMT();
  trackEvent('visit', { ts: Date.now(), path: location.hash || '#/', title: document.title, device: innerWidth <= 760 ? 'Mobile' : 'Desktop', ref: document.referrer || '' });
}
function capNhat() {
  $$('[data-sogio]').forEach(x => { x.textContent = gio.length; x.hidden = !gio.length; });
  let t = $('.thanhSS'); if (ss.length && !location.hash.startsWith('#/so-sanh')) { if (!t) { t = document.createElement('div'); t.className = 'thanhSS'; document.body.append(t); } t.innerHTML = `<span>${ss.length === 1 ? 'Chọn thêm 1 món để so sánh' : 'Đã chọn ' + ss.length + ' món'}</span>${ss.length > 1 ? '<a class="nut" href="#/so-sanh">So sánh</a>' : ''}<button data-xoass aria-label="Bỏ so sánh">×</button>`; } else t && t.remove();
}
function tinhMT() { const v = [1, 2, 3, 4, 5].map(i => +$('#mt' + i).value || 0), nen = v[0] * v[1] * v[2] * v[3]; $('#mtKq').innerHTML = `Cần khoảng <b>${so(nen)} nén</b>, tức <b>${so(Math.ceil(nen / Math.max(v[4], 1)))} hộp</b>.`; }
function ics() {
  const ds = LICH.filter(l => conNgay(l.d) >= 0), f = d => d.replace(/-/g, '');
  const ev = ds.map((l, i) => `BEGIN:VEVENT\r\nUID:gt${i}${f(l.d)}@gian-tho-gia-tien\r\nDTSTAMP:${f(l.d)}T000000Z\r\nDTSTART;VALUE=DATE:${f(l.d)}\r\nSUMMARY:${l.ten} (${l.am} âm)\r\nDESCRIPTION:${l.y}\r\nBEGIN:VALARM\r\nTRIGGER:-PT5H\r\nACTION:DISPLAY\r\nDESCRIPTION:${l.ten}\r\nEND:VALARM\r\nEND:VEVENT`).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([`BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Gian Tho Gia Tien//VI\r\n${ev}\r\nEND:VCALENDAR`], { type: 'text/calendar' })); a.download = 'lich-cung-2027.ics'; a.click();
}

// Khung cố định: dải nhắc lễ, thanh danh mục, chân trang
{
  const le = leToi();
  $('#dai').innerHTML = `${le ? `<a href="${baiLe(le)}">${E(le.ten)} ${conNgay(le.d) ? 'còn <b>' + conNgay(le.d) + ' ngày</b>' : '<b>hôm nay</b>'}${I('phai')}</a>` : '<span></span>'}<span>Giá cập nhật ${E(CAP_NHAT)}</span>`;
  $('#dm').innerHTML = `<a href="#/tat-ca">Tất cả</a>${THU_TU.map(i => `<a href="#/nhom/${i}">${NGAN[i]}</a>`).join('')}<a href="#/cam-nang">Cẩm nang</a>`;
  $('#chan').innerHTML = `<div class="cot"><div><b class="ten">Gian Thờ Gia Tiên</b><p>Đồ thờ chọn lọc, chấm điểm theo đánh giá thật. Cùng nhà với <a href="https://bepchaybinhan.vercel.app/" target="_blank" rel="noopener">Bếp Chay Bình An</a>.</p></div>
  <div><b>Sản phẩm</b>${THU_TU.slice(0, 6).map(i => `<a href="#/nhom/${i}">${NGAN[i]}</a>`).join('')}</div><div><b>Cẩm nang</b>${CAM_NANG.slice(0, 5).map(b => `<a href="#/cam-nang/${b.id}">${E(b.ten.split(':')[0])}</a>`).join('')}</div>
  <div><b>Tiện ích</b><a href="#/tro-ly">Trợ lý sắm đồ</a><a href="#/danh-sach">Danh sách sắm bàn thờ</a><a href="#/may-tinh">Máy tính nhang</a><a href="#/lich">Lịch cúng 2027</a><a href="#/cach-cham">Cách chấm điểm</a><a href="admin.html">Quản trị</a></div></div>
  <div class="luat"><p>Nút "Mua trên Shopee" là liên kết tiếp thị: khi bạn mua qua đó, trang có thể nhận hoa hồng, giá bạn trả không đổi. Trang này độc lập, không phải trang của Shopee.</p><p>Giá, số bán và số đánh giá lấy từ Shopee ngày ${E(CAP_NHAT)}, chỉ để tham khảo. Ảnh sản phẩm là ảnh của người bán. Ảnh bìa, ảnh danh mục và ảnh cẩm nang là ảnh minh hoạ tạo bằng AI.</p></div>`;
}

const giuCuon = f => { const y = scrollY; f(); scrollTo(0, y); };
document.addEventListener('click', e => {
  if (!e.target.closest('.tim')) $('#goiY').hidden = true;
  if (e.target.closest('#goiY a')) { $('#goiY').hidden = true; $('#oTim').value = ''; }
  const linkEl = e.target.closest('a[data-sp-id], a[href*="shopee.vn"], a[href*="s.shopee.vn"]');
  if (linkEl) {
    const spId = linkEl.dataset.spId || '';
    const spObj = SPI[spId];
    trackEvent('click', {
      ts: Date.now(),
      id: spId || '-',
      name: spObj ? spObj.tg : (linkEl.textContent.trim() || 'Shopee Link'),
      category: spObj ? (NH[spObj.nhom]?.ten || spObj.nhom) : 'Khác',
      nhom: spObj ? spObj.nhom : '',
      price: spObj ? spObj.gia : 0,
      link: linkEl.href,
      source: linkEl.dataset.clickSrc || 'other',
      device: innerWidth <= 760 ? 'Mobile' : 'Desktop'
    });
  }
  const t = e.target.closest('button'); if (!t) return;
  const d = t.dataset;
  if (d.luu) { const co = gio.includes(d.luu); gio = co ? gio.filter(x => x !== d.luu) : [...gio, d.luu]; ghi('gtGio', gio); $$(`[data-luu="${d.luu}"]`).forEach(x => { x.classList.toggle('on', !co); x.setAttribute('aria-pressed', !co); }); capNhat(); toast(co ? 'Đã bỏ khỏi danh sách lưu' : 'Đã lưu. Xem lại ở mục Đã lưu'); }
  else if (d.ss) { ss = ss.includes(d.ss) ? ss.filter(x => x !== d.ss) : [...ss, d.ss].slice(-3); $$('[data-ss]').forEach(x => x.classList.toggle('on', ss.includes(x.dataset.ss))); capNhat(); }
  else if ('xoass' in d) { ss = []; $$('[data-ss]').forEach(x => x.classList.remove('on')); location.hash.startsWith('#/so-sanh') ? route() : capNhat(); }
  else if (d.tab) { tabNB = d.tab; $$('[data-tab]').forEach(x => x.setAttribute('aria-selected', x === t)); $('#tabNoi').innerHTML = luoi(noiBat(tabNB)); }
  else if (d.truot) { const r = t.parentNode.querySelector('.ray'); r.scrollBy({ left: d.truot * r.clientWidth * .8, behavior: 'smooth' }); }
  else if (d.gia) { const g = MUC_GIA[+d.gia]; boLoc.gia = boLoc.gia && boLoc.gia[0] === g[1] ? null : [g[1], g[2]]; hien = 24; giuCuon(route); }
  else if ('mall' in d) { boLoc.mall = !boLoc.mall; hien = 24; giuCuon(route); }
  else if ('xoaloc' in d) { boLoc.gia = null; boLoc.mall = false; giuCuon(route); }
  else if ('them' in d) { hien += 24; giuCuon(route); }
  else if (d.tl0) { tl = { b: 1, tl: [TRO_LY[0].chon[+d.tl0][1]] }; location.hash = '#/tro-ly'; }
  else if (d.tl) { const i = +d.tl; tl.tl[tl.b] = i >= 0 ? TRO_LY[tl.b].chon[i][1] : {}; tl.b++; route(); scrollTo(0, 0); }
  else if ('tlb' in d) { tl.b--; route(); }
  else if ('tllai' in d) { tl = { b: 0, tl: [] }; route(); scrollTo(0, 0); }
  else if ('luutl' in d) { $$('#noi [data-luu]').forEach(b => { if (!gio.includes(b.dataset.luu)) gio.push(b.dataset.luu); }); ghi('gtGio', gio); giuCuon(route); toast('Đã lưu cả danh sách gợi ý'); }
  else if ('ics' in d) ics();
  else if ('chep' in d) { const txt = 'Món đã lưu ở Gian Thờ Gia Tiên:\n' + gio.map(i => SPI[i]).filter(Boolean).map((s, k) => `${k + 1}. ${s.tg} - ${VND(s.gia)}\n${s.link}`).join('\n'); navigator.clipboard.writeText(txt).then(() => toast('Đã chép, mở Zalo rồi dán'), () => toast('Máy chưa cho phép chép')); }
  else if (d.xem) { const a = $('#anhLon'); delete a.dataset.lui; a.dataset.goc = d.xem; a.src = d.xem + '@resize_w900_nl.webp'; $$('[data-xem]').forEach(x => x.classList.toggle('on', x === t)); }
});
document.addEventListener('change', e => { const t = e.target; if (t.dataset.tick) { tick[t.dataset.tick] = t.checked; ghi('gtTick', tick); giuCuon(route); } else if (t.id === 'xep') { boLoc.xep = t.value; hien = 24; giuCuon(route); } });
document.addEventListener('input', e => {
  if (e.target.id?.startsWith('mt')) tinhMT();
  if (e.target.id === 'oTim') {
    const v = e.target.value.trim(), g = $('#goiY'); if (v.length < 2) return void (g.hidden = true);
    const ds = timMon(v); g.hidden = false;
    g.innerHTML = ds.length ? [...ds].sort((a, b) => (b.nb >= 0) - (a.nb >= 0) || b.diem - a.diem).slice(0, 5).map(s => `<a href="#/sp/${s.id}">${anh(s.anh, 450)}<span>${E(s.tg)}<b>${giaTu(s)}</b></span></a>`).join('') + `<a class="het" href="#/tim/${encodeURIComponent(v)}">Xem cả ${ds.length} món</a>` : '<p>Chưa thấy món nào. Thử từ ngắn hơn, như "nhang" hoặc "đèn".</p>';
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') $('#goiY').hidden = true; });
$('#formTim').addEventListener('submit', e => { e.preventDefault(); const v = $('#oTim').value.trim(); if (v) { $('#goiY').hidden = true; $('#oTim').blur(); location.hash = '#/tim/' + encodeURIComponent(v); } });
addEventListener('hashchange', () => { hien = 24; boLoc.gia = null; boLoc.mall = false; if (location.hash !== '#/tro-ly' && tl.b >= TRO_LY.length) tl = { b: 0, tl: [] }; route(); scrollTo(0, 0); });
route();
