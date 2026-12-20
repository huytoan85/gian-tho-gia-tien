// Trang quản trị Gian Thờ Gia Tiên
const ADMIN_USER = 'huytoan85';
const ADMIN_PASS = 'Duyanh1401$';
const DEFAULT_AFF_ID = '17304110502';
const SUB_ID = 'giantho';

const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const VND = n => Math.round(Number(n) || 0).toLocaleString('vi-VN') + 'đ';
const so = n => (Number(n) || 0).toLocaleString('vi-VN');
const fmtTime = ts => {
  if (!ts) return '-';
  const d = new Date(ts);
  const pad = v => String(v).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};
const dayKey = ts => {
  const d = new Date(ts);
  const pad = v => String(v).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const kho = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const ghi = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };
const toast = msg => {
  $('.toast')?.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  document.body.append(el);
  setTimeout(() => el.remove(), 2600);
};

let serverMode = false;
let authToken = sessionStorage.getItem('gtAdminToken') || '';
let activeTab = 'dashboard';
let analytics = { visits: [], clicks: [] };

// State cho Dashboard
let dashRange = '30d';
let clickSearch = '';
let clickCat = '';
let clickPage = 1;
let visitSearch = '';
let visitPage = 1;

// State cho Sản phẩm
let prodSearch = '';
let prodCat = '';
let prodMall = false;
let prodSort = 'diem';
let prodPage = 1;

function loadLocalDataOverrides() {
  if (serverMode) return;
  const admNhom = kho('gtAdminNhom', null);
  if (Array.isArray(admNhom) && admNhom.length) NHOM.splice(0, NHOM.length, ...admNhom);
  const admSP = kho('gtAdminSP', null);
  if (Array.isArray(admSP) && admSP.length) SP.splice(0, SP.length, ...admSP);
}

async function detectServer() {
  try {
    const res = await fetch('/api/health', { signal: AbortSignal.timeout(2000) });
    if (res.ok) {
      const data = await res.json();
      serverMode = !!data?.ok;
    }
  } catch {
    serverMode = false;
  }
}

function updateModeBadge() {
  const b = $('#modeBadge');
  if (serverMode) {
    b.className = 'badge badge-ok';
    b.textContent = 'Server Node.js (Lưu trực tiếp)';
  } else {
    b.className = 'badge badge-warn';
    b.textContent = 'Chế độ tĩnh (localStorage + Xuất file)';
  }
}

async function fetchAnalytics() {
  if (serverMode && authToken) {
    try {
      const res = await fetch('/api/analytics', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) {
        doLogout();
        return;
      }
      if (res.ok) {
        const data = await res.json();
        analytics = {
          visits: Array.isArray(data.visits) ? data.visits : [],
          clicks: Array.isArray(data.clicks) ? data.clicks : [],
        };
        return;
      }
    } catch { }
  }
  const local = kho('gtAnalytics', { visits: [], clicks: [] });
  analytics = {
    visits: Array.isArray(local.visits) ? local.visits : [],
    clicks: Array.isArray(local.clicks) ? local.clicks : [],
  };
}

async function persistData(opts = { sp: true, nhom: true }) {
  if (serverMode && authToken) {
    try {
      const body = {};
      if (opts.sp) body.sp = SP;
      if (opts.nhom) body.nhom = NHOM;
      const res = await fetch('/api/save-data', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(body),
      });
      if (res.status === 401) {
        doLogout();
        return false;
      }
      if (res.ok) {
        localStorage.removeItem('gtAdminNhom');
        localStorage.removeItem('gtAdminSP');
        return true;
      }
    } catch { }
  }
  if (opts.nhom) ghi('gtAdminNhom', NHOM);
  if (opts.sp) ghi('gtAdminSP', SP);
  return true;
}

function buildShopeeAffiliateLink(rawUrl, affId = DEFAULT_AFF_ID) {
  const cleanAff = String(affId || DEFAULT_AFF_ID).trim() || DEFAULT_AFF_ID;
  const u = String(rawUrl || '').trim();
  if (!u) return '';
  let m = u.match(/\/product\/(\d+)\/(\d+)/) || u.match(/\/opaanlp\/(\d+)\/(\d+)/) || u.match(/-i\.(\d+)\.(\d+)/);
  if (m) {
    const origin = encodeURIComponent(`https://shopee.vn/product/${m[1]}/${m[2]}`);
    return `https://s.shopee.vn/an_redir?origin_link=${origin}&affiliate_id=${encodeURIComponent(cleanAff)}&sub_id=${SUB_ID}`;
  }
  if (u.includes('s.shopee.vn/an_redir')) {
    try {
      const urlObj = new URL(u);
      urlObj.searchParams.set('affiliate_id', cleanAff);
      if (!urlObj.searchParams.get('sub_id')) urlObj.searchParams.set('sub_id', SUB_ID);
      return urlObj.toString();
    } catch { }
  }
  const encoded = encodeURIComponent(u);
  return `https://s.shopee.vn/an_redir?origin_link=${encoded}&affiliate_id=${encodeURIComponent(cleanAff)}&sub_id=${SUB_ID}`;
}

function extractAffId(link) {
  const m = String(link || '').match(/[?&]affiliate_id=([^&]+)/);
  return m ? decodeURIComponent(m[1]) : 'Khác';
}

