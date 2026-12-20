import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(ROOT, 'data');
const ANALYTICS_FILE = path.join(DATA_DIR, 'analytics.json');
const PORT = Number(process.env.PORT || 3000);

const ADMIN_USER = 'huytoan85';
const ADMIN_PASS = 'Duyanh1401$';
const tokens = new Set();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 15 * 1024 * 1024) throw new Error('Payload too large');
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

async function readAnalytics() {
  try {
    const raw = await fs.readFile(ANALYTICS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      visits: Array.isArray(parsed.visits) ? parsed.visits : [],
      clicks: Array.isArray(parsed.clicks) ? parsed.clicks : [],
    };
  } catch {
    return { visits: [], clicks: [] };
  }
}

async function writeAnalytics(data) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(ANALYTICS_FILE, JSON.stringify(data), 'utf8');
}

function isAuthorized(req) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  return token && tokens.has(token);
}

async function saveDuLieu(sp) {
  const filePath = path.join(ROOT, 'du-lieu.js');
  const raw = await fs.readFile(filePath, 'utf8');
  const eol = raw.includes('\r\n') ? '\r\n' : '\n';
  const lines = raw.split(/\r?\n/);
  const idx = lines.findIndex(l => l.startsWith('const SP='));
  if (idx === -1) throw new Error('const SP= not found in du-lieu.js');
  lines[idx] = `const SP=${JSON.stringify(sp)};`;
  await fs.writeFile(filePath, lines.join(eol), 'utf8');
}

async function saveNoiDung(nhom) {
  const filePath = path.join(ROOT, 'noi-dung.js');
  const raw = await fs.readFile(filePath, 'utf8');
  const start = raw.indexOf('const NHOM = [');
  const endMarker = raw.indexOf('\n];', start);
  if (start === -1 || endMarker === -1) throw new Error('const NHOM = [...] block not found in noi-dung.js');
  const nextBlock = `const NHOM = ${JSON.stringify(nhom, null, 2)};`;
  const updated = raw.slice(0, start) + nextBlock + raw.slice(endMarker + 3);
  await fs.writeFile(filePath, updated, 'utf8');
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = decodeURIComponent(url.pathname);

    if (pathname === '/api/health' && req.method === 'GET') {
      return sendJson(res, 200, { ok: true, mode: 'server' });
    }

    if (pathname === '/api/login' && req.method === 'POST') {
      const { username, password } = await readBody(req);
      if (username === ADMIN_USER && password === ADMIN_PASS) {
        const token = crypto.randomBytes(24).toString('hex');
        tokens.add(token);
        return sendJson(res, 200, { ok: true, token });
      }
      return sendJson(res, 401, { ok: false, error: 'Sai tên đăng nhập hoặc mật khẩu.' });
    }

    if (pathname === '/api/track' && req.method === 'POST') {
      const { type, payload } = await readBody(req);
      if (!payload || (type !== 'visit' && type !== 'click')) {
        return sendJson(res, 400, { ok: false, error: 'Invalid event' });
      }
      const data = await readAnalytics();
      if (type === 'visit') {
        data.visits.push(payload);
        if (data.visits.length > 5000) data.visits = data.visits.slice(-5000);
      } else {
        data.clicks.push(payload);
        if (data.clicks.length > 5000) data.clicks = data.clicks.slice(-5000);
      }
      await writeAnalytics(data);
      return sendJson(res, 200, { ok: true });
    }

    if (pathname === '/api/analytics' && req.method === 'GET') {
      if (!isAuthorized(req)) return sendJson(res, 401, { ok: false, error: 'Unauthorized' });
      const data = await readAnalytics();
      return sendJson(res, 200, data);
    }

    if (pathname === '/api/analytics' && req.method === 'DELETE') {
      if (!isAuthorized(req)) return sendJson(res, 401, { ok: false, error: 'Unauthorized' });
      await writeAnalytics({ visits: [], clicks: [] });
      return sendJson(res, 200, { ok: true });
    }

    if (pathname === '/api/save-data' && req.method === 'POST') {
      if (!isAuthorized(req)) return sendJson(res, 401, { ok: false, error: 'Unauthorized' });
      const { sp, nhom } = await readBody(req);
      if (Array.isArray(sp)) await saveDuLieu(sp);
      if (Array.isArray(nhom)) await saveNoiDung(nhom);
      return sendJson(res, 200, { ok: true });
    }

    // Static file serving
    let relPath = pathname === '/' ? 'index.html' : pathname === '/admin' ? 'admin.html' : pathname.replace(/^\/+/, '');
    const fullPath = path.resolve(ROOT, relPath);
    if (!fullPath.startsWith(ROOT + path.sep) && fullPath !== ROOT) {
      res.writeHead(403);
      return res.end('Forbidden');
    }

    let stat;
    try {
      stat = await fs.stat(fullPath);
    } catch {
      res.writeHead(404);
      return res.end('Not found');
    }
    if (stat.isDirectory()) {
      res.writeHead(404);
      return res.end('Not found');
    }

    const ext = path.extname(fullPath).toLowerCase();
    const content = await fs.readFile(fullPath);
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': content.length,
    });
    res.end(content);
  } catch (err) {
    console.error(err);
    if (!res.headersSent) sendJson(res, 500, { ok: false, error: 'Internal server error' });
  }
});

server.listen(PORT, () => {
  console.log(`Gian Tho Gia Tien server listening on http://localhost:${PORT}`);
  console.log(`Admin panel: http://localhost:${PORT}/admin.html`);
});
