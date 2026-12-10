import postgres from 'postgres';
import { createHmac, randomBytes, timingSafeEqual, scryptSync } from 'crypto';

export const warn = (tag) => (e) => { console.error(`[${tag}]`, e?.stack || e?.message || e); };

let _q;
const db = () => (_q ??= postgres(process.env.DATABASE_URL || process.env.POSTGRES_URL, { ssl: process.env.DB_SSL === 'off' ? false : 'require', prepare: false, max: 6, idle_timeout: 20, connect_timeout: 8, connection: { statement_timeout: 15000 }, transform: { undefined: null } }));
export const sql = (s, ...v) => db()(s, ...v);
sql.unsafe = (s) => db().unsafe(s);

let ready;
export const init = () =>
  (ready ??= (async () => {
    const ok = await sql`select (to_regclass('public.bn_tpl') is not null and exists (select 1 from information_schema.columns where table_schema='public' and table_name='bn_fail' and column_name='claimed_at') and exists (select 1 from information_schema.columns where table_schema='public' and table_name='bn_tx' and column_name='logged') and to_regclass('public.bn_logo') is not null and to_regclass('public.bn_share') is not null) as ok`;
    if (ok[0].ok) return;
    await sql`create table if not exists bn_tx(id bigserial primary key, hash text, bank text, account text, amount bigint, dir text, balance bigint, content text, raw text, created_at timestamptz default now())`;
    await sql`alter table bn_tx drop constraint if exists bn_tx_hash_key`;
    await sql`alter table bn_tx add column if not exists tg jsonb`;
    await sql`alter table bn_tx add column if not exists bucket bigint`;
    await sql`alter table bn_tx add column if not exists device text`;
    await sql`alter table bn_tx add column if not exists logged boolean not null default false`;
    await sql`create unique index if not exists bn_tx_dedupe on bn_tx(hash, bucket)`;
    await sql`create index if not exists bn_tx_created on bn_tx(created_at desc)`;
    await sql`create index if not exists bn_tx_hash on bn_tx(hash, created_at desc)`;
    await sql`alter table bn_tx add column if not exists gap bigint`;
    await sql`alter table bn_tx add column if not exists gap_prev bigint`;
    await sql`alter table bn_tx add column if not exists gap_ok boolean`;
    await sql`create index if not exists bn_tx_gap on bn_tx(id) where gap is not null and gap <> 0`;
    await sql`create table if not exists bn_login(ip text primary key, n int default 0, until timestamptz)`;
    await sql`create table if not exists bn_settings(k text primary key, v jsonb)`;
    await sql`create table if not exists bn_fail(id bigserial primary key, created_at timestamptz default now(), bank text, device text, raw text)`;
    await sql`alter table bn_fail add column if not exists kind text not null default 'fail'`;
    await sql`alter table bn_fail add column if not exists why text`;
    await sql`alter table bn_fail add column if not exists tries int not null default 0`;
    await sql`alter table bn_fail add column if not exists claimed_at timestamptz`;
    await sql`create index if not exists bn_fail_raw on bn_fail(md5(raw))`;
    for (const t of ['bn_tx', 'bn_login', 'bn_settings', 'bn_fail']) {
      await sql.unsafe(`alter table ${t} enable row level security`).catch(warn('init:rls'));
    }
    await sql`update bn_settings set v = (v #>> '{}')::jsonb where jsonb_typeof(v) = 'string'`;
    await sql`update bn_tx set tg = (tg #>> '{}')::jsonb where jsonb_typeof(tg) = 'string'`;
    await sql`delete from bn_settings where k in ('sync', 'sheetpush')`;
    await sql`create table if not exists bn_tpl(id bigserial primary key, bank text not null, pattern text not null, sample text, hits int default 0, created_at timestamptz default now(), last_used timestamptz)`;
    await sql`create unique index if not exists bn_tpl_uq on bn_tpl(bank, pattern)`;
    await sql`alter table bn_tpl enable row level security`;
    await sql`revoke all on bn_tpl from anon, authenticated`.catch(warn('init:revoke'));
    await sql`revoke all on sequence bn_tpl_id_seq from anon, authenticated`.catch(warn('init:revoke-seq'));
    await sql`create table if not exists bn_logo(bank text primary key, code text, logo text, created_at timestamptz default now())`;
    await sql`alter table bn_logo enable row level security`;
    await sql`revoke all on bn_logo from anon, authenticated`.catch(warn('init:revoke-logo'));
    await sql`create table if not exists bn_share(id bigserial primary key, token text not null, name text not null, banks jsonb not null default '[]', accounts jsonb not null default '[]', show jsonb not null default '{}', window_h int not null default 0, pin_hash text, chat_ids jsonb not null default '[]', active boolean not null default true, expires_at timestamptz, views int not null default 0, last_seen timestamptz, created_at timestamptz default now())`;
    await sql`create unique index if not exists bn_share_token on bn_share(token)`;
    await sql`alter table bn_share enable row level security`;
    await sql`revoke all on bn_share from anon, authenticated`.catch(warn('init:revoke-share'));
    await sql`revoke all on sequence bn_share_id_seq from anon, authenticated`.catch(warn('init:revoke-share-seq'));
  })().catch((e) => { console.error('[init] khởi tạo DB lỗi (kiểm tra DATABASE_URL / POSTGRES_URL):', e?.message || e); ready = undefined; _q?.end({ timeout: 1 }).catch(() => {}); _q = undefined; throw e; }));