function downloadTextFile(filename, content) {
  const blob = new Blob([content], { type: 'text/javascript;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}

function buildDuLieuJs() {
  const capNhat = typeof CAP_NHAT !== 'undefined' ? CAP_NHAT : '12/12/2026';
  const soQuet = typeof SO_QUET !== 'undefined' ? SO_QUET : SP.length;
  const nhatKy = typeof NHAT_KY !== 'undefined' ? NHAT_KY : [];
  const lich = typeof LICH !== 'undefined' ? LICH : [];
  return [
    `const CAP_NHAT=${JSON.stringify(capNhat)};`,
    `const SO_QUET=${JSON.stringify(soQuet)};`,
    `const NHAT_KY=${JSON.stringify(nhatKy)};`,
    `const LICH=${JSON.stringify(lich)};`,
    `const SP=${JSON.stringify(SP)};`,
  ].join('\n');
}

function buildNoiDungJs() {
  return [
    `// Nội dung tĩnh của Gian Thờ Gia Tiên: danh mục, cẩm nang, trợ lý, checklist.`,
    `// Mọi câu về phong tục viết theo hướng "nhiều nhà thường làm", không hứa tài lộc, may mắn.`,
    ``,
    `const NHOM = ${JSON.stringify(NHOM, null, 2)};`,
    ``,
    `const NHU_CAU = [`,
    ...NHU_CAU.map(n => `  { id: ${JSON.stringify(n.id)}, ten: ${JSON.stringify(n.ten)}, mo: ${JSON.stringify(n.mo)}, nhom: ${JSON.stringify(n.nhom)}, tu: ${n.tu.toString()} },`),
    `];`,
    ``,
    `const MUC_GIA = ${JSON.stringify(MUC_GIA)};`,
    ``,
    `const TU_DIEN = ${JSON.stringify(TU_DIEN, null, 2)};`,
    ``,
    `const CAM_NANG = ${JSON.stringify(CAM_NANG, null, 2)};`,
    ``,
    `const TRO_LY = ${JSON.stringify(TRO_LY, null, 2)};`,
    ``,
    `const CHECKLIST = ${JSON.stringify(CHECKLIST, null, 2)};`,
    ``,
    `const CACH_CHON = ${JSON.stringify(CACH_CHON, null, 2)};`,
  ].join('\n');
}

// ---------- AUTH ----------
async function handleLogin(e) {
  e.preventDefault();
  const user = $('#loginUser').value.trim();
  const pass = $('#loginPass').value;
  const errEl = $('#loginErr');
  errEl.hidden = true;

  if (serverMode) {
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: user, password: pass }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        errEl.textContent = data.error || 'Sai tên đăng nhập hoặc mật khẩu.';
        errEl.hidden = false;
        return;
      }
      authToken = data.token;
      sessionStorage.setItem('gtAdminToken', authToken);
      sessionStorage.setItem('gtAdminUser', user);
      await enterApp();
      return;
    } catch { }
  }

  if (user === ADMIN_USER && pass === ADMIN_PASS) {
    authToken = 'static-session';
    sessionStorage.setItem('gtAdminToken', authToken);
    sessionStorage.setItem('gtAdminUser', user);
    await enterApp();
  } else {
    errEl.textContent = 'Sai tên đăng nhập hoặc mật khẩu.';
    errEl.hidden = false;
  }
}

function doLogout() {
  sessionStorage.removeItem('gtAdminToken');
  sessionStorage.removeItem('gtAdminUser');
  authToken = '';
  $('#appView').hidden = true;
  $('#loginView').hidden = false;
  $('#loginPass').value = '';
}

async function enterApp() {
  $('#loginView').hidden = true;
  $('#appView').hidden = false;
  $('#userPill').textContent = '👤 ' + (sessionStorage.getItem('gtAdminUser') || ADMIN_USER);
  updateModeBadge();
  await fetchAnalytics();
  renderTab();
}

// ---------- DASHBOARD ----------
function filterByRange(list) {
  if (dashRange === 'all') return list;
  const now = new Date();
  let cutoff = 0;
  if (dashRange === 'today') {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    cutoff = d.getTime();
  } else if (dashRange === '7d') {
    cutoff = now.getTime() - 7 * 864e5;
  } else if (dashRange === '30d') {
    cutoff = now.getTime() - 30 * 864e5;
  }
  return list.filter(x => (x.ts || 0) >= cutoff);
}

function buildDailySeries(visits, clicks, daysCount = 10) {
  const map = new Map();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = daysCount - 1; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 864e5);
    const k = dayKey(d.getTime());
    map.set(k, { key: k, label: `${d.getDate()}/${d.getMonth() + 1}`, visits: 0, clicks: 0 });
  }
  visits.forEach(v => {
    const k = dayKey(v.ts);
    if (map.has(k)) map.get(k).visits++;
  });
  clicks.forEach(c => {
    const k = dayKey(c.ts);
    if (map.has(k)) map.get(k).clicks++;
  });
  return [...map.values()];
}

function renderChartSvg(series) {
  const w = 640, h = 210, padL = 36, padB = 28, padT = 16, padR = 12;
  const plotW = w - padL - padR, plotH = h - padT - padB;
  const maxVal = Math.max(4, ...series.flatMap(d => [d.visits, d.clicks]));
  const step = plotW / series.length;
  const barW = Math.max(8, Math.min(18, step * 0.32));

  const gridLines = [0, 0.25, 0.5, 0.75, 1].map(r => {
    const y = padT + plotH * (1 - r);
    const val = Math.round(maxVal * r);
    return `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#E7E5E4" stroke-dasharray="3 3"/>
      <text x="${padL - 6}" y="${y + 4}" text-anchor="end" font-size="10" fill="#78716C">${val}</text>`;
  }).join('');

  const bars = series.map((d, idx) => {
    const cx = padL + step * idx + step / 2;
    const vh = (d.visits / maxVal) * plotH;
    const ch = (d.clicks / maxVal) * plotH;
    return `<rect x="${cx - barW - 1.5}" y="${padT + plotH - vh}" width="${barW}" height="${vh}" rx="3" fill="#2563EB"><title>${d.label}: ${d.visits} truy cập</title></rect>
      <rect x="${cx + 1.5}" y="${padT + plotH - ch}" width="${barW}" height="${ch}" rx="3" fill="#EE4D2D"><title>${d.label}: ${d.clicks} click Shopee</title></rect>
      <text x="${cx}" y="${h - 8}" text-anchor="middle" font-size="10.5" fill="#78716C">${d.label}</text>`;
  }).join('');

  return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;min-width:480px;height:auto;display:block">${gridLines}${bars}</svg>`;
}

