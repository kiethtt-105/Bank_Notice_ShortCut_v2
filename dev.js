// dev.js — chạy Bank Notice trên máy: node dev.js  (hoặc: npm run dev)
// Làm 3 việc: nạp .env.local, phục vụ thư mục public/, và gọi api/handler.js giống cách Vercel gọi (/api/:fn).
// Không cần cài thêm gói nào (chỉ dùng module có sẵn của Node 18+).
import http from 'node:http';
import { readFileSync, existsSync, statSync, createReadStream } from 'node:fs';
import { join, extname, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const PUBLIC = join(ROOT, 'public');
const PORT = +process.env.PORT || 3000;

/* ───────── 1) nạp biến môi trường từ .env.local (đã kéo bằng `vercel env pull`) ───────── */
function loadEnv(file) {
  if (!existsSync(file)) return null;
  const buf = readFileSync(file);
  let txt = buf[0] === 0xff && buf[1] === 0xfe ? buf.toString('utf16le') : buf.toString('utf8'); // PowerShell hay lưu UTF-16
  txt = txt.replace(/^\uFEFF/, '');
  const keys = [];
  for (const raw of txt.split(/\r?\n/)) {
    const m = raw.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    let v = m[2];
    if (/^".*"$/s.test(v)) v = v.slice(1, -1).replace(/\\n/g, '\n').replace(/\\"/g, '"');
    else if (/^'.*'$/s.test(v)) v = v.slice(1, -1);
    else v = v.replace(/\s+#.*$/, '');
    keys.push(m[1]);
    if (process.env[m[1]] === undefined) process.env[m[1]] = v; // biến đặt sẵn trong shell được ưu tiên
  }
  return keys;
}
const loaded = [['.env.local', loadEnv(join(ROOT, '.env.local'))], ['.env', loadEnv(join(ROOT, '.env'))]];
for (const [name, keys] of loaded) {
  if (keys === null) console.warn(`⚠ Không thấy ${name}`);
  else console.log(`🔑 ${name}: ${keys.length} biến${keys.length ? ' → ' + keys.join(', ') : ''}`);
}
if (!loaded.some(([, k]) => k && k.length)) console.warn('⚠ Chưa nạp được biến nào — chạy: vercel env pull .env.local --environment=production');

const need = [['DATABASE_URL hoặc POSTGRES_URL', process.env.DATABASE_URL || process.env.POSTGRES_URL], ['ADMIN_PASSWORD', process.env.ADMIN_PASSWORD], ['SESSION_SECRET hoặc ADMIN_PASSWORD', process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD]];
for (const [k, v] of need) if (!v) console.warn(`⚠ Thiếu biến ${k} — đăng nhập/DB sẽ lỗi`);
try { const u = new URL(process.env.DATABASE_URL || process.env.POSTGRES_URL || ''); console.log(`🗄  Database: ${u.hostname}${/prod|supabase|neon|vercel/i.test(u.hostname) ? '  ← có thể là DB THẬT, mọi thay đổi ghi thẳng vào đó' : ''}`); } catch {}

// Chạy ngoài Vercel: waitUntil không có ngữ cảnh → để promise chạy nền, chỉ ghi log lỗi
globalThis[Symbol.for('@vercel/request-context')] = { get: () => ({ waitUntil: (p) => Promise.resolve(p).catch((e) => console.error('[waitUntil]', e)) }) };

/* ───────── 2) gọi API giống Vercel ───────── */
let handlerP;
const loadHandler = () => (handlerP ??= import('./api/handler.js').then((m) => m.default));

const readBody = (req) => new Promise((ok) => {
  const c = []; req.on('data', (d) => c.push(d)); req.on('end', () => {
    const t = Buffer.concat(c).toString('utf8');
    if (!t) return ok(undefined);
    if (/json/i.test(req.headers['content-type'] || '')) { try { return ok(JSON.parse(t)); } catch { return ok(t); } }
    ok(t);
  });
});

async function callApi(req, res, url) {
  const fn = decodeURIComponent(url.pathname.slice('/api/'.length)).replace(/\/+$/, '');
  if (fn === 'tg-setup') { // chặn: lệnh này đặt webhook Telegram trỏ về host hiện tại → sẽ phá webhook thật nếu chạy từ localhost
    res.statusCode = 403; res.setHeader('content-type', 'application/json');
    return res.end(JSON.stringify({ ok: false, error: 'dev.js chặn tg-setup: chạy local sẽ đặt webhook Telegram về localhost. Hãy bấm "Cài menu bot" trên bản đã deploy.' }));
  }
  req.query = Object.fromEntries(url.searchParams); req.query.fn = fn;
  req.body = await readBody(req);
  res.status = (n) => { res.statusCode = n; return res; };
  res.json = (v) => { if (!res.getHeader('content-type')) res.setHeader('content-type', 'application/json; charset=utf-8'); res.end(JSON.stringify(v)); return res; };
  res.send = (v) => { res.end(typeof v === 'object' && !Buffer.isBuffer(v) ? JSON.stringify(v) : v); return res; };
  await (await loadHandler())(req, res);
}

/* ───────── 3) file tĩnh trong public/ ───────── */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
function serveStatic(req, res, url) {
  let rel = ''; try { rel = decodeURIComponent(url.pathname); } catch {}
  if (rel.endsWith('/')) rel += 'index.html';
  // ghép từng đoạn, bỏ "." và ".." → không thoát khỏi public/, chạy đúng cả Windows lẫn Linux
  let file = resolve(join(PUBLIC, ...rel.split(/[\\/]+/).filter((x) => x && x !== '.' && x !== '..')));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!file.startsWith(PUBLIC) || !existsSync(file) || !statSync(file).isFile()) { res.statusCode = 404; return res.end('404 Not Found'); }
  res.setHeader('content-type', MIME[extname(file).toLowerCase()] || 'application/octet-stream');
  res.setHeader('cache-control', 'no-store'); // sửa file là thấy ngay
  createReadStream(file).pipe(res);
}

/* ───────── máy chủ ───────── */
http.createServer(async (req, res) => {
  const t0 = Date.now(), url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  res.on('finish', () => { if (!url.pathname.startsWith('/_vercel')) console.log(`${res.statusCode >= 500 ? '✗' : res.statusCode >= 400 ? '!' : '·'} ${req.method} ${url.pathname}${url.search.length > 1 && url.pathname.startsWith('/api') ? url.search.slice(0, 60) : ''} → ${res.statusCode} ${Date.now() - t0}ms`); });
  try {
    if (url.pathname.startsWith('/_vercel/')) { res.setHeader('content-type', 'text/javascript'); return res.end('/* tắt khi chạy local */'); }
    if (url.pathname.startsWith('/api/')) return await callApi(req, res, url);
    return serveStatic(req, res, url);
  } catch (e) {
    console.error('[dev] lỗi:', e?.stack || e);
    if (!res.headersSent) { res.statusCode = 500; res.setHeader('content-type', 'application/json'); }
    res.end(JSON.stringify({ error: String(e?.message || e) }));
  }
}).listen(PORT, () => console.log(`\n▶ Bank Notice chạy tại http://localhost:${PORT}\n  Sửa file trong public/ → tải lại trang là thấy. Sửa api/ → dùng: npm run dev (tự khởi động lại).\n`));