const TPL_V3 =
  '{icon} <b>{sign}{amount} ₫</b>  ·  {title}  {badge}\n' +
  '🏦 {bank_acc}\n' +
  '💳 Số dư: <b>{balance}</b>\n' +
  '<blockquote>{content}</blockquote>\n' +
  '🕒 {time}  ·  #{id}';

export const DEFAULT_TPL = TPL_V3 + '\n{bank_tag}  {dir_tag}';

const TPL_V2 =
  '{icon} <b>{title}</b>  {badge}\n' +
  '━━━━━━━━━━━━━━━\n' +
  '💰 <b>{sign}{amount} ₫</b>\n' +
  '🏦 {bank}  ·  TK <code>{account}</code>\n' +
  '💳 Số dư: <b>{balance}</b>\n' +
  '📝 {content}\n' +
  '🕒 {time}  ·  #{id}';

const OLD_TPLS = [TPL_V3, TPL_V2, '{icon} <b>{bank}</b>  {badge}\n{dir_text}: <b>{sign}{amount} VND</b>\nSố dư: {balance}\nND: {content}\n🕒 {time}'];

const LEGACY_CFG = new Set(['notify_dir', 'notify_banks', 'min_amount', 'big_amount', 'kw_include', 'kw_exclude', 'ignore_apps', 'skip_keep_days', 'dedupe_sec']);

export const DEFAULT_CFG = {
  tg_enabled: true, chat_ids: [], 
  template: DEFAULT_TPL, day_total: true,
  show: { amount: true, balance: true, account: true, content: true },
};

export async function getCfg() {
  await init();
  const r = await sql`select v from bn_settings where k='cfg'`;
  const c = { ...DEFAULT_CFG, ...(r[0]?.v || {}) };
  if (!c.template || OLD_TPLS.includes(c.template)) c.template = DEFAULT_TPL;
  for (const k of Object.keys(c)) if (/^\d+$/.test(k) || k.startsWith('quiet_') || LEGACY_CFG.has(k)) delete c[k];
  return c;
}

const same = (a, b) => {
  a = Buffer.from(String(a ?? '')); b = Buffer.from(String(b ?? ''));
  return a.length === b.length && timingSafeEqual(a, b);
};
export const keyOk = (got, want) => !!want && same(got, want);
export const keyAny = (got, list) => { got = String(got ?? '').trim(); return !!got && String(list || '').split(',').map((s) => s.trim()).filter(Boolean).some((k) => same(got, k)); };

const SECRET = () => (process.env.ADMIN_PASSWORD ? (process.env.SESSION_SECRET || '') + '|' + process.env.ADMIN_PASSWORD : '');
const sign = (v) => createHmac('sha256', 'bn-session|' + SECRET()).update(v).digest('base64url');
export const SESSION_SEC = 12 * 3600;
const SESSION_MAX_SEC = 7 * 86400;
const cookieOf = (req, name) => { for (const c of String(req.headers.cookie || '').split(';')) { const [k, ...v] = c.trim().split('='); if (k === name) return v.join('='); } return ''; };