function renderDashboard() {
  const visits = filterByRange(analytics.visits);
  const clicks = filterByRange(analytics.clicks);
  const todayKey = dayKey(Date.now());
  const visitsToday = analytics.visits.filter(v => dayKey(v.ts) === todayKey).length;
  const clicksToday = analytics.clicks.filter(c => dayKey(c.ts) === todayKey).length;
  const ctr = visits.length ? ((clicks.length / visits.length) * 100).toFixed(1) : '0.0';

  const series = buildDailySeries(analytics.visits, analytics.clicks, 10);

  // Top sản phẩm click nhiều
  const prodCount = new Map();
  clicks.forEach(c => {
    const k = c.id || c.name;
    const prev = prodCount.get(k) || { id: c.id, name: c.name, category: c.category, count: 0 };
    prev.count++;
    prodCount.set(k, prev);
  });
  const topProds = [...prodCount.values()].sort((a, b) => b.count - a.count).slice(0, 8);

  // Lọc bảng Click Shopee
  const qClick = clickSearch.trim().toLowerCase();
  const filteredClicks = [...clicks].reverse().filter(c => {
    if (clickCat && c.nhom !== clickCat) return false;
    if (qClick && !(String(c.name || '').toLowerCase().includes(qClick) || String(c.id || '').includes(qClick))) return false;
    return true;
  });
  const clickPageSize = 15;
  const clickTotalPages = Math.max(1, Math.ceil(filteredClicks.length / clickPageSize));
  if (clickPage > clickTotalPages) clickPage = clickTotalPages;
  const clickSlice = filteredClicks.slice((clickPage - 1) * clickPageSize, clickPage * clickPageSize);

  // Lọc bảng Lịch sử truy cập
  const qVisit = visitSearch.trim().toLowerCase();
  const filteredVisits = [...visits].reverse().filter(v => {
    if (qVisit && !(String(v.path || '').toLowerCase().includes(qVisit) || String(v.title || '').toLowerCase().includes(qVisit))) return false;
    return true;
  });
  const visitPageSize = 15;
  const visitTotalPages = Math.max(1, Math.ceil(filteredVisits.length / visitPageSize));
  if (visitPage > visitTotalPages) visitPage = visitTotalPages;
  const visitSlice = filteredVisits.slice((visitPage - 1) * visitPageSize, visitPage * visitPageSize);

  const nhomOpts = NHOM.map(n => `<option value="${E(n.id)}" ${clickCat === n.id ? 'selected' : ''}>${E(n.ten)}</option>`).join('');

  return `
    <div class="toolbar">
      <div class="toolbar-g">
        <select id="dashRange" class="input-sm">
          <option value="today" ${dashRange === 'today' ? 'selected' : ''}>Hôm nay</option>
          <option value="7d" ${dashRange === '7d' ? 'selected' : ''}>7 ngày qua</option>
          <option value="30d" ${dashRange === '30d' ? 'selected' : ''}>30 ngày qua</option>
          <option value="all" ${dashRange === 'all' ? 'selected' : ''}>Tất cả thời gian</option>
        </select>
        <button type="button" id="refreshDash" class="btn btn-outline btn-sm">↻ Làm mới</button>
      </div>
      <div class="toolbar-g">
        <button type="button" id="exportClicksCsv" class="btn btn-outline btn-sm">⬇ Xuất CSV Click Shopee</button>
        <button type="button" id="clearAnalytics" class="btn btn-danger btn-sm">🗑 Xóa lịch sử</button>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="kpi">
        <div class="lbl">Lượt truy cập</div>
        <div class="val">${so(visits.length)}</div>
        <div class="sub">Hôm nay: <b>+${so(visitsToday)}</b></div>
      </div>
      <div class="kpi">
        <div class="lbl">Click link Shopee</div>
        <div class="val" style="color:var(--brand)">${so(clicks.length)}</div>
        <div class="sub">Hôm nay: <b>+${so(clicksToday)}</b></div>
      </div>
      <div class="kpi">
        <div class="lbl">Tỉ lệ chuyển đổi (CTR)</div>
        <div class="val">${ctr}%</div>
        <div class="sub">Click / lượt xem trang</div>
      </div>
      <div class="kpi">
        <div class="lbl">Danh mục &amp; Hàng hóa</div>
        <div class="val">${so(SP.length)}</div>
        <div class="sub">${NHOM.length} danh mục đang hoạt động</div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-hd">
          <div><h3>Biểu đồ 10 ngày gần nhất</h3><p>So sánh lượt truy cập trang và lượt click mua hàng Shopee</p></div>
        </div>
        <div class="card-bd">
          <div class="chart-legend">
            <span><i class="dot" style="background:#2563EB"></i>Lượt truy cập</span>
            <span><i class="dot" style="background:#EE4D2D"></i>Click link Shopee</span>
          </div>
          <div class="chart-wrap">${renderChartSvg(series)}</div>
        </div>
      </div>

      <div class="card">
        <div class="card-hd">
          <div><h3>Top sản phẩm được click Shopee</h3><p>Xếp theo số lần khách bấm "Mua trên Shopee"</p></div>
        </div>
        <div class="table-wrap">
          ${topProds.length ? `<table>
            <thead><tr><th>Sản phẩm</th><th>Danh mục</th><th>Click</th></tr></thead>
            <tbody>${topProds.map(p => `<tr><td><b>${E(p.name)}</b><br><small style="color:var(--muted)">ID: ${E(p.id)}</small></td><td>${E(p.category)}</td><td><span class="badge badge-brand">${so(p.count)}</span></td></tr>`).join('')}</tbody>
          </table>` : '<div class="empty">Chưa có dữ liệu click Shopee trong khoảng thời gian này.</div>'}
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-hd">
        <div><h3>Lịch sử Click Link Liên Kết Shopee (${so(filteredClicks.length)})</h3><p>Ghi nhận mỗi khi người dùng bấm nút Mua trên Shopee</p></div>
        <div class="toolbar-g">
          <input id="clickSearch" class="input-sm" type="search" value="${E(clickSearch)}" placeholder="Tìm tên hoặc ID sản phẩm...">
          <select id="clickCat" class="input-sm"><option value="">Tất cả danh mục</option>${nhomOpts}</select>
        </div>
      </div>
      <div class="table-wrap">
        ${clickSlice.length ? `<table>
          <thead><tr><th>Thời gian</th><th>Sản phẩm</th><th>Danh mục</th><th>Giá</th><th>Vị trí</th><th>Thiết bị</th><th>Link Affiliate</th></tr></thead>
          <tbody>${clickSlice.map(c => `<tr>
            <td style="white-space:nowrap">${fmtTime(c.ts)}</td>
            <td><b>${E(c.name)}</b><br><small style="color:var(--muted)">ID: ${E(c.id)}</small></td>
            <td>${E(c.category || '-')}</td>
            <td>${c.price ? VND(c.price) : '-'}</td>
            <td><span class="badge badge-blue">${E(c.source || 'card')}</span></td>
            <td>${E(c.device || '-')}</td>
            <td><a class="btn btn-outline btn-sm" href="${E(c.link)}" target="_blank" rel="noopener">Mở link ↗</a></td>
          </tr>`).join('')}</tbody>
        </table>` : '<div class="empty">Chưa có lịch sử click link Shopee. Hãy thử mở trang bán hàng và bấm "Mua trên Shopee".</div>'}
      </div>
      <div class="pager">
        <span>Trang ${clickPage} / ${clickTotalPages}</span>
        <div class="toolbar-g">
          <button type="button" class="btn btn-outline btn-sm" data-cpage="${clickPage - 1}" ${clickPage <= 1 ? 'disabled' : ''}>← Trước</button>
          <button type="button" class="btn btn-outline btn-sm" data-cpage="${clickPage + 1}" ${clickPage >= clickTotalPages ? 'disabled' : ''}>Sau →</button>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-hd">
        <div><h3>Lịch sử Truy Cập Website (${so(filteredVisits.length)})</h3><p>Theo dõi các trang và danh mục khách hàng đã xem</p></div>
        <div class="toolbar-g">
          <input id="visitSearch" class="input-sm" type="search" value="${E(visitSearch)}" placeholder="Tìm đường dẫn hoặc tiêu đề...">
        </div>
      </div>
      <div class="table-wrap">
        ${visitSlice.length ? `<table>
          <thead><tr><th>Thời gian</th><th>Đường dẫn</th><th>Tiêu đề trang</th><th>Thiết bị</th><th>Nguồn (Referrer)</th></tr></thead>
          <tbody>${visitSlice.map(v => `<tr>
            <td style="white-space:nowrap">${fmtTime(v.ts)}</td>
            <td><code>${E(v.path || '#/')}</code></td>
            <td>${E(v.title || '-')}</td>
            <td>${E(v.device || '-')}</td>
            <td style="max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${E(v.ref || 'Trực tiếp')}</td>
          </tr>`).join('')}</tbody>
        </table>` : '<div class="empty">Chưa có lịch sử truy cập nào được ghi nhận.</div>'}
      </div>
      <div class="pager">
        <span>Trang ${visitPage} / ${visitTotalPages}</span>
        <div class="toolbar-g">
          <button type="button" class="btn btn-outline btn-sm" data-vpage="${visitPage - 1}" ${visitPage <= 1 ? 'disabled' : ''}>← Trước</button>
          <button type="button" class="btn btn-outline btn-sm" data-vpage="${visitPage + 1}" ${visitPage >= visitTotalPages ? 'disabled' : ''}>Sau →</button>
        </div>
      </div>
    </div>
  `;
}

// ---------- CATEGORIES ----------
function renderCategories() {
  const counts = {};
  SP.forEach(s => { counts[s.nhom] = (counts[s.nhom] || 0) + 1; });

  return `
    <div class="toolbar">
      <div class="toolbar-g">
        <span style="color:var(--muted)">Tổng cộng <b>${NHOM.length}</b> danh mục hàng hóa</span>
      </div>
      <button type="button" id="addCatBtn" class="btn btn-primary">+ Thêm danh mục</button>
    </div>

    <div class="card">
      <div class="table-wrap">
        <table>
          <thead><tr><th>Thứ tự</th><th>Icon</th><th>Mã (slug)</th><th>Tên danh mục</th><th>Mô tả</th><th>Số SP</th><th>Thao tác</th></tr></thead>
          <tbody>${NHOM.map((n, idx) => `<tr>
            <td style="white-space:nowrap">
              <button type="button" class="btn btn-outline btn-sm" data-cat-move="-1" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''}>↑</button>
              <button type="button" class="btn btn-outline btn-sm" data-cat-move="1" data-idx="${idx}" ${idx === NHOM.length - 1 ? 'disabled' : ''}>↓</button>
            </td>
            <td style="font-size:20px">${E(n.icon || '📦')}</td>
            <td><code>${E(n.id)}</code></td>
            <td><b>${E(n.ten)}</b>${n.ngan ? `<br><small style="color:var(--muted)">Ngắn: ${E(n.ngan)}</small>` : ''}</td>
            <td style="max-width:300px">${E(n.mo || '')}</td>
            <td><span class="badge badge-blue">${so(counts[n.id] || 0)}</span></td>
            <td class="actions">
              <button type="button" class="btn btn-outline btn-sm" data-cat-edit="${E(n.id)}">Sửa</button>
              <button type="button" class="btn btn-danger btn-sm" data-cat-del="${E(n.id)}">Xóa</button>
            </td>
          </tr>`).join('')}</tbody>
        </table>
      </div>
    </div>
  `;
}