export function makeSession(sid) {
  const exp = String(Math.floor(Date.now() / 1000) + SESSION_SEC);
  sid = sid || Math.floor(Date.now() / 1000) + '~' + randomBytes(18).toString('base64url');
  return `${exp}.${sid}.${sign(exp + '.' + sid)}`;
}
export const cookieSid = (req) => {
  const [exp, sid, sig] = cookieOf(req, 'bn_s').split('.');
  return SECRET() && /^\d+$/.test(exp || '') && +exp > Date.now() / 1000 && sid && Date.now() / 1000 - parseInt(sid, 10) < SESSION_MAX_SEC && same(sig, sign(exp + '.' + sid)) ? sid : null;
};
export const auth = async (req) => {
  if (!cookieSid(req)) return false;
  await init();
  return true;
};

export const newToken = () => randomBytes(18).toString('base64url');
export const hashPin = (pin) => { const salt = randomBytes(12).toString('base64url'); return salt + '.' + scryptSync(String(pin), salt, 32).toString('base64url'); };
export const pinOk = (pin, stored) => {
  const [salt, h] = String(stored || '').split('.');
  if (!salt || !h || !/^\d{4,6}$/.test(String(pin ?? ''))) return false;
  return same(scryptSync(String(pin), salt, 32).toString('base64url'), h);
};

export const realtime = () => {
  const url = (process.env.SUPABASE_URL || '').replace(/\/+$/, ''), key = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || '';
  return url && key ? { url, key, topic: 'bn-' + sign('realtime').slice(0, 24) } : null;
};
export async function notify() {
  const rt = realtime();
  if (!rt) return;
  try {
    const r = await fetch(rt.url + '/realtime/v1/api/broadcast', {
      method: 'POST', signal: AbortSignal.timeout(3000), headers: { apikey: rt.key, 'content-type': 'application/json' },
      body: JSON.stringify({ messages: [{ topic: rt.topic, event: 'change', payload: {} }] }),
    });
    if (!r.ok) console.warn('[realtime] HTTP', r.status);
  } catch (e) { console.warn('[realtime]', e?.message || e); }
}

const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');