// ---------- PRODUCTS ----------
function renderProducts() {
  const q = prodSearch.trim().toLowerCase();
  const nhMap = Object.fromEntries(NHOM.map(n => [n.id, n.ten]));
  let list = SP.filter(s => {
    if (prodCat && s.nhom !== prodCat) return false;
    if (prodMall && !s.mall) return false;
    if (q && !(
      String(s.ten || '').toLowerCase().includes(q) ||
      String(s.tg || '').toLowerCase().includes(q) ||
      String(s.id || '').includes(q) ||
      String(s.shop || '').toLowerCase().includes(q)
    )) return false;
    return true;
  });

  const sorters = {
    diem: (a, b) => (b.diem || 0) - (a.diem || 0),
    giaAsc: (a, b) => (a.gia || 0) - (b.gia || 0),
    giaDesc: (a, b) => (b.gia || 0) - (a.gia || 0),
    ban: (a, b) => (b.ban || 0) - (a.ban || 0),
    moi: (a, b) => SP.indexOf(b) - SP.indexOf(a),
  };
  list = [...list].sort(sorters[prodSort] || sorters.diem);

  const pageSize = 20;
  const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
  if (prodPage > totalPages) prodPage = totalPages;
  const slice = list.slice((prodPage - 1) * pageSize, prodPage * pageSize);

  const catOpts = NHOM.map(n => `<option value="${E(n.id)}" ${prodCat === n.id ? 'selected' : ''}>${E(n.ten)}</option>`).join('');

  return `
    <div class="toolbar">
      <div class="toolbar-g">
        <input id="prodSearch" class="input-sm" type="search" value="${E(prodSearch)}" placeholder="Tìm tên, ID, tên shop...">
        <select id="prodCat" class="input-sm"><option value="">Tất cả danh mục</option>${catOpts}</select>
        <select id="prodSort" class="input-sm">
          <option value="diem" ${prodSort === 'diem' ? 'selected' : ''}>Điểm cao nhất</option>
          <option value="ban" ${prodSort === 'ban' ? 'selected' : ''}>Bán chạy</option>
          <option value="giaAsc" ${prodSort === 'giaAsc' ? 'selected' : ''}>Giá tăng dần</option>
          <option value="giaDesc" ${prodSort === 'giaDesc' ? 'selected' : ''}>Giá giảm dần</option>
          <option value="moi" ${prodSort === 'moi' ? 'selected' : ''}>Mới thêm</option>
        </select>
        <label style="display:inline-flex;align-items:center;gap:6px;font-size:13px">
          <input id="prodMall" type="checkbox" ${prodMall ? 'checked' : ''}> Shopee Mall
        </label>
      </div>
      <button type="button" id="addProdBtn" class="btn btn-primary">+ Thêm sản phẩm</button>
    </div>

    <div class="card">
      <div class="card-hd">
        <div><h3>Danh sách hàng hóa (${so(list.length)} / ${so(SP.length)})</h3></div>
      </div>
      <div class="table-wrap">
        ${slice.length ? `<table>
          <thead><tr><th>Sản phẩm</th><th>Danh mục</th><th>Giá</th><th>Đánh giá / Điểm</th><th>Affiliate ID</th><th>Thao tác</th></tr></thead>
          <tbody>${slice.map(s => {
            const aff = extractAffId(s.link);
            return `<tr>
              <td>
                <div class="prod-cell">
                  <img class="thumb" src="${E(s.anh)}" alt="" onerror="this.src='anh/bia.webp'">
                  <div>
                    <b>${E(s.tg || s.ten)}</b>
                    <small>ID: ${E(s.id)} · ${E(s.shop || '-')}${s.mall ? ' · Mall' : ''}</small>
                  </div>
                </div>
              </td>
              <td>${E(nhMap[s.nhom] || s.nhom)}</td>
              <td style="white-space:nowrap"><b>${VND(s.gia)}</b>${s.giam ? ` <span class="badge badge-brand">-${s.giam}%</span>` : ''}</td>
              <td style="white-space:nowrap">★ ${Number(s.sao || 5).toFixed(1)} (${so(s.dg)})<br><small style="color:var(--muted)">Điểm: <b>${s.diem || 0}</b>/100</small></td>
              <td><a href="${E(s.link)}" target="_blank" rel="noopener" class="badge ${aff === DEFAULT_AFF_ID ? 'badge-ok' : 'badge-warn'}">${E(aff)} ↗</a></td>
              <td class="actions">
                <button type="button" class="btn btn-outline btn-sm" data-prod-edit="${E(s.id)}">Sửa</button>
                <button type="button" class="btn btn-danger btn-sm" data-prod-del="${E(s.id)}">Xóa</button>
              </td>
            </tr>`;
          }).join('')}</tbody>
        </table>` : '<div class="empty">Không tìm thấy sản phẩm phù hợp.</div>'}
      </div>
      <div class="pager">
        <span>Trang ${prodPage} / ${totalPages}</span>
        <div class="toolbar-g">
          <button type="button" class="btn btn-outline btn-sm" data-ppage="${prodPage - 1}" ${prodPage <= 1 ? 'disabled' : ''}>← Trước</button>
          <button type="button" class="btn btn-outline btn-sm" data-ppage="${prodPage + 1}" ${prodPage >= totalPages ? 'disabled' : ''}>Sau →</button>
        </div>
      </div>
    </div>
  `;
}

// ---------- SETTINGS ----------
function renderSettings() {
  return `
    <div class="settings-grid">
      <div class="card">
        <div class="card-hd"><div><h3>Cấu hình Shopee Affiliate ID</h3><p>Đổi đồng loạt ID tiếp thị liên kết cho toàn bộ ${so(SP.length)} sản phẩm</p></div></div>
        <div class="card-bd">
          <div class="field">
            <label for="bulkAffId">Shopee Affiliate ID</label>
            <input id="bulkAffId" type="text" value="${DEFAULT_AFF_ID}" placeholder="Nhập ID affiliate (VD: 17304110502)">
          </div>
          <button type="button" id="applyBulkAff" class="btn btn-primary">Áp dụng cho toàn bộ sản phẩm</button>
        </div>
      </div>

      <div class="card">
        <div class="card-hd"><div><h3>Lưu trữ &amp; Xuất tệp dữ liệu</h3><p>Đồng bộ thay đổi ra tệp tĩnh để deploy hoặc lưu trực tiếp lên server</p></div></div>
        <div class="card-bd" style="display:flex;flex-direction:column;gap:10px">
          <div class="note-box">
            ${serverMode
              ? 'Đang chạy <b>Node.js Server</b>: mọi thao tác thêm/sửa/xóa đã được tự động lưu vào <code>noi-dung.js</code> và <code>du-lieu.js</code> trên ổ đĩa.'
              : 'Đang chạy <b>Chế độ tĩnh</b>: thay đổi được lưu tạm trong trình duyệt (<code>localStorage</code>). Để cập nhật vĩnh viễn cho mọi khách truy cập, hãy tải 2 tệp dưới đây và ghi đè vào thư mục gốc.'}
          </div>
          <div class="toolbar-g">
            <button type="button" id="dlDuLieu" class="btn btn-outline">⬇ Tải du-lieu.js</button>
            <button type="button" id="dlNoiDung" class="btn btn-outline">⬇ Tải noi-dung.js</button>
            <button type="button" id="resetOverrides" class="btn btn-danger">↺ Khôi phục bản gốc</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderTab() {
  const titles = {
    dashboard: 'Tổng quan & Thống kê',
    categories: 'Quản lý danh mục hàng hóa',
    products: 'Quản lý sản phẩm & Link Shopee',
    settings: 'Cấu hình & Xuất dữ liệu',
  };
  $('#pageTitle').textContent = titles[activeTab] || 'Quản trị';
  $$('.sb-btn[data-nav]').forEach(b => b.classList.toggle('on', b.dataset.nav === activeTab));

  const root = $('#tabContent');
  if (activeTab === 'dashboard') root.innerHTML = renderDashboard();
  else if (activeTab === 'categories') root.innerHTML = renderCategories();
  else if (activeTab === 'products') root.innerHTML = renderProducts();
  else if (activeTab === 'settings') root.innerHTML = renderSettings();
}

// ---------- MODALS ----------
function openModal(title, bodyHtml, footHtml) {
  $('#modalTitle').textContent = title;
  $('#modalBody').innerHTML = bodyHtml;
  $('#modalFoot').innerHTML = footHtml;
  $('#modalBackdrop').hidden = false;
}
function closeModal() {
  $('#modalBackdrop').hidden = true;
}

function openCatModal(catId = null) {
  const isEdit = !!catId;
  const cat = isEdit ? NHOM.find(n => n.id === catId) : { id: '', ten: '', ngan: '', icon: '🪔', mo: '', kw: [] };
  if (!cat) return;

  openModal(
    isEdit ? `Sửa danh mục: ${cat.ten}` : 'Thêm danh mục mới',
    `<form id="catForm" class="form-grid">
      <div class="field"><label>Mã danh mục (slug, không dấu)</label><input name="id" required value="${E(cat.id)}" ${isEdit ? 'readonly style="background:#f5f5f4"' : ''} placeholder="vd: do-tho-dong"></div>
      <div class="field"><label>Biểu tượng (Emoji)</label><input name="icon" value="${E(cat.icon || '🪔')}" placeholder="🪔"></div>
      <div class="field"><label>Tên đầy đủ</label><input name="ten" required value="${E(cat.ten)}" placeholder="vd: Đồ thờ bằng đồng"></div>
      <div class="field"><label>Tên ngắn (trên menu)</label><input name="ngan" value="${E(cat.ngan || '')}" placeholder="vd: Đồ đồng"></div>
      <div class="field span-2"><label>Mô tả ngắn</label><input name="mo" value="${E(cat.mo || '')}" placeholder="Mô tả hiển thị đầu trang danh mục"></div>
      <div class="field span-2"><label>Từ khóa (phân cách bởi dấu phẩy)</label><input name="kw" value="${E((cat.kw || []).join(', '))}" placeholder="đồ thờ đồng, đỉnh đồng, hạc thờ"></div>
    </form>`,
    `<button type="button" class="btn btn-outline" id="modalCancel">Hủy</button>
     <button type="submit" form="catForm" class="btn btn-primary">${isEdit ? 'Lưu thay đổi' : 'Thêm danh mục'}</button>`
  );

  $('#catForm').onsubmit = async ev => {
    ev.preventDefault();
    const fd = new FormData(ev.target);
    const id = String(fd.get('id')).trim().toLowerCase().replace(/[^a-z0-9-]/g, '-');
    const ten = String(fd.get('ten')).trim();
    if (!id || !ten) return;
    if (!isEdit && NHOM.some(n => n.id === id)) {
      toast('Mã danh mục đã tồn tại!');
      return;
    }
    const obj = {
      id,
      ten,
      icon: String(fd.get('icon')).trim() || '📦',
      mo: String(fd.get('mo')).trim(),
      kw: String(fd.get('kw')).split(',').map(x => x.trim()).filter(Boolean),
    };
    const ngan = String(fd.get('ngan')).trim();
    if (ngan) obj.ngan = ngan;

    if (isEdit) {
      const idx = NHOM.findIndex(n => n.id === catId);
      if (idx >= 0) NHOM[idx] = obj;
    } else {
      NHOM.push(obj);
    }
    await persistData({ nhom: true, sp: false });
    closeModal();
    renderTab();
    toast(isEdit ? 'Đã cập nhật danh mục' : 'Đã thêm danh mục mới');
  };
}

function openProdModal(prodId = null) {
  const isEdit = !!prodId;
  const p = isEdit ? SP.find(s => s.id === prodId) : {
    id: String(Date.now()),
    ten: '',
    tg: '',
    anh: '',
    anhs: [],
    gia: 100000,
    giaMax: 100000,
    giam: 0,
    ban: 100,
    daban: 500,
    sao: 4.9,
    dg: 50,
    dgAnh: 15,
    mall: false,
    shop: '',
    noi: '',
    pl: '',
    nhom: NHOM[0]?.id || 'nhang',
    d: { sao: 27, dg: 12, anh: 12, ban: 10, shop: 14 },
    diem: 75,
    uu: ['Đánh giá tốt từ người mua'],
    nh: [],
    giai: [],
    link: '',
    nb: -1,
  };
  if (!p) return;

  const catOpts = NHOM.map(n => `<option value="${E(n.id)}" ${p.nhom === n.id ? 'selected' : ''}>${E(n.ten)}</option>`).join('');

  openModal(
    isEdit ? `Sửa sản phẩm: ${p.tg || p.ten}` : 'Thêm sản phẩm mới',
    `<form id="prodForm" class="form-grid">
      <div class="field"><label>ID Sản phẩm</label><input name="id" required value="${E(p.id)}" ${isEdit ? 'readonly style="background:#f5f5f4"' : ''}></div>
      <div class="field"><label>Danh mục</label><select name="nhom">${catOpts}</select></div>
      <div class="field span-2"><label>Tên hiển thị ngắn gọn</label><input name="tg" required value="${E(p.tg)}" placeholder="vd: Nhang trầm hương sạch hộp 100 nén"></div>
      <div class="field span-2"><label>Tên đầy đủ trên Shopee</label><input name="ten" required value="${E(p.ten)}" placeholder="Tên sản phẩm đầy đủ"></div>
      <div class="field span-2"><label>URL Ảnh sản phẩm</label><input name="anh" required value="${E(p.anh)}" placeholder="https://down-vn.img.susercontent.com/file/..."></div>
      <div class="field"><label>Giá thấp nhất (VNĐ)</label><input name="gia" type="number" min="0" required value="${Number(p.gia) || 0}"></div>
      <div class="field"><label>Giá cao nhất (VNĐ)</label><input name="giaMax" type="number" min="0" value="${Number(p.giaMax || p.gia) || 0}"></div>
      <div class="field"><label>Giảm giá (%)</label><input name="giam" type="number" min="0" max="99" value="${Number(p.giam) || 0}"></div>
      <div class="field"><label>Điểm Gia Tiên (0-100)</label><input name="diem" type="number" min="0" max="100" value="${Number(p.diem) || 75}"></div>
      <div class="field"><label>Số sao (1-5)</label><input name="sao" type="number" step="0.1" min="1" max="5" value="${Number(p.sao) || 4.9}"></div>
      <div class="field"><label>Số đánh giá</label><input name="dg" type="number" min="0" value="${Number(p.dg) || 0}"></div>
      <div class="field"><label>Bán / tháng</label><input name="ban" type="number" min="0" value="${Number(p.ban) || 0}"></div>
      <div class="field"><label>Tên Shop</label><input name="shop" value="${E(p.shop || '')}" placeholder="Tên shop trên Shopee"></div>
      <div class="field span-2">
        <label>Link Shopee Affiliate (hoặc dán link Shopee gốc rồi bấm Tạo link)</label>
        <div class="aff-row">
          <input id="prodLinkInput" name="link" required value="${E(p.link)}" placeholder="https://shopee.vn/product/... hoặc https://s.shopee.vn/an_redir?...">
          <button type="button" id="genAffBtn" class="btn btn-outline btn-sm">Tạo link Affiliate</button>
        </div>
      </div>
      <div class="field span-2">
        <label style="display:inline-flex;align-items:center;gap:6px"><input name="mall" type="checkbox" ${p.mall ? 'checked' : ''}> Là Shopee Mall</label>
      </div>
    </form>`,
    `<button type="button" class="btn btn-outline" id="modalCancel">Hủy</button>
     <button type="submit" form="prodForm" class="btn btn-primary">${isEdit ? 'Lưu sản phẩm' : 'Thêm sản phẩm'}</button>`
  );

  $('#genAffBtn').onclick = () => {
    const inp = $('#prodLinkInput');
    if (!inp.value.trim()) {
      toast('Vui lòng dán link Shopee gốc trước');
      return;
    }
    inp.value = buildShopeeAffiliateLink(inp.value, DEFAULT_AFF_ID);
    toast(`Đã tạo link Affiliate ID ${DEFAULT_AFF_ID}`);
  };

  $('#prodForm').onsubmit = async ev => {
    ev.preventDefault();
    const fd = new FormData(ev.target);
    const id = String(fd.get('id')).trim();
    if (!id) return;
    if (!isEdit && SP.some(s => s.id === id)) {
      toast('ID sản phẩm đã tồn tại!');
      return;
    }
    const gia = Number(fd.get('gia')) || 0;
    const giaMax = Math.max(gia, Number(fd.get('giaMax')) || gia);
    const rawLink = String(fd.get('link')).trim();
    const link = rawLink.includes('affiliate_id=') ? rawLink : buildShopeeAffiliateLink(rawLink, DEFAULT_AFF_ID);

    const updated = {
      ...p,
      id,
      nhom: String(fd.get('nhom')),
      tg: String(fd.get('tg')).trim(),
      ten: String(fd.get('ten')).trim(),
      anh: String(fd.get('anh')).trim(),
      anhs: p.anhs?.length ? p.anhs : [String(fd.get('anh')).trim()],
      gia,
      giaMax,
      giam: Number(fd.get('giam')) || 0,
      diem: Math.min(100, Math.max(0, Number(fd.get('diem')) || 0)),
      sao: Math.min(5, Math.max(1, Number(fd.get('sao')) || 5)),
      dg: Number(fd.get('dg')) || 0,
      ban: Number(fd.get('ban')) || 0,
      shop: String(fd.get('shop')).trim(),
      mall: fd.get('mall') === 'on',
      link,
    };

    if (isEdit) {
      const idx = SP.findIndex(s => s.id === prodId);
      if (idx >= 0) SP[idx] = updated;
    } else {
      SP.unshift(updated);
    }
    await persistData({ sp: true, nhom: false });
    closeModal();
    renderTab();
    toast(isEdit ? 'Đã lưu sản phẩm' : 'Đã thêm sản phẩm mới');
  };
}

// ---------- EVENTS ----------
document.addEventListener('click', async e => {
  const nav = e.target.closest('[data-nav]');
  if (nav) {
    activeTab = nav.dataset.nav;
    $('#sidebar').classList.remove('open');
    if (activeTab === 'dashboard') await fetchAnalytics();
    renderTab();
    return;
  }

  if (e.target.id === 'menuBtn') {
    $('#sidebar').classList.toggle('open');
    return;
  }
  if (e.target.id === 'togglePw') {
    const inp = $('#loginPass');
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    e.target.textContent = show ? 'Ẩn' : 'Hiện';
    return;
  }
  if (e.target.id === 'logoutBtn') {
    doLogout();
    return;
  }
  if (e.target.id === 'modalClose' || e.target.id === 'modalCancel' || e.target.id === 'modalBackdrop') {
    closeModal();
    return;
  }

  if (e.target.id === 'refreshDash') {
    await fetchAnalytics();
    renderTab();
    toast('Đã cập nhật dữ liệu thống kê');
    return;
  }
  if (e.target.id === 'clearAnalytics') {
    if (!confirm('Xóa toàn bộ lịch sử truy cập và lịch sử click Shopee?')) return;
    if (serverMode && authToken) {
      await fetch('/api/analytics', { method: 'DELETE', headers: { Authorization: `Bearer ${authToken}` } }).catch(() => { });
    }
    localStorage.removeItem('gtAnalytics');
    analytics = { visits: [], clicks: [] };
    renderTab();
    toast('Đã xóa lịch sử thống kê');
    return;
  }
  if (e.target.id === 'exportClicksCsv') {
    const rows = [['Thoi gian', 'ID San pham', 'Ten san pham', 'Danh muc', 'Gia', 'Vi tri', 'Thiet bi', 'Link Shopee']];
    filterByRange(analytics.clicks).forEach(c => {
      rows.push([fmtTime(c.ts), c.id, c.name, c.category, c.price || 0, c.source || '', c.device || '', c.link || '']);
    });
    const csv = '\uFEFF' + rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `shopee-clicks-${dayKey(Date.now())}.csv`;
    a.click();
    return;
  }

  const cp = e.target.closest('[data-cpage]');
  if (cp && !cp.disabled) { clickPage = Number(cp.dataset.cpage); renderTab(); return; }
  const vp = e.target.closest('[data-vpage]');
  if (vp && !vp.disabled) { visitPage = Number(vp.dataset.vpage); renderTab(); return; }
  const pp = e.target.closest('[data-ppage]');
  if (pp && !pp.disabled) { prodPage = Number(pp.dataset.ppage); renderTab(); return; }

  // Category actions
  if (e.target.id === 'addCatBtn') { openCatModal(null); return; }
  const catEdit = e.target.closest('[data-cat-edit]');
  if (catEdit) { openCatModal(catEdit.dataset.catEdit); return; }
  const catDel = e.target.closest('[data-cat-del]');
  if (catDel) {
    const id = catDel.dataset.catDel;
    const count = SP.filter(s => s.nhom === id).length;
    if (count > 0 && !confirm(`Danh mục "${id}" đang có ${count} sản phẩm. Bạn vẫn muốn xóa danh mục này?`)) return;
    if (count === 0 && !confirm(`Xóa danh mục "${id}"?`)) return;
    const idx = NHOM.findIndex(n => n.id === id);
    if (idx >= 0) NHOM.splice(idx, 1);
    await persistData({ nhom: true, sp: false });
    renderTab();
    toast('Đã xóa danh mục');
    return;
  }
  const catMove = e.target.closest('[data-cat-move]');
  if (catMove && !catMove.disabled) {
    const idx = Number(catMove.dataset.idx);
    const dir = Number(catMove.dataset.catMove);
    const next = idx + dir;
    if (next >= 0 && next < NHOM.length) {
      [NHOM[idx], NHOM[next]] = [NHOM[next], NHOM[idx]];
      await persistData({ nhom: true, sp: false });
      renderTab();
    }
    return;
  }

  // Product actions
  if (e.target.id === 'addProdBtn') { openProdModal(null); return; }
  const prodEdit = e.target.closest('[data-prod-edit]');
  if (prodEdit) { openProdModal(prodEdit.dataset.prodEdit); return; }
  const prodDel = e.target.closest('[data-prod-del]');
  if (prodDel) {
    const id = prodDel.dataset.prodDel;
    if (!confirm(`Xóa sản phẩm ID ${id}?`)) return;
    const idx = SP.findIndex(s => s.id === id);
    if (idx >= 0) SP.splice(idx, 1);
    await persistData({ sp: true, nhom: false });
    renderTab();
    toast('Đã xóa sản phẩm');
    return;
  }

  // Settings actions
  if (e.target.id === 'applyBulkAff') {
    const newId = $('#bulkAffId').value.trim();
    if (!/^\d+$/.test(newId)) {
      toast('Affiliate ID phải là chuỗi số hợp lệ');
      return;
    }
    if (!confirm(`Đổi Affiliate ID của toàn bộ ${SP.length} sản phẩm sang "${newId}"?`)) return;
    SP.forEach(s => { s.link = buildShopeeAffiliateLink(s.link, newId); });
    await persistData({ sp: true, nhom: false });
    toast(`Đã cập nhật Affiliate ID "${newId}" cho ${SP.length} sản phẩm`);
    return;
  }
  if (e.target.id === 'dlDuLieu') { downloadTextFile('du-lieu.js', buildDuLieuJs()); toast('Đã tải du-lieu.js'); return; }
  if (e.target.id === 'dlNoiDung') { downloadTextFile('noi-dung.js', buildNoiDungJs()); toast('Đã tải noi-dung.js'); return; }
  if (e.target.id === 'resetOverrides') {
    if (!confirm('Xóa các chỉnh sửa tạm trong trình duyệt và tải lại dữ liệu gốc từ tệp?')) return;
    localStorage.removeItem('gtAdminNhom');
    localStorage.removeItem('gtAdminSP');
    location.reload();
  }
});

document.addEventListener('change', e => {
  const id = e.target.id;
  if (id === 'dashRange') { dashRange = e.target.value; clickPage = 1; visitPage = 1; renderTab(); }
  else if (id === 'clickCat') { clickCat = e.target.value; clickPage = 1; renderTab(); }
  else if (id === 'prodCat') { prodCat = e.target.value; prodPage = 1; renderTab(); }
  else if (id === 'prodSort') { prodSort = e.target.value; prodPage = 1; renderTab(); }
  else if (id === 'prodMall') { prodMall = e.target.checked; prodPage = 1; renderTab(); }
});

document.addEventListener('input', e => {
  const id = e.target.id;
  if (id === 'clickSearch') { clickSearch = e.target.value; clickPage = 1; renderTab(); $('#clickSearch')?.focus(); }
  else if (id === 'visitSearch') { visitSearch = e.target.value; visitPage = 1; renderTab(); $('#visitSearch')?.focus(); }
  else if (id === 'prodSearch') { prodSearch = e.target.value; prodPage = 1; renderTab(); $('#prodSearch')?.focus(); }
});

$('#loginForm').addEventListener('submit', handleLogin);

(async function init() {
  await detectServer();
  loadLocalDataOverrides();
  if (authToken) {
    if (serverMode && authToken === 'static-session') {
      doLogout();
    } else {
      await enterApp();
    }
  }
})();