const num = (s) => parseInt(String(s).replace(/[.,]0{1,2}$/, '').replace(/[.,\s]/g, ''), 10);
export const normText = (s) => String(s ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
const textHas = (t, amount) => t.replace(/[.,\s]/g, '').includes(String(amount));

function fromGroups(g) {
  if (!g || g.amount == null) return null;
  const amount = num(g.amount);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  let dir = null;
  if (g.plus != null) dir = 'in';
  else if (g.minus != null) dir = 'out';
  else if (g.sign) dir = g.sign === '+' ? 'in' : 'out';
  if (!dir) return null;
  const bal = g.balance != null ? num(g.balance) : NaN;
  return { amount, dir, balance: Number.isFinite(bal) ? bal : null, account: g.account || null, content: String(g.content || '').trim() };
}

function runTpl(re, t) {
  const m = re.exec(t), g = m?.groups;
  if (!g) return null;
  const cut = g.content != null && m[0].endsWith(g.content);
  return fromGroups(cut ? { ...g, content: g.content + t.slice(m.index + m[0].length) } : g);
}

const NESTED_QUANT = /\((?:[^()\\]|\\.)*[+*](?:[^()\\]|\\.)*\)[+*{]/;

export function validTpl(pattern, text, want) {
  try {
    if (typeof pattern !== 'string' || pattern.length < 12 || pattern.length > 700 || NESTED_QUANT.test(pattern)) return false;
    const re = new RegExp(pattern, 'i');
    const got = fromGroups(re.exec(text)?.groups);
    if (!got || got.amount !== want.amount || got.dir !== want.dir) return false;
    if (want.balance != null && got.balance !== want.balance) return false;
    const shifted = text.replace(/\d/g, (d) => String((+d + 3) % 10));
    if (!fromGroups(re.exec(shifted)?.groups)) return false;
    for (const probe of ['9'.repeat(2000), '+ VND 9 '.repeat(250), 'a '.repeat(1000)]) {
      const t0 = Date.now();
      re.test(probe);
      if (Date.now() - t0 > 60) return false;
    }
    return true;
  } catch (e) { console.warn('[validTpl] mẫu bị từ chối:', e?.message || e); return false; }
}

let tplCache = { at: 0, rows: [] };
async function loadTpls() {
  if (Date.now() - tplCache.at < 60000) return tplCache.rows;
  const rows = await sql`select id, bank, pattern from bn_tpl order by hits desc, id asc`;
  const out = [];
  for (const r of rows) { try { out.push({ id: r.id, bank: r.bank, re: new RegExp(r.pattern, 'i') }); } catch {} }
  tplCache = { at: Date.now(), rows: out };
  return out;
}

export async function learnTpl(bank, text, learn) {
  const t = normText(text);
  const c = await sql`select count(*)::int as n from bn_tpl where bank=${bank}`;
  if (c[0].n >= 20) { console.warn('[learn] bỏ qua: đã đủ 20 mẫu cho', bank); return false; }
  if (!validTpl(learn.pattern, t, learn.ai)) { console.warn('[learn] mẫu AI bị từ chối cho', bank, '→', learn.pattern); return false; }
  const r = await sql`insert into bn_tpl(bank,pattern,sample) values(${bank},${learn.pattern},${t.slice(0, 500)}) on conflict (bank,pattern) do nothing returning id`;
  tplCache.at = 0;
  return r.length > 0;
}

export const touchTpl = (id) => sql`update bn_tpl set hits = hits + 1, last_used = now() where id=${id}`;

const AI_MODEL = () => process.env.AI_MODEL || 'gemini-3.5-flash-lite';
const AI_URL = () => (process.env.AI_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta/openai').replace(/\/+$/, '');
export const aiKey = () => process.env.AI_API_KEY || process.env.GEMINI_API_KEY || '';

export async function aiParse(text, bank = '') {
  if (!aiKey()) { console.error('[ai:parse] thiếu AI_API_KEY / GEMINI_API_KEY'); return null; }
  try {
    const r = await fetch(AI_URL() + '/chat/completions', {
      method: 'POST', signal: AbortSignal.timeout(15000),
      headers: { authorization: 'Bearer ' + aiKey(), 'x-goog-api-key': aiKey(), 'content-type': 'application/json' },
      body: JSON.stringify({
        model: AI_MODEL(), max_tokens: 4096, temperature: 0,
        messages: [{ role: 'user', content: String.raw`Bạn tách thông báo biến động số dư của ứng dụng ngân hàng/ví điện tử${bank ? ' "' + bank + '"' : ''}. Mỗi ứng dụng có cách viết khác nhau, hãy đọc đúng theo văn bản được đưa. Chỉ trả về JSON, không giải thích:
{"amount":số nguyên VND,"dir":"in" nếu tiền vào / "out" nếu tiền ra,"balance":số dư sau giao dịch hoặc null,"account":số tài khoản hoặc null,"content":nội dung chuyển khoản/lời nhắn (bỏ mã tham chiếu, ngày giờ thừa),"pattern":biểu thức chính quy JavaScript (không có dấu / bao ngoài, không cờ) khớp TOÀN BỘ mẫu thông báo này để dùng lại cho các thông báo cùng dạng của ứng dụng này}
Quy tắc pattern: văn bản đã được gộp khoảng trắng thành một dấu cách; chữ cố định của mẫu giữ nguyên, mọi con số/tên/nội dung thay đổi phải tổng quát hoá (\d, [\d.,]+, .+?). Dùng nhóm đặt tên: (?<amount>…) bắt buộc; hướng tiền bắt buộc có đúng một trong (?<sign>[+\-−–]) hoặc (?<plus>từ khoá tiền vào) hoặc (?<minus>từ khoá tiền ra); tuỳ chọn (?<balance>…), (?<account>…), (?<content>…) đặt cuối. Pattern phải ngắn, không lồng lặp kiểu (a+)+. Trong JSON mỗi dấu \ phải viết thành \\.
Nếu không phải giao dịch tiền (OTP, quảng cáo, khuyến mãi, đăng nhập, cảnh báo bảo mật…) trả về đúng chữ null.
Hai ví dụ minh hoạ định dạng đầu ra (ứng dụng thật có thể viết khác hẳn):
Ví dụ A: "+ VND 4,000 Tài khoản: 123456789 Số dư: VND 34,000 chuyen tien" → {"amount":4000,"dir":"in","balance":34000,"account":"123456789","content":"chuyen tien","pattern":"^(?<sign>[+\\-−–]) ?VND (?<amount>[\\d.,]+) Tài khoản: (?<account>[\\dx*.]+) Số dư: VND (?<balance>[\\d.,]+) ?(?<content>.*)$"}
Ví dụ B: "Bạn đã nhận 50.000đ từ NGUYEN VAN A. Lời nhắn: tra tien" → {"amount":50000,"dir":"in","balance":null,"account":null,"content":"tra tien","pattern":"^Bạn đã (?<plus>nhận) (?<amount>[\\d.,]+)đ từ .+?\\. Lời nhắn: (?<content>.*)$"}

Thông báo:
${text}` }],
      }),
    });
    if (!r.ok) { console.error('[ai:parse] HTTP', r.status, (await r.text().catch(() => '')).slice(0, 300)); return null; }
    const j = await r.json();
    const raw = String(j.choices?.[0]?.message?.content || '').replace(/```json|```/g, '').trim();
    const body = raw.match(/\{[\s\S]*\}/)?.[0];
    if (!body) { if (/^null\b/i.test(raw)) return { skip: true }; console.error('[ai:parse] phản hồi không có JSON:', JSON.stringify(raw.slice(0, 200)), j.choices?.[0]?.finish_reason); return null; }
    let o;
    try { o = JSON.parse(body); } catch { return { bad: true }; }
    const toInt = (v) => (typeof v === 'string' ? num(v) : Math.round(Number(v ?? NaN)));
    const amount = toInt(o.amount), bal = toInt(o.balance);
    if (!(amount > 0) || !['in', 'out'].includes(o.dir)) return { bad: true };
    return {
      p: { amount, dir: o.dir, balance: Number.isFinite(bal) ? bal : null, account: o.account ? String(o.account) : null, content: String(o.content || '') },
      pattern: typeof o.pattern === 'string' ? o.pattern : null,
    };
  } catch (e) { console.error('[ai:parse] không đọc được phản hồi AI:', e?.message || e); return null; }
}

let _vq = { at: 0, tried: 0, rows: [] };
export async function vietqrBanks() {
  const now = Date.now();
  if (now - _vq.at > 86400e3 && now - _vq.tried > 300e3) {
    _vq.tried = now;
    try {
      const r = await fetch('https://api.vietqr.io/v2/banks', { signal: AbortSignal.timeout(8000) });
      const j = await r.json();
      const rows = (Array.isArray(j?.data) ? j.data : [])
        .filter((x) => x && x.logo)
        .map((x) => ({ c: x.code || '', s: x.shortName || x.short_name || '', n: x.name || '', l: x.logo }));
      if (rows.length) _vq = { at: now, tried: now, rows };
      else console.error('[banks] VietQR trả về danh sách rỗng, HTTP', r.status);
    } catch (e) { console.error('[banks] không gọi được VietQR:', e?.message || e); }
  }
  return _vq.rows;
}

async function aiBankCode(bank, sample, list) {
  if (!aiKey()) { console.error('[ai:logo] thiếu AI_API_KEY / GEMINI_API_KEY'); return undefined; }
  try {
    const menu = list.map((x) => `${x.c}|${x.s}|${x.n}`).join('\n');
    const r = await fetch(AI_URL() + '/chat/completions', {
      method: 'POST', signal: AbortSignal.timeout(15000),
      headers: { authorization: 'Bearer ' + aiKey(), 'x-goog-api-key': aiKey(), 'content-type': 'application/json' },
      body: JSON.stringify({
        model: AI_MODEL(), max_tokens: 2048, temperature: 0,
        messages: [{ role: 'user', content: `Ứng dụng ngân hàng/ví điện tử gửi thông báo có tên: "${bank}".${sample ? '\nThông báo mẫu: ' + sample : ''}\nHãy chọn đúng ngân hàng tương ứng trong danh sách (mỗi dòng: mã|tên viết tắt|tên đầy đủ). Tên ứng dụng thường có thêm tiền tố hoặc hậu tố như My, Digibank, NEO, ONE, SmartBanking, Mobile Banking, Digital: hãy bỏ phần đó và chọn ngân hàng chủ quản (ví dụ \"ACB ONE\" là ACB, \"BIDV SmartBanking\" là BIDV). Phân biệt rõ các ngân hàng có tên gần giống nhau. Nếu ứng dụng không phải ngân hàng trong danh sách (ví dụ ví điện tử) hoặc không chắc chắn, trả về null, tuyệt đối không đoán bừa. Chỉ trả JSON, không giải thích: {"code":"MÃ"} hoặc {"code":null}\nDanh sách:\n${menu}` }],
      }),
    });
    if (!r.ok) { console.error('[ai:logo] HTTP', r.status, (await r.text().catch(() => '')).slice(0, 300)); return undefined; }
    const j = await r.json();
    const raw = String(j.choices?.[0]?.message?.content || '').replace(/```json|```/g, '').trim();
    const body = raw.match(/\{[\s\S]*\}/)?.[0];
    if (!body) { console.error('[ai:logo] phản hồi không có JSON:', JSON.stringify(raw.slice(0, 200))); return undefined; }
    const code = JSON.parse(body).code;
    return typeof code === 'string' && code.trim() ? code.trim() : null;
  } catch (e) { console.error('[ai:logo]', e?.message || e); return undefined; }
}

const _lt = new Map();
export async function resolveLogo(bank) {
  bank = String(bank ?? '').trim();
  if (!bank) return null;
  const have = await sql`select logo, created_at from bn_logo where bank=${bank}`;
  if (have.length && (have[0].logo || Date.now() - new Date(have[0].created_at) < 864e5)) return have[0].logo || null;
  if (Date.now() - (_lt.get(bank) || 0) < 300e3) return null;
  _lt.set(bank, Date.now());
  const list = await vietqrBanks();
  if (!list.length) return null;
  const raw = (await sql`select raw from bn_tx where bank=${bank} order by id desc limit 1`)[0]?.raw || '';
  const code = await aiBankCode(bank, normText(raw).slice(0, 300), list);
  if (code === undefined) return null;
  const hit = code ? list.find((x) => x.c.toUpperCase() === code.toUpperCase()) : null;
  console.log('[logo] ' + bank + ' → ' + (hit ? hit.c : code ? 'mã ' + code + ' không có trong VietQR' : 'AI: không có trong danh sách'));
  await sql`insert into bn_logo(bank, code, logo) values(${bank}, ${hit?.c ?? null}, ${hit?.l ?? null}) on conflict (bank) do update set code=excluded.code, logo=excluded.logo, created_at=now()`;
  return hit?.l || null;
}

export const logoFor = async (bank) => (await sql`select logo from bn_logo where bank=${String(bank ?? '').trim()}`)[0]?.logo || '';
export const logoMap = async () => Object.fromEntries((await sql`select bank, logo from bn_logo`).map((x) => [x.bank, x.logo || null]));

export const isOtp = (text) => {
  const t = norm(text);
  return /\botp\b|ma xac (thuc|nhan|minh)|verification code|security code/.test(t) && !/so du|[+\-−] ?(vnd)? ?\d{1,3}([.,]\d{3})+/.test(t);
};
export const maskOtp = (text) => (isOtp(text) ? String(text).replace(/(?<!\d[.,]?)\d{4,8}(?![.,]?\d)/g, '••••••') : text);

export async function smartParse(text, bank, cfg) {
  const t = normText(text);
  if (isOtp(t)) return { p: null, drop: true, why: 'mã OTP / xác thực' };
  if (!/\d[\d.,]{2,}/.test(t)) return { p: null, drop: true, why: 'không có số tiền' };

  const nb = norm(bank);
  for (const r of await loadTpls().catch((e) => { console.error('[tpl:load]', e?.message || e); return []; })) {
    if (norm(r.bank) !== nb) continue;
    const p = runTpl(r.re, t);
    if (p && textHas(t, p.amount)) return { p, tpl: r.id, drop: false };
  }

  const a = await aiParse(t, bank);
  if (!a) return { p: null, drop: false, down: true, why: 'AI không dùng được' };
  if (a.bad) return { p: null, drop: false, why: 'AI trả dữ liệu không hợp lệ' };
  if (a.skip) return { p: null, drop: true, why: 'AI: không phải giao dịch' };
  if (!textHas(t, a.p.amount)) return { p: null, drop: false, why: 'số tiền AI đọc không có trong nội dung' };
  return { p: a.p, learn: a.pattern ? { pattern: a.pattern, ai: a.p } : null, drop: false };
}

export async function reparse(text, bank) {
  const t = normText(text);
  const a = await aiParse(t, bank);
  if (!a?.p || !textHas(t, a.p.amount)) return null;
  const nb = norm(bank);
  for (const r of await sql`select id, bank, pattern from bn_tpl`) {
    if (norm(r.bank) !== nb) continue;
    let hit = false;
    try { hit = new RegExp(r.pattern, 'i').test(t); } catch {}
    if (hit) await sql`delete from bn_tpl where id=${r.id}`;
  }
  tplCache.at = 0;
  if (a.pattern) await learnTpl(bank, t, { pattern: a.pattern, ai: a.p }).catch(warn('reparse:learn'));
  return a.p;
}

const TZ = 'Asia/Ho_Chi_Minh';
export const fmt = (n) => (n == null || n === '' || Number.isNaN(Number(n)) ? null : String(Math.round(Number(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.'));
export const esc = (s) => String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function vnParts(d) {
  const o = {};
  for (const p of new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date(d || Date.now()))) o[p.type] = p.value;
  if (o.hour === '24') o.hour = '00';
  return o;
}

const ALLOWED = /<\/?(b|i|u|s|code|pre|strong|em|blockquote)>/gi;
function safeTpl(tpl) {
  const keep = [];
  const masked = String(tpl).replace(ALLOWED, (m) => `\u0000${keep.push(m) - 1}\u0000`);
  return esc(masked).replace(/\u0000(\d+)\u0000/g, (_, i) => keep[+i]);
}

export const bankTag = (name) => {
  const s = String(name ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  return s ? '#' + s : '#NganHangKhac';
};

const tidy = (s) => String(s ?? '').replace(/\s+/g, ' ').replace(/\s*\d{1,2}[\/-]\d{1,2}[\/-]\d{4}\s+\d{1,2}:\d{2}(:\d{2})?(\s+\d{6,})?\s*$/, '').trim();

export function vars(t, cfg = {}) {
  const isIn = t.dir === 'in';
  const big = cfg.big_amount > 0 && Number(t.amount) >= cfg.big_amount;
  const p = vnParts(t.created_at);
  const bal = fmt(t.balance);
  const sh = (k) => cfg.show?.[k] !== false;
  const bank = esc(t.bank || ''), acc = sh('account') ? esc(t.account || '') : '';
  return {
    icon: isIn ? '🟢' : '🔴',
    title: isIn ? 'TIỀN VÀO' : 'TIỀN RA',
    dir_text: isIn ? 'Tiền vào' : 'Tiền ra',
    sign: sh('amount') ? (isIn ? '+' : '−') : '',
    amount: sh('amount') ? fmt(t.amount) ?? '—' : '',
    balance: sh('balance') && bal ? bal + ' ₫' : '',
    bank,
    account: acc,
    bank_acc: [bank, acc && `TK <code>${acc}</code>`].filter(Boolean).join('  ·  '),
    content: sh('content') ? esc(tidy(t.content).slice(0, 300)) : '',
    time: `${p.hour}:${p.minute}:${p.second} ${p.day}/${p.month}/${p.year}`,
    clock: `${p.hour}:${p.minute}:${p.second}`,
    date: `${p.day}/${p.month}/${p.year}`,
    badge: big ? '🔥 GIAO DỊCH LỚN' : '',
    id: t.id ?? '',
    raw: sh('content') ? esc(String(t.raw || '').slice(0, 500)) : '',
    device: esc(t.device || ''),
    bank_tag: bankTag(t.bank),
    dir_tag: isIn ? '#TienVao' : '#TienRa',
  };
}

function fixTags(s) {
  const open = [];
  let ok = true;
  for (const [, close, name] of s.matchAll(/<(\/?)(b|i|u|s|code|pre|strong|em|blockquote)>/gi)) {
    if (!close) open.push(name.toLowerCase());
    else if (open.pop() !== name.toLowerCase()) ok = false;
  }
  return ok && !open.length ? s : s.replace(ALLOWED, '');
}
const plain = (s) => s.replace(ALLOWED, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

export function render(tpl, t, cfg = {}) {
  const v = vars(t, cfg);
  return fixTags(safeTpl(tpl).split('\n').map((line) => {
    let n = 0, filled = 0;
    let out = line.replace(/\{(\w+)\}/g, (m, k) => { if (!(k in v)) return m; n++; const x = String(v[k]); if (x !== '') filled++; return x; });
    if (n && cfg.show?.amount === false) out = out.replace(/<b>\s*₫\s*<\/b>/g, '').replace(/(🟢|🔴)[ \t]+·[ \t]+/g, '$1 ');
    return n && !filled ? null : out.replace(/[ \t]{3,}/g, '  ').replace(/[ \t]+$/, '').replace(/^[ \t]*·[ \t]+|[ \t]+·[ \t]*$/g, '');
  }).filter((l) => l !== null).join('\n').replace(/\n{3,}/g, '\n\n').trim());
}

const post = (url, init) => fetch(url, { ...init, signal: AbortSignal.timeout(8000) });

async function tgPhoto(token, chat_id, photo, caption, silent) {
  try {
    const r = await post(`https://api.telegram.org/bot${token}/sendPhoto`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id, photo, caption, parse_mode: 'HTML', disable_notification: !!silent }),
    });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.ok) return { chat_id, ok: true, message_id: j.result?.message_id, photo: true };
    console.error('[telegram:photo]', r.status, j.description || 'error');
  } catch (e) { console.error('[telegram:photo]', e?.message || e); }
  return null;
}

async function tgSend(token, chat_id, text, silent, logo) {
  if (logo && text.length <= 1000) { const p = await tgPhoto(token, chat_id, logo, text, silent); if (p) return p; }
  let last, mode = 'HTML';
  for (let i = 0; i < 3; i++) {
    try {
      const r = await post(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ chat_id, text, parse_mode: mode, disable_web_page_preview: true, disable_notification: !!silent }),
      });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) return { chat_id, ok: true, message_id: j.result?.message_id };
      last = { chat_id, ok: false, http: r.status, error: j.description || 'error' };
      if (r.status === 429) { await sleep(Math.min((j.parameters?.retry_after || 1) * 1000, 4000)); continue; }
      if (r.status === 400 && mode && /parse entities/i.test(j.description || '')) { mode = undefined; text = plain(text); continue; }
      if (r.status >= 500) { await sleep(500 * (i + 1)); continue; }
      console.error('[telegram:send]', JSON.stringify(last));
      return last;
    } catch (e) { last = { chat_id, ok: false, error: String(e.message || e) }; console.error('[telegram:send] lần ' + (i + 1) + '/3', JSON.stringify(last)); await sleep(500 * (i + 1)); }
  }
  console.error('[telegram:send] thất bại hẳn', JSON.stringify(last));
  return last;
}

async function tgEdit(token, chat_id, message_id, text, photo) {
  if (photo && text.length > 1000) return false;
  try {
    const r = await post(`https://api.telegram.org/bot${token}/${photo ? 'editMessageCaption' : 'editMessageText'}`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify(photo ? { chat_id, message_id, caption: text, parse_mode: 'HTML' } : { chat_id, message_id, text, parse_mode: 'HTML', disable_web_page_preview: true }),
    });
    if (!r.ok) console.error('[telegram:edit] HTTP', r.status);
    return r.ok;
  } catch (e) { console.error('[telegram:edit]', e?.message || e); return false; }
}

export function shouldNotify(cfg, t) {
  if (cfg.tg_enabled === false) return 'Telegram đang tắt';
  return null;
}

export const chatIds = (cfg) =>
  cfg.chat_ids?.length ? cfg.chat_ids : (process.env.TELEGRAM_CHAT_ID || '').split(',').map((s) => s.trim()).filter(Boolean);

export async function telegram(cfg, t, { force = false } = {}) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return { skipped: 'thiếu TELEGRAM_BOT_TOKEN' };
  const ids = chatIds(cfg);
  if (!ids.length) return { skipped: 'chưa có chat ID' };
  if (!force) { const why = shouldNotify(cfg, t); if (why) return { skipped: why }; }
  const text = render(cfg.template, t, cfg);
  const logo = await logoFor(t.bank).catch(() => '');
  const results = await Promise.all(ids.map((id) => tgSend(token, id, text, false, logo)));
  return {
    sent: results.filter((r) => r.ok).length,
    failed: results.filter((r) => !r.ok),
    total: ids.length,
    msgs: results.filter((r) => r.ok && r.message_id).map((r) => ({ chat_id: r.chat_id, message_id: r.message_id, photo: !!r.photo })),
    text,
  };
}

export async function dayTotals(cfg, t, tg) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || cfg.day_total === false || cfg.show?.amount === false || !t.id || !tg?.msgs?.length) return null;
  const at = t.created_at || new Date();
  const r = await sql`select coalesce(sum(amount) filter (where dir='in'),0)::bigint as i, coalesce(sum(amount) filter (where dir='out'),0)::bigint as o, count(*)::int as n from bn_tx
    where created_at >= (date_trunc('day', ${at}::timestamptz at time zone ${TZ}) at time zone ${TZ})
    and created_at < (date_trunc('day', ${at}::timestamptz at time zone ${TZ}) at time zone ${TZ}) + interval '1 day'`;
  const s = r[0];
  if (!s || s.n < 2) return null;
  const line = `📊 Trong ngày  🟢 +${fmt(s.i)} ₫  🔴 −${fmt(s.o)} ₫  ·  ${s.n} GD`;
  const ok = await Promise.all(tg.msgs.map((m) => tgEdit(token, m.chat_id, m.message_id, `${tg.text}\n${line}`, m.photo)));
  return ok.some(Boolean) ? line : null;
}
